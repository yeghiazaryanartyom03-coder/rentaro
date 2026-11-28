import { prisma } from "@/lib/prisma";
import type {
  BodyType,
  CarAddonInput,
  DurationRateInput,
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
  images?: Array<{ url: string; storageKey?: string | null }>;
  seasonalRates?: SeasonalRateInput[];
  durationRates?: DurationRateInput[];
  addons?: CarAddonInput[];
};

export async function createCar(data: CreateCarInput) {
  const {
    description,
    images,
    seats,
    seasonalRates,
    durationRates,
    addons,
    ...carData
  } = data;

  const normalizedSeasonalRates = (seasonalRates ?? []).map((rate) => ({
    name: rate.name,
    startDate: new Date(rate.startDate),
    endDate: new Date(rate.endDate),
    startMonth: Number(rate.startMonth ?? new Date(rate.startDate).getUTCMonth() + 1),
    startDay: Number(rate.startDay ?? new Date(rate.startDate).getUTCDate()),
    endMonth: Number(rate.endMonth ?? new Date(rate.endDate).getUTCMonth() + 1),
    endDay: Number(rate.endDay ?? new Date(rate.endDate).getUTCDate()),
    priceAMD: Number(rate.priceAMD ?? rate.pricePerDay ?? 0),
    priceUSD: Number(rate.priceUSD ?? rate.pricePerDay ?? 0),
    priceRUB: Number(rate.priceRUB ?? rate.pricePerDay ?? 0),
    priority: rate.priority ?? 1,
  }));

  const normalizedDurationRates = (durationRates ?? []).map((rate) => ({
    minDays: Number(rate.minDays),
    priceAMD: Number(rate.priceAMD ?? 0),
    priceUSD: Number(rate.priceUSD ?? 0),
    priceRUB: Number(rate.priceRUB ?? 0),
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
      ...(normalizedDurationRates.length > 0
        ? {
            durationRates: {
              create: normalizedDurationRates,
            },
          }
        : {}),
      ...(images && images.length > 0
        ? {
            images: {
              create: images.map((image) => ({
                url: image.url,
                storageKey: image.storageKey,
              })),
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
      durationRates: true,
      addons: true,
    },
  });
}
