import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { sendBookingNotificationEmail } from "@/lib/bookingNotificationEmail";
import { calculateBookingPrice } from "@/lib/pricing";
import type { CreateBookingRequestBody } from "@/lib/types";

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

        if (!carId || !firstName || !lastName || !phone || !email || !startDate || !endDate) {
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

        // 1. Добавляем priceAMD в выборку
        const car = await prisma.car.findUnique({
            where: { id: carId },
            select: {
                id: true,
                brand: true,
                model: true,
                year: true,
                quantity: true,
                priceAMD: true,
                seasonalRate: true,
            },
        });

        if (!car) {
            return apiError("Car not found", 404);
        }

        if (car.quantity <= 0) {
            return apiError("Car is not available", 400);
        }

        const conflictingBookingsCount = await prisma.booking.count({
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
            return apiError("The selected dates are already booked", 400);
        }

        // 2. Расчёт количества дней аренды
        const diffMs = parsedEndDate.getTime() - parsedStartDate.getTime();
        const rentalDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

        const selectedAddonDays = new Map<string, number>();

        if (Array.isArray(selectedAddons) && selectedAddons.length > 0) {
            for (const selectedAddon of selectedAddons) {
                const id = typeof selectedAddon === "string" ? selectedAddon : selectedAddon.id;
                const requestedDays = typeof selectedAddon === "string" ? rentalDays : selectedAddon.days;

                if (!id) {
                    continue;
                }

                const days = Number.isFinite(requestedDays)
                    ? Math.min(Math.max(1, Math.floor(requestedDays)), rentalDays)
                    : rentalDays;

                selectedAddonDays.set(id, days);
            }
        }

        const selectedAddonIds = [...selectedAddonDays.keys()];
        const fetchedAddons = selectedAddonIds.length > 0
            ? await prisma.addon.findMany({
                where: {
                    id: { in: selectedAddonIds },
                    isAvailable: true,
                },
                select: {
                    id: true,
                    pricePerDay: true,
                },
            })
            : [];

        const addonSelectionsCreateInput = fetchedAddons.map((addon) => ({
            addonId: addon.id,
            days: selectedAddonDays.get(addon.id) ?? rentalDays,
        }));

        const addonsTotalPrice = fetchedAddons.reduce((sum, addon) => {
            const days = selectedAddonDays.get(addon.id) ?? rentalDays;
            return sum + addon.pricePerDay * days;
        }, 0);

        // 4. Расчёт итоговой суммы
        const priceCalculation = calculateBookingPrice({
            basePricePerDay: car.priceAMD,
            startDate: parsedStartDate,
            endDate: parsedEndDate,
            seasonalRates: car.seasonalRate,
        });
        const totalPrice = priceCalculation.totalPrice + addonsTotalPrice;

        // 5. Создание бронирования с учётом цены и доп. услуг
        const booking = await prisma.booking.create({
            data: {
                carId,
                firstName,
                lastName,
                phone,
                email,
                startDate: parsedStartDate,
                endDate: parsedEndDate,
                pickupLocation,
                returnLocation,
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

        await sendBookingNotificationEmail(booking);

        return NextResponse.json({ message: "Booking successfully created", data: booking }, { status: 201 });
    } catch (error: unknown) {
        console.error("Booking creation error:", error);
        return apiError("Something went wrong", 500);
    }
}
