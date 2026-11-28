import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { ApiRequestError, requestJson } from "../src/lib/apiClient";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("API client", () => {
  it("returns parsed JSON for a successful response", async () => {
    globalThis.fetch = async () =>
      Response.json({ ok: true }, { status: 200 });

    assert.deepEqual(await requestJson("https://example.com"), { ok: true });
  });

  it("serializes JSON request bodies", async () => {
    globalThis.fetch = async (_input, init) => {
      assert.equal(new Headers(init?.headers).get("content-type"), "application/json");
      assert.equal(init?.body, JSON.stringify({ status: "confirmed" }));
      return Response.json({ ok: true });
    };

    await requestJson("https://example.com", {
      method: "PATCH",
      json: { status: "confirmed" },
    });
  });

  it("throws the API message for an unsuccessful response", async () => {
    globalThis.fetch = async () =>
      Response.json({ message: "Dates are unavailable" }, { status: 400 });

    await assert.rejects(
      requestJson("https://example.com"),
      (error: unknown) =>
        error instanceof ApiRequestError &&
        error.status === 400 &&
        error.message === "Dates are unavailable",
    );
  });
});
