import { describe, expect, it } from "vitest";
import { ReferenceDatePolicy, ValidationError } from "@/shared/domain";

describe("ReferenceDatePolicy", () => {
  it("resolves to the latest transaction timestamp when present and returns a defensive copy", () => {
    const latest = new Date("2024-08-19T14:23:11.000Z");
    const now = new Date("2026-12-13T10:00:00.000Z");

    const resolved = ReferenceDatePolicy.resolve(latest, now);

    expect(resolved.toISOString()).toBe("2024-08-19T14:23:11.000Z");
    expect(resolved).not.toBe(latest);

    resolved.setUTCFullYear(1999);
    expect(latest.toISOString()).toBe("2024-08-19T14:23:11.000Z");
  });

  it("falls back to now as a defensive copy when latestTransactionDate is null or undefined", () => {
    const now = new Date("2026-12-13T10:00:00.000Z");

    const fromNull = ReferenceDatePolicy.resolve(null, now);
    const fromUndefined = ReferenceDatePolicy.resolve(undefined, now);

    expect(fromNull.toISOString()).toBe("2026-12-13T10:00:00.000Z");
    expect(fromUndefined.toISOString()).toBe("2026-12-13T10:00:00.000Z");
    expect(fromNull).not.toBe(now);
    expect(fromUndefined).not.toBe(now);

    fromNull.setUTCFullYear(2000);
    expect(now.toISOString()).toBe("2026-12-13T10:00:00.000Z");
  });

  it("rejects an invalid latestTransactionDate with ValidationError", () => {
    const invalidLatest = new Date("not-a-date");
    const now = new Date("2026-12-13T10:00:00.000Z");

    expect(() => ReferenceDatePolicy.resolve(invalidLatest, now)).toThrow(
      ValidationError,
    );
  });

  it("rejects an invalid fallback now timestamp with ValidationError", () => {
    const validLatest = new Date("2024-08-19T14:23:11.000Z");
    const invalidNow = new Date(Number.NaN);

    expect(() => ReferenceDatePolicy.resolve(null, invalidNow)).toThrow(
      ValidationError,
    );
    expect(() => ReferenceDatePolicy.resolve(validLatest, invalidNow)).toThrow(
      ValidationError,
    );
  });
});
