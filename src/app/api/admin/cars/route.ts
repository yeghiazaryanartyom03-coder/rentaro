import { NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { isAdminRequest } from "@/lib/adminAuth";
import { createCar } from "@/lib/carService";
import { isBodyType, isFuelType, isGearboxType } from "@/lib/carFields";
import { hasInvalidCarNumbers } from "@/lib/carValidation";
import {
  deleteCarImage,
  uploadCarImage,
  validateCarImage,
} from "@/lib/carImageUpload";
import type { StoredCarImage } from "@/lib/carImageUpload";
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

    for (const file of files) {
      const validationError = validateCarImage(file);

      if (validationError) {
        return apiError(validationError, 400);
      }
    }

    const uploadedImages: StoredCarImage[] = [];

    try {
      for (const file of files) {
        uploadedImages.push(await uploadCarImage(file));
      }
    } catch (uploadError) {
      await Promise.allSettled(uploadedImages.map((image) => deleteCarImage(image)));
      throw uploadError;
    }

    try {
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
        images: uploadedImages,
        seasonalRates: normalizedSeasonalRates,
        durationRates: normalizedDurationRates,
        addons,
      });

      return NextResponse.json(car);
    } catch (databaseError) {
      await Promise.allSettled(uploadedImages.map((image) => deleteCarImage(image)));
      throw databaseError;
    }
  } catch (error) {
    console.error("Ошибка создания автомобиля:", error);
    return apiError("Не удалось создать автомобиль", 500);
  }
}
