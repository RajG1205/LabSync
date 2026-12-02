import { describe, expect, it } from "vitest";
import { getTrustedClientAddress } from "./request-identity.server";

describe("getTrustedClientAddress", () => {
  it("uses the reverse-proxy supplied x-real-ip header", () => {
    const request = new Request("https://labsync.test", {
      headers: { "x-real-ip": "203.0.113.10", "x-forwarded-for": "198.51.100.20" },
    });
    expect(getTrustedClientAddress(request)).toBe("203.0.113.10");
  });

  it("does not trust x-forwarded-for when x-real-ip is absent", () => {
    const request = new Request("https://labsync.test", {
      headers: { "x-forwarded-for": "198.51.100.20" },
    });
    expect(getTrustedClientAddress(request)).toBe("unknown");
  });

  it("rejects malformed or oversized proxy identity values", () => {
    expect(
      getTrustedClientAddress(
        new Request("https://labsync.test", { headers: { "x-real-ip": "a,b" } }),
      ),
    ).toBe("unknown");
    expect(
      getTrustedClientAddress(
        new Request("https://labsync.test", { headers: { "x-real-ip": "x".repeat(65) } }),
      ),
    ).toBe("unknown");
  });

  it("returns unknown when no request is available", () => {
    expect(getTrustedClientAddress(undefined)).toBe("unknown");
  });
});
