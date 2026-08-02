import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { isAdminRequest } from "@/lib/adminAuth";
import { prisma } from "@/lib/prisma";
import fs from "fs/promises";
import path from "path";
import { isBodyType, isFuelType, isGearboxType } from "@/lib/carFields";
import type { BodyType, FuelType, GearboxType, LocalizedField, SeasonalRate } from "@/lib/types";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const UPLOAD_DIR = path.join(process.cwd(), "public", "cars");

function getFileExtension(fileName: string) {
  const extension = path.extname(fileName).toLowerCase();
  return extension || ".bin";
}

function buildSafeFileName(fileName: string) {
  const extension = getFileExtension(fileName);
  const baseName = path.basename(fileName, extension).replace(/[^a-zA-Z0-9_-]/g, "-");
  const uniqueSuffix = randomUUID().slice(0, 8);
  return `${baseName || "image"}-${uniqueSuffix}${extension}`;
}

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

function parseSeasonalRates(value: FormDataEntryValue | null) {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value.toString()) as unknown;

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((item): item is SeasonalRate => {
      if (!item || typeof item !== "object") {
        return false;
      }

      const rate = item as Partial<SeasonalRate> & Record<string, unknown>;
      return (
        typeof rate.name === "string" &&
        typeof rate.startDate === "string" &&
        typeof rate.endDate === "string" &&
        typeof rate.pricePerDay === "number"
      );
    });
  } catch {
    return [];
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
    const color = parseLocalizedField(formData.get("color"));
    const description = parseLocalizedField(formData.get("description"));
    const seasonalRates = parseSeasonalRates(formData.get("seasonalRates"));

    if (
      !brand ||
      !model ||
      !color ||
      !description ||
      !isGearboxType(gearboxValue) ||
      !isBodyType(bodyValue) ||
      (fuelValue && !isFuelType(fuelValue)) ||
      !Number.isFinite(year) ||
      !Number.isFinite(priceAMD) ||
      !Number.isFinite(priceUSD) ||
      !Number.isFinite(priceRUB) ||
      !Number.isFinite(quantity) ||
      !Number.isFinite(seats)
    ) {
      return apiError("Заполните обязательные поля автомобиля", 400);
    }

    const existingCar = await prisma.car.findUnique({
      where: { id: carId },
      select: { id: true },
    });

    if (!existingCar) {
      return apiError("Автомобиль не найден", 404);
    }

    const fuel: FuelType | null = fuelValue && isFuelType(fuelValue) ? fuelValue : null;
    const gearbox: GearboxType = isGearboxType(gearboxValue) ? gearboxValue : "MANUAL";
    const body: BodyType = isBodyType(bodyValue) ? bodyValue : "SEDAN";

    const normalizedSeasonalRates = seasonalRates.map((rate) => {
      const parsedStartDate = new Date(rate.startDate);
      const parsedEndDate = new Date(rate.endDate);
      const pricePerDay = Number(rate.pricePerDay ?? 0);

      return {
        name: rate.name.trim(),
        startDate: parsedStartDate,
        endDate: parsedEndDate,
        pricePerDay,
        priceAMD: pricePerDay,
        priceUSD: pricePerDay,
        priceRUB: pricePerDay,
        priority: 1,
      };
    });

    const hasInvalidSeasonalRate = normalizedSeasonalRates.some((rate) => {
      return (
        !rate.name ||
        !Number.isFinite(rate.pricePerDay) ||
        rate.pricePerDay <= 0 ||
        Number.isNaN(rate.startDate.getTime()) ||
        Number.isNaN(rate.endDate.getTime()) ||
        rate.startDate >= rate.endDate
      );
    });

    if (hasInvalidSeasonalRate) {
      return apiError("Проверьте сезонные тарифы", 400);
    }

    await fs.mkdir(UPLOAD_DIR, { recursive: true });

    const uploadedImagePaths: Array<{ url: string }> = [];

    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        return apiError("Поддерживаются только изображения JPEG, PNG и WEBP", 400);
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        return apiError("Размер файла не должен превышать 5 МБ", 400);
      }

      const safeFileName = buildSafeFileName(file.name);
      const destinationPath = path.join(UPLOAD_DIR, safeFileName);
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      await fs.writeFile(destinationPath, buffer);
      uploadedImagePaths.push({ url: `/cars/${safeFileName}` });
    }

    const car = await prisma.$transaction(async (tx) => {
      await tx.seasonalRate.deleteMany({ where: { carId } });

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
                seasonalRate: {
                  create: normalizedSeasonalRates,
                },
              }
            : {}),
        },
        include: {
          images: true,
          seasonalRate: true,
        },
      });

      return updatedCar;
    });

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

    // 1. НАХОДИМ КАРТИНКИ: Вытаскиваем все связанные фото, пока они живы в базе
    const carImages = await prisma.image.findMany({
      where: { carId },
    });

    // 2. ФИЗИЧЕСКОЕ УДАЛЕНИЕ: Перебираем картинки и чистим папку на сервере
    for (const img of carImages) {
      const imageUrl = img.url;

      // Если это внешняя ссылка (из интернета/гугла), просто пропускаем её
      if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
        continue;
      }

      try {
        // Собираем путь: корень проекта + папка public + путь из базы
        const filePath = path.join(process.cwd(), "public", imageUrl);
        
        // Удаляем файл с жесткого диска
        await fs.unlink(filePath);
      } catch (fileError) {
        // Кастуем к типу ошибок Node.js filesystem, чтобы линтер не ругался на .code
        const error = fileError as NodeJS.ErrnoException;

        // Если файла физически уже не было в папке, не ломаем весь процесс
        if (error.code === "ENOENT") {
          console.warn(`Файл уже удален с диска или не найден: ${imageUrl}`);
        } else {
          console.error(`Не удалось стереть файл ${imageUrl}:`, error);
        }
      }
    }

    // 3. ОЧИСТКА БАЗЫ: Теперь со спокойной душой удаляем записи из БД
    await prisma.image.deleteMany({ where: { carId } });
    await prisma.car.delete({ where: { id: carId } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Ошибка удаления автомобиля:", error);
    return apiError("Не удалось удалить автомобиль", 500);
  }
}
