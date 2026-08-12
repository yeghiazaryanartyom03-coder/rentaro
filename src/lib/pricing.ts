import {
  BookingPriceResult,
  CalculateBookingPriceParams,
  PriceBreakdownItem,
  Car,
  Currency,
  SeasonalRate
} from "@/lib/types";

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
  const targetTime = new Date(date).setHours(0, 0, 0, 0);

  const activeRates = (car.seasonalRates || []).filter((rate) => {
    const start = new Date(rate.startDate).setHours(0, 0, 0, 0);
    const end = new Date(rate.endDate).setHours(23, 59, 59, 999);
    return targetTime >= start && targetTime <= end;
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

export function calculateBookingPrice(
  params: CalculateBookingPriceParams
): BookingPriceResult {
  const { basePricePerDay, startDate, endDate, seasonalRates } = params;

  // Приводим к началу дня по UTC
  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setUTCHours(0, 0, 0, 0);
  end.setUTCHours(0, 0, 0, 0);

  const days: Array<{ date: Date; name: string; price: number; isSeasonal: boolean }> = [];
  const current = new Date(start);

  while (current < end) {
    const currentTime = current.getTime();

    const activeRates = seasonalRates.filter((rate) => {
      const rStart = new Date(rate.startDate);
      const rEnd = new Date(rate.endDate);
      rStart.setUTCHours(0, 0, 0, 0);
      rEnd.setUTCHours(23, 59, 59, 999);
      return currentTime >= rStart.getTime() && currentTime <= rEnd.getTime();
    });

    if (activeRates.length > 0) {
      activeRates.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
      const topRate = activeRates[0];
      const price = resolveSeasonalRatePrice(topRate, "AMD", basePricePerDay);
      days.push({
        date: new Date(current),
        name: topRate.name,
        price,
        isSeasonal: true,
      });
    } else {
      days.push({
        date: new Date(current),
        name: "Базовый тариф",
        price: basePricePerDay,
        isSeasonal: false,
      });
    }

    current.setUTCDate(current.getUTCDate() + 1);
  }

  if (days.length === 0) {
    return {
      totalPrice: 0,
      averagePricePerDay: 0,
      totalDays: 0,
      breakdown: [],
      hasSeasonalRateApplied: false,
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
  const totalDays = days.length;
  const averagePricePerDay = Math.round(totalPrice / totalDays);
  const hasSeasonalRateApplied = days.some((d) => d.isSeasonal);

  return {
    totalPrice,
    averagePricePerDay,
    totalDays,
    breakdown,
    hasSeasonalRateApplied,
  };
}
