import { describe, expect, it } from "vitest";
import { ValidationError } from "@/shared/domain/errors";
import {
  Currency,
  SUPPORTED_CURRENCY_CODES,
} from "@/shared/domain/value-objects/currency";

describe("Currency", () => {
  it("defaults to ZAR (South African Rand, symbol R, 2 minor units)", () => {
    const currency = Currency.default();

    expect(Currency.DEFAULT_CODE).toBe("ZAR");
    expect(currency.code).toBe("ZAR");
    expect(currency.name).toBe("South African Rand");
    expect(currency.symbol).toBe("R");
    expect(currency.minorUnits).toBe(2);
    expect(currency.toString()).toBe("ZAR");
    expect(Object.isFrozen(currency)).toBe(true);
  });

  it("resolves all supported currencies with expected metadata", () => {
    const expected = [
      { code: "ZAR", name: "South African Rand", symbol: "R" },
      { code: "USD", name: "US Dollar", symbol: "$" },
      { code: "EUR", name: "Euro", symbol: "€" },
      { code: "GBP", name: "British Pound", symbol: "£" },
    ] as const;

    for (const item of expected) {
      const currency = Currency.fromCode(item.code);
      expect(currency.code).toBe(item.code);
      expect(currency.name).toBe(item.name);
      expect(currency.symbol).toBe(item.symbol);
      expect(currency.minorUnits).toBe(2);
    }
  });

  it("normalizes case-insensitive and whitespace-padded currency codes", () => {
    expect(Currency.fromCode(" zar ").code).toBe("ZAR");
    expect(Currency.fromCode("usd").code).toBe("USD");
    expect(Currency.fromCode("  Eur\t").code).toBe("EUR");
    expect(Currency.fromCode("Gbp").code).toBe("GBP");
  });

  it("exposes all supported currencies in canonical order", () => {
    const all = Currency.all();

    expect(all.map((c) => c.code)).toEqual(["ZAR", "USD", "EUR", "GBP"]);
    expect(SUPPORTED_CURRENCY_CODES).toEqual(["ZAR", "USD", "EUR", "GBP"]);
    expect(Object.isFrozen(all)).toBe(true);
  });

  it("checks support via type guard and compares equality by code", () => {
    expect(Currency.isSupported("ZAR")).toBe(true);
    expect(Currency.isSupported("USD")).toBe(true);
    expect(Currency.isSupported("zar")).toBe(false);
    expect(Currency.isSupported("JPY")).toBe(false);
    expect(Currency.isSupported("toString")).toBe(false);
    expect(Currency.isSupported("constructor")).toBe(false);

    expect(Currency.default().equals(Currency.fromCode("zar"))).toBe(true);
    expect(Currency.fromCode("ZAR").equals(Currency.fromCode("USD"))).toBe(false);
  });

  it.each(["JPY", "XYZ", "", "   ", "R", "$", "123", "toString", "constructor"])(
    "rejects unsupported or malformed currency code %j with ValidationError",
    (invalidCode) => {
      try {
        Currency.fromCode(invalidCode);
        expect.unreachable("Expected ValidationError");
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationError);
        const validationError = error as ValidationError;
        expect(validationError.code).toBe("VALIDATION_ERROR");
        expect(validationError.fieldErrors?.currency).toBeDefined();
      }
    },
  );
});
