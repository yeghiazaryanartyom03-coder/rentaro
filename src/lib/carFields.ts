import type { BodyType, FuelType, GearboxType, LocalizedField } from "@/lib/types";

export const FUEL_OPTIONS: Array<{
  value: FuelType;
  label: string;
  localized: LocalizedField;
}> = [
  { value: "PETROL", label: "Бензин / Petrol", localized: { ru: "Бензин", en: "Petrol" } },
  { value: "DIESEL", label: "Дизель / Diesel", localized: { ru: "Дизель", en: "Diesel" } },
  { value: "ELECTRIC", label: "Электро / Electric", localized: { ru: "Электро", en: "Electric" } },
  { value: "HYBRID", label: "Гибрид / Hybrid", localized: { ru: "Гибрид", en: "Hybrid" } },
];

export const GEARBOX_OPTIONS: Array<{
  value: GearboxType;
  label: string;
  localized: LocalizedField;
}> = [
  { value: "AUTOMATIC", label: "Автомат / Automatic", localized: { ru: "Автомат", en: "Automatic" } },
  { value: "MANUAL", label: "Механика / Manual", localized: { ru: "Механика", en: "Manual" } },
];

export const BODY_OPTIONS: Array<{
  value: BodyType;
  label: string;
  localized: LocalizedField;
}> = [
  { value: "SEDAN", label: "Седан / Sedan", localized: { ru: "Седан", en: "Sedan" } },
  { value: "SUV", label: "Внедорожник / SUV", localized: { ru: "Внедорожник", en: "SUV" } },
  { value: "HATCHBACK", label: "Хэтчбек / Hatchback", localized: { ru: "Хэтчбек", en: "Hatchback" } },
  { value: "COUPE", label: "Купе / Coupe", localized: { ru: "Купе", en: "Coupe" } },
  { value: "MINIVAN", label: "Минивэн / Minivan", localized: { ru: "Минивэн", en: "Minivan" } },
];

export const BODY_FILTER_OPTIONS = [
  { value: "ALL", localized: { ru: "Все", en: "All" } },
  ...BODY_OPTIONS,
] as const;

export function isFuelType(value: string): value is FuelType {
  return FUEL_OPTIONS.some((option) => option.value === value);
}

export function isGearboxType(value: string): value is GearboxType {
  return GEARBOX_OPTIONS.some((option) => option.value === value);
}

export function isBodyType(value: string): value is BodyType {
  return BODY_OPTIONS.some((option) => option.value === value);
}

export function getLocalizedEnumLabel(
  value: string | null | undefined,
  options: Array<{ value: string; localized: LocalizedField }>,
  locale: "ru" | "en",
) {
  if (!value) {
    return "";
  }

  return options.find((option) => option.value === value)?.localized[locale] ?? value;
}

export function getLocalizedFieldValue(value: unknown, locale: "ru" | "en") {
  if (!value) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "object" && value !== null) {
    const localized = value as Partial<LocalizedField>;
    return localized[locale] ?? localized.ru ?? localized.en ?? "";
  }

  return String(value);
}
