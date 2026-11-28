import type { CarAddonInput } from "@/lib/types";

export const CAR_ADDON_OPTIONS = [
  {
    slug: "minimal-insurance",
    labelKey: "addons.minimalInsurance.label",
    descKey: "addons.minimalInsurance.desc",
    adminLabel: "Минимальная защита / ОСАГО",
    adminDesc: "Базовое покрытие ответственности перед третьими лицами.",
  },
  {
    slug: "basic-insurance",
    labelKey: "addons.basicInsurance.label",
    descKey: "addons.basicInsurance.desc",
    adminLabel: "Базовая защита / КАСКО",
    adminDesc: "Защита автомобиля с франшизой для стандартных поездок.",
  },
  {
    slug: "full-insurance",
    labelKey: "addons.fullInsurance.label",
    descKey: "addons.fullInsurance.desc",
    adminLabel: "Полное покрытие / Супер КАСКО",
    adminDesc: "Максимальная защита с нулевой франшизой.",
  },
  {
    slug: "child-seat-infant",
    labelKey: "addons.childSeatInfant.label",
    descKey: "addons.childSeatInfant.desc",
    adminLabel: "Детское кресло до 1 года",
    adminDesc: "Автолюлька для самых маленьких пассажиров.",
  },
  {
    slug: "child-seat",
    labelKey: "addons.childSeat.label",
    descKey: "addons.childSeat.desc",
    adminLabel: "Детское кресло",
    adminDesc: "Сертифицированное кресло для детей от 1 года.",
  },
  {
    slug: "booster-seat",
    labelKey: "addons.boosterSeat.label",
    descKey: "addons.boosterSeat.desc",
    adminLabel: "Бустер",
    adminDesc: "Бустер для подросших детей.",
  },
  {
    slug: "additional-driver",
    labelKey: "addons.additionalDriver.label",
    descKey: "addons.additionalDriver.desc",
    adminLabel: "Дополнительный водитель",
    adminDesc: "Внесение второго водителя в договор аренды.",
  },
  {
    slug: "gyumri-delivery",
    labelKey: "addons.gyumriDelivery.label",
    descKey: "addons.gyumriDelivery.desc",
    adminLabel: "Доставка в Гюмри",
    adminDesc: "Подача или возврат автомобиля в Гюмри.",
  },
] as const;

export const CAR_ADDON_LABELS = Object.fromEntries(
  CAR_ADDON_OPTIONS.map((addon) => [addon.labelKey, addon.adminLabel]),
);

const CAR_ADDON_SLUG_ALIASES: Record<string, (typeof CAR_ADDON_OPTIONS)[number]["slug"]> = {
  "минимальная-защита-осаго": "minimal-insurance",
  "базовая-защита-каско": "basic-insurance",
  "полное-покрытие-супер-каско": "full-insurance",
  "детское-автокресло-до-1-года": "child-seat-infant",
  "детское-автокресло-стандартное": "child-seat",
  "детское-сиденье-бустер": "booster-seat",
  "второй-водитель-в-договоре-аренды": "additional-driver",
  "доставка-в-гюмри": "gyumri-delivery",
};

export function getCanonicalCarAddonSlug(slug: string) {
  return CAR_ADDON_SLUG_ALIASES[slug] ?? slug;
}

export function getCarAddonOption(slug: string) {
  const canonicalSlug = getCanonicalCarAddonSlug(slug);
  return CAR_ADDON_OPTIONS.find((addon) => addon.slug === canonicalSlug);
}

export function isTranslationAddonLabel(value: string | null | undefined) {
  return typeof value === "string" && value.startsWith("addons.");
}

export function getAddonDisplayName(
  addon: Pick<CarAddonInput, "labelKey" | "slug">,
) {
  const option = getCarAddonOption(addon.slug);

  if (option && isTranslationAddonLabel(addon.labelKey)) {
    return option.adminLabel;
  }

  return addon.labelKey.trim() || option?.adminLabel || addon.slug;
}

export function getAddonDescription(
  addon: Pick<CarAddonInput, "descKey" | "slug">,
) {
  const option = getCarAddonOption(addon.slug);

  if (option && isTranslationAddonLabel(addon.descKey)) {
    return option.adminDesc;
  }

  return addon.descKey?.trim() ?? "";
}

export function parseCarAddons(value: FormDataEntryValue | null) {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value.toString()) as unknown;

    if (!Array.isArray(parsed)) {
      return null;
    }

    const addons: CarAddonInput[] = [];
    const seenSlugs = new Set<string>();

    for (const item of parsed) {
      if (!item || typeof item !== "object") {
        return null;
      }

      const addon = item as Partial<CarAddonInput> & Record<string, unknown>;
      const option =
        typeof addon.slug === "string" ? getCarAddonOption(addon.slug) : null;
      const priceAMD = Number(addon.priceAMD ?? 0);
      const priceUSD = Number(addon.priceUSD ?? 0);
      const priceRUB = Number(addon.priceRUB ?? 0);

      if (
        !option ||
        seenSlugs.has(option.slug) ||
        !Number.isFinite(priceAMD) ||
        priceAMD < 0 ||
        !Number.isFinite(priceUSD) ||
        priceUSD < 0 ||
        !Number.isFinite(priceRUB) ||
        priceRUB < 0
      ) {
        return null;
      }

      seenSlugs.add(option.slug);

      addons.push({
        id: typeof addon.id === "string" ? addon.id : undefined,
        slug: option.slug,
        labelKey: option.labelKey,
        descKey: option.descKey,
        priceAMD,
        priceUSD,
        priceRUB,
        isAvailable:
          typeof addon.isAvailable === "boolean" ? addon.isAvailable : true,
      });
    }

    return addons;
  } catch {
    return null;
  }
}
