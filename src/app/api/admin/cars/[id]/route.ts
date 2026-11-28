import { NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { isAdminRequest } from "@/lib/adminAuth";
import { prisma } from "@/lib/prisma";
import fs from "fs/promises";
import path from "path";
import { isBodyType, isFuelType, isGearboxType } from "@/lib/carFields";
import { hasInvalidCarNumbers } from "@/lib/carValidation";
import {
  ALLOWED_IMAGE_TYPES,
  buildSafeCarImageFileName,
  CAR_UPLOAD_DIR,
  MAX_FILE_SIZE_BYTES,
} from "@/lib/carImageUpload";
import { parseCarAddons } from "@/lib/carAddons";
import {
  hasInvalidDurationRate,
  hasInvalidSeasonalRate,
  normalizeDurationRates,
  normalizeSeasonalRates,
  parseDurationRates,
  parseSeasonalRates,
} from "@/lib/carRates";
import type { BodyType, FuelType, GearboxType, LocalizedField } from "@/lib/types";

function parseLocalizedField(value: FormDataEntryValue | null) {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value.toString()) as Partial<LocalizedField>;

    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.ru !== "string" ||
      typeof parsed.en !== "string" ||
      !parsed.ru.trim() ||
      !parsed.en.trim()
    ) {
      return null;
    }

    return {
      ru: parsed.ru.trim(),
      en: parsed.en.trim(),
    };
  } catch {
    return null;
  }
}

function parseStringArray(value: FormDataEntryValue | null) {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value.toString()) as unknown;

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

async function uploadCarImage(file: File) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      error: apiError("Поддерживаются только изображения JPEG, PNG и WEBP", 400),
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      error: apiError("Размер файла не должен превышать 5 МБ", 400),
    };
  }

  const safeFileName = buildSafeCarImageFileName(file);
  const destinationPath = path.join(CAR_UPLOAD_DIR, safeFileName);
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  await fs.writeFile(destinationPath, buffer);

  return {
    path: { url: `/cars/${safeFileName}` },
  };
}

