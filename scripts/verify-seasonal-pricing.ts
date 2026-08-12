import assert from "node:assert/strict";
import { calculateBookingPrice, getDailyPrice } from "../src/lib/pricing";
import type { Car, SeasonalRate } from "../src/lib/types";

const seasonalRate: SeasonalRate = {
  id: "season-1",
  carId: "car-1",
  name: "Summer Peak",
  startDate: new Date("2026-07-01T00:00:00.000Z"),
  endDate: new Date("2026-07-31T23:59:59.999Z"),
  pricePerDay: 1400,
  priceAMD: 1200,
  priceUSD: 1300,
  priceRUB: 1400,
  priority: 1,
};

const car: Car = {
  id: "car-1",
  brand: "Test",
  model: "Car",
  year: 2024,
  priceAMD: 1000,
  priceUSD: 1100,
  priceRUB: 1200,
  quantity: 1,
  seats: 4,
  body: "SEDAN",
  gearbox: "AUTOMATIC",
  fuel: "PETROL",
  color: { ru: "Черный", en: "Black" },
  description: { ru: "Тест", en: "Test" },
  seasonalRates: [seasonalRate],
};

const dailyPrice = getDailyPrice(new Date("2026-07-10"), car, "USD");
assert.equal(dailyPrice.price, 1300, "Seasonal price should use the requested currency");
assert.equal(dailyPrice.isSeasonal, true);

const bookingPrice = calculateBookingPrice({
  basePricePerDay: 1000,
  startDate: new Date("2026-07-10T00:00:00.000Z"),
  endDate: new Date("2026-07-11T00:00:00.000Z"),
  seasonalRates: [seasonalRate],
});

assert.equal(bookingPrice.totalPrice, 1200, "Booking total should use the AMD seasonal price");
assert.equal(bookingPrice.breakdown[0]?.pricePerDay, 1200);
assert.equal(bookingPrice.hasSeasonalRateApplied, true);

console.log("Seasonal pricing regression check passed");
