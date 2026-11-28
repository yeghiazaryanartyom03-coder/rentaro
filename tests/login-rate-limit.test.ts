import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  clearFailedLogins,
  getLoginRateLimit,
  recordFailedLogin,
  resetLoginRateLimits,
} from "../src/lib/loginRateLimit";

describe("admin login rate limiting", () => {
  beforeEach(() => resetLoginRateLimits());

  it("blocks an identifier after five failed attempts", () => {
    const now = 1_000;

    for (let attempt = 0; attempt < 4; attempt += 1) {
      assert.equal(recordFailedLogin("client", now).blocked, false);
    }

    const blocked = recordFailedLogin("client", now);
    assert.equal(blocked.blocked, true);
    assert.equal(blocked.retryAfterSeconds, 15 * 60);
  });

  it("resets the window after fifteen minutes", () => {
    const now = 1_000;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      recordFailedLogin("client", now);
    }

    assert.equal(getLoginRateLimit("client", now).blocked, true);
    assert.equal(getLoginRateLimit("client", now + 15 * 60 * 1000).blocked, false);
  });

  it("clears failed attempts after a successful login", () => {
    recordFailedLogin("client", 1_000);
    clearFailedLogins("client");

    assert.equal(getLoginRateLimit("client", 1_000).blocked, false);
  });
});
