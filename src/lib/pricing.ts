import {
  BookingPriceResult,
  CalculateBookingPriceParams,
  PriceBreakdownItem,
  Car,
  Currency,
  SeasonalRate
} from "@/lib/types";

export function getDailyPrice(
  date: Date,
  car: Car,
  currency: Currency = "AMD"
): { price: number; isSeasonal: boolean; rateName?: string } {
  const targetTime = new Date(date).setHours(0, 0, 0, 0);

  // Находим все сезонные тарифы, перекрывающие эту дату
  const activeRates = (car.seasonalRate || []).filter((rate) => {
    const start = new Date(rate.startDate).setHours(0, 0, 0, 0);
    const end = new Date(rate.endDate).setHours(23, 59, 59, 999);
    return targetTime >= start && targetTime <= end;
  });

  if (activeRates.length > 0) {
    // Сортируем по приоритету (наивысший приоритет — первый)
    activeRates.sort((a, b) => b.priority - a.priority);
    const topRate = activeRates[0];

    const priceKey = `price${currency}` as keyof SeasonalRate;
    return {
      price: (topRate[priceKey] as number) || 0,
      isSeasonal: true,
      rateName: topRate.name,
    };
  }

  // Базовая цена авто, если сезонного тарифа нет
  const basePriceKey = `price${currency}` as keyof Car;
  return {
    price: (car[basePriceKey] as number) || 0,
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
      activeRates.sort((a, b) => b.priority - a.priority);
      const topRate = activeRates[0];
      days.push({
        date: new Date(current),
        name: topRate.name,
        price: topRate.priceAMD,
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