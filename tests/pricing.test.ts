import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateBookingPrice,
  getDailyPrice,
  getDurationRateForDays,
} from "@/lib/pricing";
import type { Car, DurationRate, SeasonalRate } from "@/lib/types";

const baseCar: Car = {
  id: "car-1",
  brand: "Test",
  model: "Car",
  year: 2025,
  priceAMD: 20_000,
  priceUSD: 50,
  priceRUB: 4_000,
  quantity: 1,
  seats: 5,
  fuel: "PETROL",
  body: "SEDAN",
  gearbox: "AUTOMATIC",
  color: { ru: "Черный", en: "Black" },
};

function seasonalRate(
  overrides: Partial<SeasonalRate> = {},
): SeasonalRate {
  return {
    id: "season-1",
    carId: baseCar.id,
    name: "Summer",
    startDate: new Date("2000-06-01T00:00:00.000Z"),
    endDate: new Date("2000-08-31T23:59:59.999Z"),
    startMonth: 6,
    startDay: 1,
    endMonth: 8,
    endDay: 31,
    priceAMD: 30_000,
    priceUSD: 75,
    priceRUB: 6_000,
    priority: 1,
    ...overrides,
  };
}

function durationRate(
  minDays: number,
  prices: { amd: number; usd: number; rub: number },
): DurationRate {
  return {
    id: `duration-${minDays}`,
    carId: baseCar.id,
    minDays,
    priceAMD: prices.amd,
    priceUSD: prices.usd,
    priceRUB: prices.rub,
  };
}

describe("booking pricing", () => {
  it("calculates a base-price booking for each calendar day", () => {
    const result = calculateBookingPrice({
      basePricePerDay: baseCar.priceAMD,
      startDate: new Date(2026, 3, 10, 10),
      endDate: new Date(2026, 3, 13, 10),
      seasonalRates: [],
    });

    assert.equal(result.totalDays, 3);
    assert.equal(result.totalPrice, 60_000);
    assert.equal(result.averagePricePerDay, 20_000);
    assert.deepEqual(result.breakdown, [
      {
        name: "Базовый тариф",
        daysCount: 3,
        pricePerDay: 20_000,
        subtotal: 60_000,
        isSeasonal: false,
      },
    ]);
  });

  it("uses the requested currency for a seasonal daily price", () => {
    const result = getDailyPrice(
      new Date(2026, 6, 15, 12),
      { ...baseCar, seasonalRates: [seasonalRate()] },
      "USD",
    );

    assert.deepEqual(result, {
      price: 75,
      isSeasonal: true,
      rateName: "Summer",
    });
  });

  it("supports a season that crosses New Year", () => {
    const winter = seasonalRate({
      name: "Winter",
      startMonth: 12,
      startDay: 15,
      endMonth: 1,
      endDay: 10,
      priceAMD: 28_000,
    });

    assert.equal(
      getDailyPrice(
        new Date(2027, 0, 5, 12),
        { ...baseCar, seasonalRates: [winter] },
        "AMD",
      ).price,
      28_000,
    );
    assert.equal(
      getDailyPrice(
        new Date(2027, 1, 5, 12),
        { ...baseCar, seasonalRates: [winter] },
        "AMD",
      ).price,
      baseCar.priceAMD,
    );
  });

  it("chooses the highest-priority overlapping season", () => {
    const ordinary = seasonalRate({ id: "ordinary", priceAMD: 30_000 });
    const peak = seasonalRate({
      id: "peak",
      name: "Peak",
      priceAMD: 38_000,
      priority: 10,
    });

    const result = getDailyPrice(
      new Date(2026, 6, 15, 12),
      { ...baseCar, seasonalRates: [ordinary, peak] },
      "AMD",
    );

    assert.equal(result.price, 38_000);
    assert.equal(result.rateName, "Peak");
  });

  it("applies the selected duration discount to base and seasonal days", () => {
    const rates = [
      durationRate(3, { amd: 18_000, usd: 45, rub: 3_600 }),
      durationRate(5, { amd: 16_000, usd: 40, rub: 3_200 }),
    ];
    const result = calculateBookingPrice({
      basePricePerDay: baseCar.priceAMD,
      startDate: new Date(2026, 4, 30, 10),
      endDate: new Date(2026, 5, 5, 10),
      seasonalRates: [seasonalRate()],
      durationRates: rates,
      currency: "AMD",
    });

    assert.equal(result.totalDays, 6);
    assert.equal(result.durationRateApplied?.minDays, 5);
    assert.equal(result.breakdown[0]?.pricePerDay, 16_000);
    assert.equal(result.breakdown[0]?.daysCount, 2);
    assert.equal(result.breakdown[1]?.pricePerDay, 24_000);
    assert.equal(result.breakdown[1]?.daysCount, 4);
    assert.equal(result.totalPrice, 128_000);
  });

  it("selects the greatest duration threshold that fits", () => {
    const rates = [
      durationRate(1, { amd: 20_000, usd: 50, rub: 4_000 }),
      durationRate(3, { amd: 18_000, usd: 45, rub: 3_600 }),
      durationRate(10, { amd: 15_000, usd: 38, rub: 3_000 }),
    ];

    assert.equal(getDurationRateForDays(rates, 9)?.minDays, 3);
    assert.equal(getDurationRateForDays(rates, 10)?.minDays, 10);
    assert.equal(getDurationRateForDays(rates, 0), undefined);
  });

  it("returns an empty calculation for a non-positive period", () => {
    const date = new Date(2026, 3, 10, 10);
    const result = calculateBookingPrice({
      basePricePerDay: baseCar.priceAMD,
      startDate: date,
      endDate: date,
      seasonalRates: [],
    });

    assert.equal(result.totalDays, 0);
    assert.equal(result.totalPrice, 0);
    assert.deepEqual(result.breakdown, []);
  });
});
