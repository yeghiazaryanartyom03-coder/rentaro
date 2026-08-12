import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { apiError } from "@/lib/apiError";
import { isAdminRequest } from "@/lib/adminAuth";
import { createCar } from "@/lib/carService";
import { isBodyType, isFuelType, isGearboxType } from "@/lib/carFields";
import { hasInvalidCarNumbers } from "@/lib/carValidation";
import {
  ALLOWED_IMAGE_TYPES,
  buildSafeCarImageFileName,
  CAR_UPLOAD_DIR,
  MAX_FILE_SIZE_BYTES,
} from "@/lib/carImageUpload";
import { parseCarAddons } from "@/lib/carAddons";
import type { BodyType, FuelType, GearboxType, LocalizedField, SeasonalRate } from "@/lib/types";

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
        typeof rate.priceAMD === "number" &&
        typeof rate.priceUSD === "number" &&
        typeof rate.priceRUB === "number"
      );
    });
  } catch {
    return [];
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isAdminRequest())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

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

    const fuel: FuelType | null = fuelValue && isFuelType(fuelValue) ? fuelValue : null;
    const gearbox: GearboxType = isGearboxType(gearboxValue) ? gearboxValue : "MANUAL";
    const body: BodyType = isBodyType(bodyValue) ? bodyValue : "SEDAN";

    const normalizedSeasonalRates = seasonalRates.map((rate) => {
      const parsedStartDate = new Date(rate.startDate);
      const parsedEndDate = new Date(rate.endDate);
      const priceAMD = Number(rate.priceAMD ?? 0);
      const priceUSD = Number(rate.priceUSD ?? 0);
      const priceRUB = Number(rate.priceRUB ?? 0);

      return {
        name: rate.name.trim(),
        startDate: parsedStartDate,
        endDate: parsedEndDate,
        priceAMD,
        priceUSD,
        priceRUB,
        priority: 1,
      };
    });

    const hasInvalidSeasonalRate = normalizedSeasonalRates.some((rate) => {
      return (
        !rate.name ||
        !Number.isFinite(rate.priceAMD) ||
        rate.priceAMD <= 0 ||
        !Number.isFinite(rate.priceUSD) ||
        rate.priceUSD <= 0 ||
        !Number.isFinite(rate.priceRUB) ||
        rate.priceRUB <= 0 ||
        Number.isNaN(rate.startDate.getTime()) ||
        Number.isNaN(rate.endDate.getTime()) ||
        rate.startDate >= rate.endDate
      );
    });

    if (hasInvalidSeasonalRate) {
      return apiError("Проверьте сезонные тарифы", 400);
    }

    await mkdir(CAR_UPLOAD_DIR, { recursive: true });

    const uploadedImagePaths: Array<{ url: string }> = [];

    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        return apiError("Поддерживаются только изображения JPEG, PNG и WEBP", 400);
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        return apiError("Размер файла не должен превышать 5 МБ", 400);
      }

      const safeFileName = buildSafeCarImageFileName(file);
      const destinationPath = path.join(CAR_UPLOAD_DIR, safeFileName);
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      await writeFile(destinationPath, buffer);
      uploadedImagePaths.push({ url: `/cars/${safeFileName}` });
    }

    const car = await createCar({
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
      images: uploadedImagePaths,
      seasonalRates: normalizedSeasonalRates,
      addons,
    });

    return NextResponse.json(car);
  } catch (error) {
    console.error("Ошибка создания автомобиля:", error);
    return apiError("Не удалось создать автомобиль", 500);
  }
}
