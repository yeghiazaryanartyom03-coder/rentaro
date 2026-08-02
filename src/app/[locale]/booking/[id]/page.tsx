import { prisma } from "@/lib/prisma";
import BookingForm from "./BookingForm";
import { getTranslations } from "next-intl/server";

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
      seasonalRate: true,
    },
  });

  const addons = await prisma.addon.findMany({
    where: { isAvailable: true },
    orderBy: {
      createdAt: "asc",
    },
  });

  if (!matchedCar) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0B0B] px-4">
        <p className="text-xl font-medium text-[#BDBDBD]">{t("notFound")}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0B] px-4 py-16 sm:px-6 lg:px-8">
      <BookingForm car={matchedCar} addons={addons} />
    </div>
  );
}
