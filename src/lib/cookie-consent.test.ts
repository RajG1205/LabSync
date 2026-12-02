import { describe, expect, it } from "vitest";
import { CONSENT_VERSION, parseStoredConsent } from "./cookie-consent";

describe("parseStoredConsent", () => {
  it("parses valid versioned consent preferences", () => {
    const raw = JSON.stringify({
      version: CONSENT_VERSION,
      necessary: true,
      functional: true,
      analytics: false,
      marketing: false,
      updatedAt: "2026-11-30T12:00:00.000Z",
    });
    const parsed = parseStoredConsent(raw);
    expect(parsed).toEqual({
      version: CONSENT_VERSION,
      necessary: true,
      functional: true,
      analytics: false,
      marketing: false,
      updatedAt: "2026-11-30T12:00:00.000Z",
    });
  });

  it("forces necessary to true even if tampered", () => {
    const raw = JSON.stringify({
      version: CONSENT_VERSION,
      necessary: false,
      functional: false,
      analytics: false,
      marketing: false,
      updatedAt: "2026-11-30T12:00:00.000Z",
    });
    expect(parseStoredConsent(raw)?.necessary).toBe(true);
  });

  it("rejects mismatched consent versions or invalid JSON", () => {
    expect(parseStoredConsent("not-json")).toBeNull();
    expect(
      parseStoredConsent(
        JSON.stringify({
          version: 999,
          necessary: true,
          functional: true,
          analytics: true,
          marketing: true,
          updatedAt: "2026-11-30T12:00:00.000Z",
        }),
      ),
    ).toBeNull();
  });
});
