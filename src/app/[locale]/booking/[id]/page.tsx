import { prisma } from "@/lib/prisma";
import BookingForm from "./BookingForm";
import { getTranslations } from "next-intl/server";
import { getCarAddonOption } from "@/lib/carAddons";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function BookingPage({ params }: Props) {
  const resolvedParams = await params;
  const carId = resolvedParams.id;
  const t = await getTranslations("Booking");

  const matchedCar = await prisma.car.findUnique({
    where: { id: carId },
    include: {
      bookings: {
        where: {
          status: {
            not: "cancelled",
          },
        },
      },
      seasonalRates: true,
      durationRates: true,
      addons: {
        where: {
          isAvailable: true,
        },
        orderBy: {
          createdAt: "asc",
        },
      },
    },
  });

  const normalizedCar = matchedCar
    ? {
        ...matchedCar,
        seasonalRates: matchedCar.seasonalRates ?? [],
        durationRates: matchedCar.durationRates ?? [],
        addons: (matchedCar.addons ?? []).map((addon) => {
          const option = getCarAddonOption(addon.slug);

          return {
            ...addon,
            slug: option?.slug ?? addon.slug,
            labelKey: option?.labelKey ?? addon.labelKey,
            descKey: option?.descKey ?? addon.descKey,
            priceAMD: addon.priceAMD ?? 0,
            priceUSD: addon.priceUSD ?? 0,
            priceRUB: addon.priceRUB ?? 0,
          };
        }),
      }
    : null;

  const normalizedAddons = normalizedCar?.addons ?? [];

  if (!normalizedCar) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0B0B] px-4">
        <p className="text-xl font-medium text-[#BDBDBD]">{t("notFound")}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0B] px-4 py-16 sm:px-6 lg:px-8">
      <BookingForm car={normalizedCar} addons={normalizedAddons} />
    </div>
  );
}
