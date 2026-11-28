import {
  BookingPriceResult,
  CalculateBookingPriceParams,
  PriceBreakdownItem,
  Car,
  Currency,
  DurationRate,
  SeasonalRate,
} from "@/lib/types";

const MONTH_DAY_MULTIPLIER = 100;

function getMonthDayValue(month: number, day: number) {
  return month * MONTH_DAY_MULTIPLIER + day;
}

function getDateMonthDayValue(date: Date) {
  return getMonthDayValue(date.getMonth() + 1, date.getDate());
}

function getRateBoundary(rate: SeasonalRate, boundary: "start" | "end") {
  const monthKey = `${boundary}Month` as keyof SeasonalRate;
  const dayKey = `${boundary}Day` as keyof SeasonalRate;
  const fallbackDate = new Date(boundary === "start" ? rate.startDate : rate.endDate);
  const month = Number(rate[monthKey] ?? fallbackDate.getUTCMonth() + 1);
  const day = Number(rate[dayKey] ?? fallbackDate.getUTCDate());

  return getMonthDayValue(month, day);
}

function isDateInSeasonalRate(date: Date, rate: SeasonalRate) {
  const target = getDateMonthDayValue(date);
  const start = getRateBoundary(rate, "start");
  const end = getRateBoundary(rate, "end");

  if (start <= end) {
    return target >= start && target <= end;
  }

  return target >= start || target <= end;
}

function resolveDurationRatePrice(
  rate: DurationRate | undefined,
  currency: Currency,
  fallback: number,
) {
  if (!rate) {
    return fallback;
  }

  const currencyKey = `price${currency}` as keyof DurationRate;
  const currencyValue = rate[currencyKey];

  return typeof currencyValue === "number" && Number.isFinite(currencyValue)
    ? currencyValue
    : fallback;
}

function getDurationRateMultiplier(
  rate: DurationRate | undefined,
  currency: Currency,
  basePricePerDay: number,
) {
  if (!rate || basePricePerDay <= 0) {
    return 1;
  }

  const durationPrice = resolveDurationRatePrice(rate, currency, basePricePerDay);
  const multiplier = durationPrice / basePricePerDay;

  return Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;
}

function applyDurationMultiplier(price: number, multiplier: number) {
  return Math.round(price * multiplier);
}

export function getDurationRateForDays(
  durationRates: DurationRate[] | undefined,
  totalDays: number,
) {
  return (durationRates ?? [])
    .filter((rate) => rate.minDays <= totalDays)
    .sort((a, b) => b.minDays - a.minDays)[0];
}

function resolveSeasonalRatePrice(
  rate: SeasonalRate,
  currency: Currency,
  fallback: number,
): number {
  const currencyKey = `price${currency}` as keyof SeasonalRate;
  const currencyValue = rate[currencyKey];

  if (typeof currencyValue === "number" && Number.isFinite(currencyValue)) {
    return currencyValue;
  }

  if (typeof rate.pricePerDay === "number" && Number.isFinite(rate.pricePerDay)) {
    return rate.pricePerDay;
  }

  return fallback;
}

export function getDailyPrice(
  date: Date,
  car: Car,
  currency: Currency = "AMD",
): { price: number; isSeasonal: boolean; rateName?: string } {
  const activeRates = (car.seasonalRates || []).filter((rate) => {
    return isDateInSeasonalRate(date, rate);
  });

  if (activeRates.length > 0) {
    activeRates.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
    const topRate = activeRates[0];
    const basePriceKey = `price${currency}` as keyof Car;
    const fallback = Number((car[basePriceKey] as number | undefined) ?? 0);

    return {
      price: resolveSeasonalRatePrice(topRate, currency, fallback),
      isSeasonal: true,
      rateName: topRate.name,
    };
  }

  const basePriceKey = `price${currency}` as keyof Car;
  return {
    price: Number((car[basePriceKey] as number | undefined) ?? 0),
    isSeasonal: false,
  };
}

