import { FooterCTA } from "./components/FooterCTA";
import { FooterHome } from "./components/FooterHome";
import { Hero } from "./components/Hero";
import { Philosophy } from "./components/Philosophy";
import { CarCard, type FeaturedCar } from "./components/CarCard";
import { TravelPlanner, type Region } from "./components/TravelPlanner";
import { HowItWorks } from "./components/HowItWorks";
import { prisma } from "@/lib/prisma";
import { getLocalizedFieldValue } from "@/lib/carFields";
import { getLocale, getTranslations } from "next-intl/server";
import type { Car } from "@/lib/types";

const routePositions: Record<Region["id"], Region["position"]> = {
  yerevan: { x: 45, y: 63 },
  sevan: { x: 63, y: 38 },
  tatev: { x: 55, y: 83 },
  dilijan: { x: 50, y: 28 },
  gyumri: { x: 35, y: 40 },
};

const routeCarModels: Record<Region["id"], string> = {
  yerevan: "Camry",
  sevan: "Rio X-line",
  tatev: "Forte",
  dilijan: "Optima",
  gyumri: "Versa",
};

type HomeCar = Car & {
  images: NonNullable<Car["images"]>;
};

function getCarName(car: Pick<Car, "brand" | "model" | "year">) {
  return `${car.brand} ${car.model} ${car.year}`;
}

function getCarImage(car: HomeCar) {
  return car.images[0]?.url ?? "/placeholder-car.png";
}

function getRouteCar(
  cars: HomeCar[],
  routeId: Region["id"],
  usedCarIds: Set<string>,
) {
  const preferredCar = cars.find(
    (car) =>
      car.model.toLowerCase() === routeCarModels[routeId].toLowerCase() &&
      !usedCarIds.has(car.id),
  );
  const fallbackCar = cars.find((car) => !usedCarIds.has(car.id)) ?? cars[0];

  if (preferredCar) {
    usedCarIds.add(preferredCar.id);
    return preferredCar;
  }

  if (fallbackCar) {
    usedCarIds.add(fallbackCar.id);
  }

  return fallbackCar;
}

function buildRouteRegions(cars: HomeCar[]) {
  const usedCarIds = new Set<string>();
  const routeIds: Region["id"][] = ["yerevan", "sevan", "tatev", "dilijan", "gyumri"];

  return routeIds
    .map((routeId) => {
      const car = getRouteCar(cars, routeId, usedCarIds);

      if (!car) {
        return null;
      }

      return {
        id: routeId,
        position: routePositions[routeId],
        car: {
          id: car.id,
          name: getCarName(car),
          image: getCarImage(car),
        },
      } satisfies Region;
    })
    .filter((region): region is Region => Boolean(region));
}

export default async function HomePage() {
  const locale = (await getLocale()) === "en" ? "en" : "ru";
  const t = await getTranslations("CarGallery");
  const cars = await prisma.car.findMany({
    include: {
      images: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
  const routeRegions = buildRouteRegions(cars);
  const featuredCars = cars.slice(0, 3);

  return (
    <main className="overflow-x-hidden bg-[#0B0B0B] text-white">
      <Hero />
      <Philosophy />
      <TravelPlanner regions={routeRegions} />

      <section className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="max-w-2xl">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-[#FF7A00]">
            {t("badge")}
          </p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight sm:text-5xl">
            {t("title")}
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {featuredCars.map((car, index) => {
            const localizedCar = {
              name: getCarName(car),
              image: getCarImage(car),
              description: getLocalizedFieldValue(car.description, locale),
              price: t("priceFrom", {
                price: car.priceAMD.toLocaleString("ru-RU"),
              }),
            } satisfies FeaturedCar;

            return (
              <CarCard key={car.id} car={localizedCar} index={index} />
            );
          })}
        </div>
      </section>

      <HowItWorks />
      <FooterCTA />
      <FooterHome />
    </main>
  );
}
