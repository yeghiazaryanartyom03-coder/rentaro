import type { Addon, Car } from "@/lib/types";
import {
  CAR_ADDON_OPTIONS,
  getCanonicalCarAddonSlug,
} from "@/lib/carAddons";

export type SeasonalRateFormItem = {
  id: string;
  name: string;
  startMonth: string;
  startDay: string;
  endMonth: string;
  endDay: string;
  priceAMD: string;
  priceUSD: string;
  priceRUB: string;
};

export type DurationRateFormItem = {
  id: string;
  minDays: string;
  discountPercent: string;
};

export type AddonFormItem = {
  id: string;
  slug: string;
  label: string;
  desc: string;
  priceAMD: string;
  priceUSD: string;
  priceRUB: string;
  isAvailable: boolean;
};

export type CarFormState = {
  id: string;
  brand: string;
  model: string;
  year: string;
  priceAMD: string;
  priceUSD: string;
  priceRUB: string;
  fuel: string;
  gearbox: string;
  body: string;
  color: { ru: string; en: string };
  engine: string;
  horsePower: string;
  quantity: string;
  description: { ru: string; en: string };
  seats: string;
  seasonalRates: SeasonalRateFormItem[];
  durationRates: DurationRateFormItem[];
  addons: AddonFormItem[];
};

export function createDefaultAddonItems(
  savedAddons: Addon[] = [],
): AddonFormItem[] {
  const savedBySlug = new Map(
    savedAddons.map((addon) => [getCanonicalCarAddonSlug(addon.slug), addon]),
  );

  return CAR_ADDON_OPTIONS.map((option) => {
    const savedAddon = savedBySlug.get(option.slug);

    return {
      id: savedAddon?.id || `addon-${option.slug}`,
      slug: option.slug,
      label: option.adminLabel,
      desc: option.adminDesc,
      priceAMD: String(savedAddon?.priceAMD ?? ""),
      priceUSD: String(savedAddon?.priceUSD ?? ""),
      priceRUB: String(savedAddon?.priceRUB ?? ""),
      isAvailable: savedAddon?.isAvailable ?? true,
    };
  });
}

export function createEmptyCarForm(): CarFormState {
  return {
    id: "",
    brand: "",
    model: "",
    year: "",
    priceAMD: "",
    priceUSD: "",
    priceRUB: "",
    fuel: "",
    gearbox: "",
    body: "",
    color: { ru: "", en: "" },
    engine: "",
    horsePower: "",
    quantity: "",
    description: { ru: "", en: "" },
    seats: "",
    seasonalRates: [],
    durationRates: [],
    addons: createDefaultAddonItems(),
  };
}

function calculateDiscountPercent(
  basePrice: number | null | undefined,
  durationPrice: number | null | undefined,
) {
  if (!basePrice || basePrice <= 0 || durationPrice == null) {
    return "";
  }

  const discount = Math.round((1 - durationPrice / basePrice) * 100);
  return String(Math.min(99, Math.max(0, discount)));
}

export function getDurationRateDiscount(
  car: Car,
  rate: NonNullable<Car["durationRates"]>[number],
) {
  if (car.priceUSD > 0) {
    return calculateDiscountPercent(car.priceUSD, rate.priceUSD);
  }

  if (car.priceAMD > 0) {
    return calculateDiscountPercent(car.priceAMD, rate.priceAMD);
  }

  return calculateDiscountPercent(car.priceRUB, rate.priceRUB);
}