export function getCarBasePrice(car: Car, currency: Currency = "AMD") {
  const basePriceKey = `price${currency}` as keyof Car;
  return Number((car[basePriceKey] as number | undefined) ?? 0);
}

export function getMinimumDailyPriceForPeriod({
  car,
  startDate,
  endDate,
  currency = "AMD",
}: {
  car: Car;
  startDate: Date;
  endDate: Date;
  currency?: Currency;
}) {
  const basePricePerDay = getCarBasePrice(car, currency);
  const calculation = calculateBookingPrice({
    basePricePerDay,
    startDate,
    endDate,
    seasonalRates: car.seasonalRates ?? [],
    durationRates: car.durationRates ?? [],
    currency,
  });

  if (calculation.breakdown.length === 0) {
    return basePricePerDay;
  }

  return Math.min(...calculation.breakdown.map((item) => item.pricePerDay));
}

export function calculateBookingPrice(
  params: CalculateBookingPriceParams
): BookingPriceResult {
  const {
    basePricePerDay,
    startDate,
    endDate,
    seasonalRates,
    durationRates,
    currency = "AMD",
  } = params;

  // Считаем календарные дни в локальной зоне, как их выбирает пользователь.
  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  const totalDays = Math.max(
    0,
    Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)),
  );
  const durationRate = getDurationRateForDays(durationRates, totalDays);
  const durationMultiplier = getDurationRateMultiplier(
    durationRate,
    currency,
    basePricePerDay,
  );

  const days: Array<{ date: Date; name: string; price: number; isSeasonal: boolean }> = [];
  const current = new Date(start);

  while (current < end) {
    const activeRates = seasonalRates.filter((rate) => {
      return isDateInSeasonalRate(current, rate);
    });

    if (activeRates.length > 0) {
      activeRates.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
      const topRate = activeRates[0];
      const seasonalPrice = resolveSeasonalRatePrice(
        topRate,
        currency,
        basePricePerDay,
      );
      const price = applyDurationMultiplier(seasonalPrice, durationMultiplier);
      days.push({
        date: new Date(current),
        name: durationRate
          ? `${topRate.name} · от ${durationRate.minDays} дн.`
          : topRate.name,
        price,
        isSeasonal: true,
      });
    } else {
      days.push({
        date: new Date(current),
        name: durationRate
          ? `Тариф от ${durationRate.minDays} дн.`
          : "Базовый тариф",
        price: applyDurationMultiplier(basePricePerDay, durationMultiplier),
        isSeasonal: false,
      });
    }

    current.setDate(current.getDate() + 1);
  }

  if (days.length === 0) {
    return {
      totalPrice: 0,
      averagePricePerDay: 0,
      totalDays: 0,
      breakdown: [],
      hasSeasonalRateApplied: false,
      durationRateApplied: durationRate,
    };
  }

  // Группировка одинаковых периодов
  const breakdown: PriceBreakdownItem[] = [];
  let currentGroup: PriceBreakdownItem | null = null;

  for (const day of days) {
    if (
      !currentGroup ||
      currentGroup.name !== day.name ||
      currentGroup.pricePerDay !== day.price
    ) {
      if (currentGroup) breakdown.push(currentGroup);
      currentGroup = {
        name: day.name,
        daysCount: 1,
        pricePerDay: day.price,
        subtotal: day.price,
        isSeasonal: day.isSeasonal,
      };
    } else {
      currentGroup.daysCount += 1;
      currentGroup.subtotal += day.price;
    }
  }
  if (currentGroup) breakdown.push(currentGroup);

  const totalPrice = days.reduce((sum, d) => sum + d.price, 0);
  const averagePricePerDay = Math.round(totalPrice / totalDays);
  const hasSeasonalRateApplied = days.some((d) => d.isSeasonal);

  return {
    totalPrice,
    averagePricePerDay,
    totalDays,
    breakdown,
    hasSeasonalRateApplied,
    durationRateApplied: durationRate,
  };
}
