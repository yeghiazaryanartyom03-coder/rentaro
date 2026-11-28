import type { DurationRate, SeasonalRate } from "@/lib/types";

type ParsedSeasonalRate = Pick<
  SeasonalRate,
  | "id"
  | "name"
  | "startMonth"
  | "startDay"
  | "endMonth"
  | "endDay"
  | "priceAMD"
  | "priceUSD"
  | "priceRUB"
>;

type ParsedDurationRate = Pick<
  DurationRate,
  "id" | "minDays" | "priceAMD" | "priceUSD" | "priceRUB"
> & {
  discountPercent?: number;
};

type BaseCarPrices = {
  priceAMD: number;
  priceUSD: number;
  priceRUB: number;
};

function parseJsonArray(value: FormDataEntryValue | null) {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value.toString()) as unknown;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function isValidMonthDay(month: number, day: number) {
  if (
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1
  ) {
    return false;
  }

  return day <= new Date(Date.UTC(2000, month, 0)).getUTCDate();
}

function createReferenceDate(month: number, day: number, endOfDay = false) {
  return new Date(
    Date.UTC(2000, month - 1, day, endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0, endOfDay ? 999 : 0),
  );
}

export function parseSeasonalRates(value: FormDataEntryValue | null) {
  return parseJsonArray(value).filter((item): item is ParsedSeasonalRate => {
    if (!item || typeof item !== "object") {
      return false;
    }

    const rate = item as Partial<ParsedSeasonalRate>;
    return (
      typeof rate.name === "string" &&
      typeof rate.startMonth === "number" &&
      typeof rate.startDay === "number" &&
      typeof rate.endMonth === "number" &&
      typeof rate.endDay === "number" &&
      typeof rate.priceAMD === "number" &&
      typeof rate.priceUSD === "number" &&
      typeof rate.priceRUB === "number"
    );
  });
}

export function normalizeSeasonalRates(seasonalRates: ParsedSeasonalRate[]) {
  return seasonalRates.map((rate) => {
    const startMonth = Number(rate.startMonth);
    const startDay = Number(rate.startDay);
    const endMonth = Number(rate.endMonth);
    const endDay = Number(rate.endDay);
    const priceAMD = Number(rate.priceAMD ?? 0);
    const priceUSD = Number(rate.priceUSD ?? 0);
    const priceRUB = Number(rate.priceRUB ?? 0);

    return {
      name: rate.name.trim(),
      startMonth,
      startDay,
      endMonth,
      endDay,
      startDate: createReferenceDate(startMonth, startDay),
      endDate: createReferenceDate(endMonth, endDay, true),
      priceAMD,
      priceUSD,
      priceRUB,
      priority: 1,
    };
  });
}

export function hasInvalidSeasonalRate(
  seasonalRates: ReturnType<typeof normalizeSeasonalRates>,
) {
  return seasonalRates.some((rate) => {
    return (
      !rate.name ||
      !isValidMonthDay(rate.startMonth, rate.startDay) ||
      !isValidMonthDay(rate.endMonth, rate.endDay) ||
      !Number.isFinite(rate.priceAMD) ||
      rate.priceAMD <= 0 ||
      !Number.isFinite(rate.priceUSD) ||
      rate.priceUSD <= 0 ||
      !Number.isFinite(rate.priceRUB) ||
      rate.priceRUB <= 0
    );
  });
}

export function parseDurationRates(value: FormDataEntryValue | null) {
  return parseJsonArray(value).filter((item): item is ParsedDurationRate => {
    if (!item || typeof item !== "object") {
      return false;
    }

    const rate = item as Partial<ParsedDurationRate>;
    return (
      typeof rate.minDays === "number" &&
      (typeof rate.discountPercent === "number" ||
        (typeof rate.priceAMD === "number" &&
          typeof rate.priceUSD === "number" &&
          typeof rate.priceRUB === "number"))
    );
  });
}

function resolveDurationPrice(
  basePrice: number,
  discountPercent: number | undefined,
  explicitPrice: number | undefined,
) {
  if (typeof discountPercent === "number") {
    if (
      !Number.isFinite(discountPercent) ||
      discountPercent < 0 ||
      discountPercent >= 100
    ) {
      return 0;
    }

    const multiplier = 1 - discountPercent / 100;
    return Math.round(basePrice * multiplier);
  }

  return Number(explicitPrice ?? 0);
}

export function normalizeDurationRates(
  durationRates: ParsedDurationRate[],
  basePrices: BaseCarPrices,
) {
  return durationRates.map((rate) => {
    const discountPercent =
      typeof rate.discountPercent === "number"
        ? Number(rate.discountPercent)
        : undefined;

    return {
      minDays: Number(rate.minDays),
      priceAMD: resolveDurationPrice(
        basePrices.priceAMD,
        discountPercent,
        rate.priceAMD,
      ),
      priceUSD: resolveDurationPrice(
        basePrices.priceUSD,
        discountPercent,
        rate.priceUSD,
      ),
      priceRUB: resolveDurationPrice(
        basePrices.priceRUB,
        discountPercent,
        rate.priceRUB,
      ),
    };
  });
}

export function hasInvalidDurationRate(
  durationRates: ReturnType<typeof normalizeDurationRates>,
) {
  const minDays = durationRates.map((rate) => rate.minDays);

  return (
    new Set(minDays).size !== minDays.length ||
    durationRates.some((rate) => {
      return (
        !Number.isInteger(rate.minDays) ||
        rate.minDays < 1 ||
        rate.minDays > 31 ||
        !Number.isFinite(rate.priceAMD) ||
        rate.priceAMD <= 0 ||
        !Number.isFinite(rate.priceUSD) ||
        rate.priceUSD <= 0 ||
        !Number.isFinite(rate.priceRUB) ||
        rate.priceRUB <= 0
      );
    })
  );
}
