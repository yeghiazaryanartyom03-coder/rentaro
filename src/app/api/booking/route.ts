import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { sendBookingNotificationEmail } from "@/lib/bookingNotificationEmail";
import { calculateBookingPrice } from "@/lib/pricing";
import {
    getAddonBillableDays,
    REQUIRED_ADDON_SLUGS,
} from "@/lib/addonPricing";
import type { CreateBookingRequestBody } from "@/lib/types";

class BookingRequestError extends Error {
    constructor(
        message: string,
        readonly status: number,
    ) {
        super(message);
        this.name = "BookingRequestError";
    }
}

export async function POST(req: Request) {
    try {
        const body: CreateBookingRequestBody = await req.json();
        const {
            carId,
            firstName,
            lastName,
            phone,
            email,
            startDate,
            endDate,
            pickupLocation,
            returnLocation,
            selectedAddons = [],
        } = body;

        if (
            !carId ||
            !firstName?.trim() ||
            !lastName?.trim() ||
            !phone?.trim() ||
            !email?.trim() ||
            !startDate ||
            !endDate ||
            !pickupLocation?.trim() ||
            !returnLocation?.trim()
        ) {
            return apiError("Missing required fields", 400);
        }

        const parsedStartDate = new Date(startDate);
        const parsedEndDate = new Date(endDate);

        if (!Number.isFinite(parsedStartDate.getTime()) || !Number.isFinite(parsedEndDate.getTime())) {
            return apiError("Invalid booking dates", 400);
        }

        if (parsedStartDate >= parsedEndDate) {
            return apiError("Start date must be before end date", 400);
        }

        const today = new Date();
        if (parsedStartDate < today || parsedEndDate < today) {
            return apiError("Booking dates cannot be in the past", 400);
        }

        const diffMs = parsedEndDate.getTime() - parsedStartDate.getTime();
        const rentalDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

        const selectedAddonDays = new Map<string, number>();

        if (Array.isArray(selectedAddons) && selectedAddons.length > 0) {
            for (const selectedAddon of selectedAddons) {
                if (
                    typeof selectedAddon !== "string" &&
                    (!selectedAddon || typeof selectedAddon !== "object")
                ) {
                    continue;
                }

                const id = typeof selectedAddon === "string" ? selectedAddon : selectedAddon.id;
                const requestedDays =
                    typeof selectedAddon === "string" ? rentalDays : Number(selectedAddon.days);

                if (!id) {
                    continue;
                }

                const days = getAddonBillableDays({
                    slug: "",
                    requestedDays,
                    rentalDays,
                });

                selectedAddonDays.set(id, days);
            }
        }

        const booking = await prisma.$transaction(async (tx) => {
            // Serialize booking attempts for the same car. The transaction-level
            // advisory lock is released automatically on commit or rollback.
            await tx.$queryRaw`
                SELECT pg_advisory_xact_lock(hashtextextended(${carId}, 0)) IS NULL AS acquired
            `;

            const car = await tx.car.findUnique({
                where: { id: carId },
                select: {
                    id: true,
                    brand: true,
                    model: true,
                    year: true,
                    quantity: true,
                    priceAMD: true,
                    seasonalRates: true,
                    durationRates: true,
                },
            });

            if (!car) {
                throw new BookingRequestError("Car not found", 404);
            }

            if (car.quantity <= 0) {
                throw new BookingRequestError("Car is not available", 400);
            }

            const conflictingBookingsCount = await tx.booking.count({
                where: {
                    carId,
                    status: {
                        not: "cancelled",
                    },
                    startDate: {
                        lt: parsedEndDate,
                    },
                    endDate: {
                        gt: parsedStartDate,
                    },
                },
            });

            if (conflictingBookingsCount >= car.quantity) {
                throw new BookingRequestError(
                    "The selected dates are already booked",
                    400,
                );
            }

            const selectedAddonIds = [...selectedAddonDays.keys()];
            const fetchedAddons = await tx.addon.findMany({
                where: {
                    carId,
                    isAvailable: true,
                    OR: [
                        ...(selectedAddonIds.length > 0
                            ? [{ id: { in: selectedAddonIds } }]
                            : []),
                        { slug: { in: [...REQUIRED_ADDON_SLUGS] } },
                    ],
                },
                select: {
                    id: true,
                    slug: true,
                    priceAMD: true,
                },
            });

            const addonSelectionsCreateInput = fetchedAddons.map((addon) => ({
                addonId: addon.id,
                days: getAddonBillableDays({
                    slug: addon.slug,
                    requestedDays: selectedAddonDays.get(addon.id) ?? 1,
                    rentalDays,
                }),
            }));

            const addonsTotalPrice = fetchedAddons.reduce((sum, addon) => {
                const days = getAddonBillableDays({
                    slug: addon.slug,
                    requestedDays: selectedAddonDays.get(addon.id) ?? 1,
                    rentalDays,
                });
                return sum + (addon.priceAMD ?? 0) * days;
            }, 0);

            const priceCalculation = calculateBookingPrice({
                basePricePerDay: car.priceAMD,
                startDate: parsedStartDate,
                endDate: parsedEndDate,
                seasonalRates: car.seasonalRates ?? [],
                durationRates: car.durationRates ?? [],
            });
            const totalPrice = priceCalculation.totalPrice + addonsTotalPrice;

            return tx.booking.create({
                data: {
                    carId,
                    firstName: firstName.trim(),
                    lastName: lastName.trim(),
                    phone: phone.trim(),
                    email: email.trim(),
                    startDate: parsedStartDate,
                    endDate: parsedEndDate,
                    pickupLocation: pickupLocation.trim(),
                    returnLocation: returnLocation.trim(),
                    status: "pending",
                    totalPrice,
                    ...(addonSelectionsCreateInput.length > 0 && {
                        addonSelections: {
                            create: addonSelectionsCreateInput,
                        },
                    }),
                },
                include: {
                    car: {
                        select: {
                            brand: true,
                            model: true,
                            year: true,
                        },
                    },
                    addonSelections: {
                        include: {
                            addon: true,
                        },
                    },
                },
            });
        });

        await sendBookingNotificationEmail(booking);

        return NextResponse.json({ message: "Booking successfully created", data: booking }, { status: 201 });
    } catch (error: unknown) {
        if (error instanceof BookingRequestError) {
            return apiError(error.message, error.status);
        }

        console.error("Booking creation error:", error);
        return apiError("Something went wrong", 500);
    }
}
