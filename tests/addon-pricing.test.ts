import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  clampAddonBillableDays,
  getAddonBillableDays,
  isOneTimeAddon,
  isRequiredAddon,
  MAX_ADDON_BILLABLE_DAYS,
} from "@/lib/addonPricing";

describe("add-on pricing", () => {
  it("recognizes required and one-time services", () => {
    assert.equal(isRequiredAddon("minimal-insurance"), true);
    assert.equal(isRequiredAddon("child-seat"), false);
    assert.equal(isOneTimeAddon("gyumri-delivery"), true);
    assert.equal(isOneTimeAddon("additional-driver"), false);
  });

  it("limits billable days to the rental period and the seven-day cap", () => {
    assert.equal(clampAddonBillableDays(20, 30), MAX_ADDON_BILLABLE_DAYS);
    assert.equal(clampAddonBillableDays(5, 3), 3);
    assert.equal(clampAddonBillableDays(0, 3), 1);
    assert.equal(clampAddonBillableDays(Number.NaN, 4), 4);
  });

  it("always bills a one-time service once", () => {
    assert.equal(
      getAddonBillableDays({
        slug: "gyumri-delivery",
        requestedDays: 7,
        rentalDays: 14,
      }),
      1,
    );
  });
});
