import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  hasInvalidDurationRate,
  hasInvalidSeasonalRate,
  normalizeDurationRates,
  normalizeSeasonalRates,
  parseDurationRates,
  parseSeasonalRates,
} from "@/lib/carRates";

describe("car rate validation", () => {
  it("parses and normalizes a valid seasonal rate", () => {
    const parsed = parseSeasonalRates(
      JSON.stringify([
        {
          id: "summer",
          name: "  Summer  ",
          startMonth: 6,
          startDay: 1,
          endMonth: 8,
          endDay: 31,
          priceAMD: 30_000,
          priceUSD: 75,
          priceRUB: 6_000,
        },
      ]),
    );
    const normalized = normalizeSeasonalRates(parsed);

    assert.equal(normalized.length, 1);
    assert.equal(normalized[0]?.name, "Summer");
    assert.equal(normalized[0]?.startDate.toISOString(), "2000-06-01T00:00:00.000Z");
    assert.equal(normalized[0]?.endDate.toISOString(), "2000-08-31T23:59:59.999Z");
    assert.equal(hasInvalidSeasonalRate(normalized), false);
  });

  it("rejects impossible calendar boundaries and non-positive prices", () => {
    const invalid = normalizeSeasonalRates([
      {
        id: "invalid",
        name: "Invalid",
        startMonth: 2,
        startDay: 30,
        endMonth: 3,
        endDay: 10,
        priceAMD: 0,
        priceUSD: 10,
        priceRUB: 10,
      },
    ]);

    assert.equal(hasInvalidSeasonalRate(invalid), true);
  });

  it("turns duration discounts into per-currency daily prices", () => {
    const parsed = parseDurationRates(
      JSON.stringify([{ id: "five-days", minDays: 5, discountPercent: 20 }]),
    );
    const normalized = normalizeDurationRates(parsed, {
      priceAMD: 20_000,
      priceUSD: 50,
      priceRUB: 4_000,
    });

    assert.deepEqual(normalized, [
      {
        minDays: 5,
        priceAMD: 16_000,
        priceUSD: 40,
        priceRUB: 3_200,
      },
    ]);
    assert.equal(hasInvalidDurationRate(normalized), false);
  });

  it("rejects duplicate duration thresholds", () => {
    const duplicateRates = [
      { minDays: 3, priceAMD: 18_000, priceUSD: 45, priceRUB: 3_600 },
      { minDays: 3, priceAMD: 17_000, priceUSD: 42, priceRUB: 3_400 },
    ];

    assert.equal(hasInvalidDurationRate(duplicateRates), true);
  });

  it("ignores malformed JSON entries", () => {
    assert.deepEqual(parseSeasonalRates("not-json"), []);
    assert.deepEqual(parseDurationRates(JSON.stringify([{ minDays: "five" }])), []);
  });
});