async function deleteLocalCarImage(imageUrl: string) {
  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
    return;
  }

  try {
    const filePath = path.join(process.cwd(), "public", imageUrl);
    await fs.unlink(filePath);
  } catch (fileError) {
    const error = fileError as NodeJS.ErrnoException;

    if (error.code === "ENOENT") {
      console.warn(`Файл уже удален с диска или не найден: ${imageUrl}`);
      return;
    }

    console.error(`Не удалось стереть файл ${imageUrl}:`, error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  try {
    if (!(await isAdminRequest())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const resolvedParams = await params;
    const carId = resolvedParams.id;
    const formData = await request.formData();
    const brand = formData.get("brand")?.toString() ?? "";
    const model = formData.get("model")?.toString() ?? "";
    const year = Number(formData.get("year"));
    const priceAMD = Number(formData.get("priceAMD"));
    const priceUSD = Number(formData.get("priceUSD"));
    const priceRUB = Number(formData.get("priceRUB"));
    const fuelValue = formData.get("fuel")?.toString() ?? "";
    const gearboxValue = formData.get("gearbox")?.toString() ?? "";
    const bodyValue = formData.get("body")?.toString() ?? "";
    const engine = formData.get("engine")?.toString() ?? null;
    const horsePower = formData.get("horsePower") ? Number(formData.get("horsePower")) : null;
    const quantity = Number(formData.get("quantity"));
    const seats = Number(formData.get("seats") ?? 0);
    const files = formData.getAll("images").filter((value): value is File => value instanceof File);
    const replacementFiles = formData
      .getAll("replacementImages")
      .filter((value): value is File => value instanceof File);
    const retainedImageIds = parseStringArray(formData.get("retainedImageIds"));
    const replacementImageIds = parseStringArray(formData.get("imageReplacementIds"));
    const color = parseLocalizedField(formData.get("color"));
    const description = parseLocalizedField(formData.get("description"));
    const seasonalRates = parseSeasonalRates(formData.get("seasonalRates"));
    const durationRates = parseDurationRates(formData.get("durationRates"));
    const addons = parseCarAddons(formData.get("addons"));

    if (
      !brand ||
      !model ||
      !color ||
      !description ||
      !addons ||
      !isGearboxType(gearboxValue) ||
      !isBodyType(bodyValue) ||
      (fuelValue && !isFuelType(fuelValue)) ||
      hasInvalidCarNumbers({
        year,
        priceAMD,
        priceUSD,
        priceRUB,
        quantity,
        seats,
        horsePower,
      })
    ) {
      return apiError("Заполните обязательные поля автомобиля", 400);
    }

    const existingCar = await prisma.car.findUnique({
      where: { id: carId },
      select: { id: true, images: true },
    });

    if (!existingCar) {
      return apiError("Автомобиль не найден", 404);
    }

    const hasImageSync = formData.has("retainedImageIds");
    const existingImageIds = new Set(existingCar.images.map((image) => image.id));
    const retainedImageIdSet = new Set(retainedImageIds);
    const replacementImageIdSet = new Set(replacementImageIds);

    const hasInvalidRetainedImage = retainedImageIds.some(
      (imageId) => !existingImageIds.has(imageId),
    );
    const hasInvalidReplacementImage = replacementImageIds.some(
      (imageId) => !retainedImageIdSet.has(imageId),
    );

    if (
      replacementImageIds.length !== replacementFiles.length ||
      hasInvalidRetainedImage ||
      hasInvalidReplacementImage
    ) {
      return apiError("Проверьте данные фотографий автомобиля", 400);
    }

    const fuel: FuelType | null = fuelValue && isFuelType(fuelValue) ? fuelValue : null;
    const gearbox: GearboxType = isGearboxType(gearboxValue) ? gearboxValue : "MANUAL";
    const body: BodyType = isBodyType(bodyValue) ? bodyValue : "SEDAN";

    const normalizedSeasonalRates = normalizeSeasonalRates(seasonalRates);
    const normalizedDurationRates = normalizeDurationRates(durationRates, {
      priceAMD,
      priceUSD,
      priceRUB,
    });

    if (hasInvalidSeasonalRate(normalizedSeasonalRates)) {
      return apiError("Проверьте сезонные тарифы", 400);
    }

    if (hasInvalidDurationRate(normalizedDurationRates)) {
      return apiError("Проверьте тарифы по длительности аренды", 400);
    }

    await fs.mkdir(CAR_UPLOAD_DIR, { recursive: true });

    const uploadedImagePaths: Array<{ url: string }> = [];
    const replacementUploads: Array<{ id: string; url: string }> = [];

    for (const file of files) {
      const upload = await uploadCarImage(file);

      if (upload.error) {
        return upload.error;
      }

      uploadedImagePaths.push(upload.path);
    }

    for (const [index, file] of replacementFiles.entries()) {
      const upload = await uploadCarImage(file);

      if (upload.error) {
        return upload.error;
      }

      replacementUploads.push({
        id: replacementImageIds[index],
        url: upload.path.url,
      });
    }

    const imagesToDelete = hasImageSync
      ? existingCar.images.filter((image) => !retainedImageIdSet.has(image.id))
      : [];
    const imagesToReplace = existingCar.images.filter((image) =>
      replacementImageIdSet.has(image.id),
    );

    const car = await prisma.$transaction(async (tx) => {
      await tx.seasonalRate.deleteMany({ where: { carId } });
      await tx.durationRate.deleteMany({ where: { carId } });
      await tx.addon.deleteMany({ where: { carId } });

      if (imagesToDelete.length > 0) {
        await tx.image.deleteMany({
          where: { id: { in: imagesToDelete.map((image) => image.id) } },
        });
      }

      for (const image of replacementUploads) {
        await tx.image.update({
          where: { id: image.id },
          data: { url: image.url },
        });
      }

      const updatedCar = await tx.car.update({
        where: { id: carId },
        data: {
          brand,
          model,
          year,
          priceAMD,
          priceUSD,
          priceRUB,
          fuel,
          gearbox,
          body,
          color,
          engine,
          horsePower,
          quantity,
          description,
          seats,
          ...(uploadedImagePaths.length > 0
            ? {
                images: {
                  create: uploadedImagePaths,
                },
              }
            : {}),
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
          ...(addons.length > 0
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

      return updatedCar;
    });

    await Promise.all([
      ...imagesToDelete.map((image) => deleteLocalCarImage(image.url)),
      ...imagesToReplace.map((image) => deleteLocalCarImage(image.url)),
    ]);

    return NextResponse.json(car);
  } catch (error) {
    console.error("Ошибка редактирования автомобиля:", error);
    return apiError("Не удалось обновить автомобиль", 500);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  try {
    if (!(await isAdminRequest())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const resolvedParams = await params;
    const carId = resolvedParams.id;

    const existingCar = await prisma.car.findUnique({
      where: { id: carId },
      select: {
        id: true,
        images: true,
        _count: {
          select: {
            bookings: true,
          },
        },
      },
    });

    if (!existingCar) {
      return apiError("Автомобиль не найден", 404);
    }

    if (existingCar._count.bookings > 0) {
      return apiError(
        "Нельзя удалить автомобиль, у которого есть бронирования",
        400,
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.image.deleteMany({ where: { carId } });
      await tx.seasonalRate.deleteMany({ where: { carId } });
      await tx.durationRate.deleteMany({ where: { carId } });
      await tx.addon.deleteMany({ where: { carId } });
      await tx.car.delete({ where: { id: carId } });
    });

    await Promise.all(
      existingCar.images.map((image) => deleteLocalCarImage(image.url)),
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Ошибка удаления автомобиля:", error);
    return apiError("Не удалось удалить автомобиль", 500);
  }
}
