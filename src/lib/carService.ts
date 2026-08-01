import { prisma } from "@/lib/prisma";
import type { BodyType, FuelType, GearboxType } from "@/lib/types";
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
};

export async function createCar(data: CreateCarInput) {
  const { description, images, seats, ...carData } = data;

  return prisma.car.create({
    data: {
      ...carData,
      seats,
      ...(description ? { description } : {}),
      ...(images && images.length > 0
        ? {
            images: {
              create: images.map((image) => ({ url: image.url })),
            },
          }
        : {}),
    },
  });
}
