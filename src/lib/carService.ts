import { prisma } from "@/lib/prisma";
import type {
  BodyType,
  CarAddonInput,
  FuelType,
  GearboxType,
  SeasonalRateInput,
} from "@/lib/types";
import type { Prisma } from "@prisma/client";

export type CreateCarInput = {
  brand: string;
  model: string;
  year: number;
  priceAMD: number;
  priceUSD: number;
  priceRUB: number; 
  fuel?: FuelType | null;
  gearbox: GearboxType;
  body: BodyType;
  color: Prisma.InputJsonValue;
  engine?: string | null;
  horsePower?: number | null;
  quantity: number;
  description?: Prisma.InputJsonValue | null;
  seats: number;
  images?: Array<{ url: string }>;
  seasonalRates?: SeasonalRateInput[];
  addons?: CarAddonInput[];
};

export async function createCar(data: CreateCarInput) {
  const { description, images, seats, seasonalRates, addons, ...carData } = data;

  const normalizedSeasonalRates = (seasonalRates ?? []).map((rate) => ({
    name: rate.name,
    startDate: new Date(rate.startDate),
    endDate: new Date(rate.endDate),
    priceAMD: Number(rate.priceAMD ?? rate.pricePerDay ?? 0),
    priceUSD: Number(rate.priceUSD ?? rate.pricePerDay ?? 0),
    priceRUB: Number(rate.priceRUB ?? rate.pricePerDay ?? 0),
    priority: rate.priority ?? 1,
  }));

  return prisma.car.create({
    data: {
      ...carData,
      seats,
      ...(description ? { description } : {}),
      ...(normalizedSeasonalRates.length > 0
        ? {
            seasonalRates: {
              create: normalizedSeasonalRates,
            },
          }
        : {}),
      ...(images && images.length > 0
        ? {
            images: {
              create: images.map((image) => ({ url: image.url })),
            },
          }
        : {}),
      ...(addons && addons.length > 0
        ? {
            addons: {
              create: addons.map((addon) => ({
                slug: addon.slug,
                labelKey: addon.labelKey,
                descKey: addon.descKey,
                priceAMD: addon.priceAMD,
                priceUSD: addon.priceUSD,
                priceRUB: addon.priceRUB,
                isAvailable: addon.isAvailable,
              })),
            },
          }
        : {}),
    },
    include: {
      images: true,
      seasonalRates: true,
      addons: true,
    },
  });
}
