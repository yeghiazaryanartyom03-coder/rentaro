import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hasInvalidCarNumbers } from "@/lib/carValidation";

const validCarNumbers = {
  year: new Date().getFullYear(),
  priceAMD: 20_000,
  priceUSD: 50,
  priceRUB: 4_000,
  quantity: 1,
  seats: 5,
  horsePower: 150,
};

describe("car numeric validation", () => {
  it("accepts valid values and an optional horsepower", () => {
    assert.equal(hasInvalidCarNumbers(validCarNumbers), false);
    assert.equal(
      hasInvalidCarNumbers({ ...validCarNumbers, horsePower: null }),
      false,
    );
  });

  it("allows zero available cars", () => {
    assert.equal(
      hasInvalidCarNumbers({ ...validCarNumbers, quantity: 0 }),
      false,
    );
  });

  it("rejects invalid years, prices, quantities, seats and horsepower", () => {
    const invalidOverrides = [
      { year: 1949 },
      { year: new Date().getFullYear() + 2 },
      { priceAMD: 0 },
      { priceUSD: Number.NaN },
      { priceRUB: -1 },
      { quantity: -1 },
      { quantity: 1.5 },
      { seats: 0 },
      { horsePower: 0 },
    ];

    for (const override of invalidOverrides) {
      assert.equal(
        hasInvalidCarNumbers({ ...validCarNumbers, ...override }),
        true,
      );
    }
  });
});
