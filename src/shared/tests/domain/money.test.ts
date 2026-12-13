import { describe, expect, it } from "vitest";
import { ValidationError } from "@/shared/domain/errors";
import { Currency } from "@/shared/domain/value-objects/currency";
import { Money } from "@/shared/domain/value-objects/money";

describe("Money", () => {
  describe("fromCents & zero", () => {
    it("creates immutable integer-cent values and normalizes -0 to 0", () => {
      const a = Money.fromCents(12550);
      const b = Money.fromCents(-5550);
      const zero = Money.zero();
      const negZero = Money.fromCents(-0);

      expect(a.cents).toBe(12550);
      expect(b.cents).toBe(-5550);
      expect(zero.cents).toBe(0);
      expect(Object.is(negZero.cents, 0)).toBe(true);
      expect(negZero.equals(zero)).toBe(true);
      expect(Object.isFrozen(a)).toBe(true);
    });

    it.each([
      12.5,
      -0.01,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
      Number.MIN_SAFE_INTEGER - 1,
    ])("rejects invalid minor-unit amount %s with ValidationError", (invalid) => {
      expect(() => Money.fromCents(invalid)).toThrow(ValidationError);
    });
  });

  describe("fromDecimal", () => {
    it("parses valid non-negative decimal inputs without floating-point drift", () => {
      expect(Money.fromDecimal("0").cents).toBe(0);
      expect(Money.fromDecimal("0.00").cents).toBe(0);
      expect(Money.fromDecimal("19.99").cents).toBe(1999);
      expect(Money.fromDecimal("125.5").cents).toBe(12550);
      expect(Money.fromDecimal("4836.00").cents).toBe(483600);
      expect(Money.fromDecimal(" 75.50 ").cents).toBe(7550);
      expect(Money.fromDecimal("00042.05").cents).toBe(4205);
      expect(Money.fromDecimal(19.99).cents).toBe(1999);
      expect(Money.fromDecimal(0).cents).toBe(0);
      expect(Money.fromDecimal(-0).cents).toBe(0);
    });

    it("parses signed decimal inputs when allowNegative is enabled", () => {
      expect(Money.fromDecimal("-55.50", { allowNegative: true }).cents).toBe(-5550);
      expect(Money.fromDecimal("+75.50", { allowNegative: true }).cents).toBe(7550);
      expect(Money.fromDecimal("-0.00", { allowNegative: true }).cents).toBe(0);
      expect(Money.fromDecimal(-19.99, { allowNegative: true }).cents).toBe(-1999);
    });

    it("accepts exact safe-integer boundary decimal and rejects one cent beyond", () => {
      expect(Money.fromDecimal("90071992547409.91").cents).toBe(
        Number.MAX_SAFE_INTEGER,
      );
      expect(
        Money.fromDecimal("-90071992547409.91", { allowNegative: true }).cents,
      ).toBe(Number.MIN_SAFE_INTEGER);

      expect(() => Money.fromDecimal("90071992547409.92")).toThrow(
        ValidationError,
      );
      expect(() => Money.fromDecimal("99999999999999999999.00")).toThrow(
        ValidationError,
      );
    });

    it.each([
      "-10.00",
      "-0.01",
      "+10.00",
      "12.345",
      "abc",
      "",
      "   ",
      "NaN",
      "Infinity",
      "1e5",
      ".50",
      "12.",
      "1,000.00",
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      -5,
    ])("rejects invalid non-negative decimal input %j with ValidationError", (invalid) => {
      expect(() => Money.fromDecimal(invalid)).toThrow(ValidationError);
    });
  });

  describe("arithmetic, predicates, comparisons & percentageOf", () => {
    it("performs immutable exact integer addition, subtraction, negate, and abs", () => {
      const a = Money.fromCents(12550);
      const b = Money.fromCents(-5550);

      expect(a.add(b).cents).toBe(7000);
      expect(a.subtract(b).cents).toBe(18100);
      expect(a.negate().cents).toBe(-12550);
      expect(b.abs().cents).toBe(5550);
      expect(Money.zero().negate().cents).toBe(0);

      // Originals remain unchanged
      expect(a.cents).toBe(12550);
      expect(b.cents).toBe(-5550);
    });

    it("rejects arithmetic overflow beyond safe integer bounds", () => {
      const max = Money.fromCents(Money.MAX_SAFE_CENTS);
      const min = Money.fromCents(Money.MIN_SAFE_CENTS);
      const oneCent = Money.fromCents(1);
      const minusOneCent = Money.fromCents(-1);

      expect(() => max.add(oneCent)).toThrow(ValidationError);
      expect(() => min.add(minusOneCent)).toThrow(ValidationError);
      expect(() => max.subtract(minusOneCent)).toThrow(ValidationError);
      expect(() => min.subtract(oneCent)).toThrow(ValidationError);
    });

    it("evaluates sign predicates and comparisons accurately", () => {
      const neg = Money.fromCents(-100);
      const zero = Money.zero();
      const pos = Money.fromCents(100);

      expect(neg.isNegative()).toBe(true);
      expect(neg.isZero()).toBe(false);
      expect(neg.isPositive()).toBe(false);

      expect(zero.isZero()).toBe(true);
      expect(zero.isNegative()).toBe(false);
      expect(zero.isPositive()).toBe(false);

      expect(pos.isPositive()).toBe(true);
      expect(pos.greaterThan(zero)).toBe(true);
      expect(pos.greaterThanOrEqual(Money.fromCents(100))).toBe(true);
      expect(neg.lessThan(zero)).toBe(true);
      expect(neg.lessThanOrEqual(Money.fromCents(-100))).toBe(true);
    });

    it("calculates percentageOf accurately without mutating inputs", () => {
      const saved = Money.fromCents(15900);
      const target = Money.fromCents(200000);

      expect(saved.percentageOf(target)).toBe(7.95);
      expect(saved.cents).toBe(15900);
      expect(target.cents).toBe(200000);

      expect(saved.percentageOf(Money.zero())).toBe(0);
      expect(saved.percentageOf(Money.fromCents(-1000))).toBe(0);
      expect(Money.fromCents(-500).percentageOf(target)).toBe(0);
      expect(Money.zero().percentageOf(target)).toBe(0);
    });
  });

  describe("format", () => {
    it("formats standard monetary values using default ZAR currency", () => {
      expect(Money.fromCents(483600).format()).toBe("R4,836.00");
      expect(Money.zero().format()).toBe("R0.00");
      expect(Money.fromCents(-5550).format()).toBe("-R55.50");
      expect(Money.fromCents(5).format()).toBe("R0.05");
      expect(Money.fromCents(123456789).format()).toBe("R1,234,567.89");
    });

    it("formats signed transaction amounts with showSign enabled", () => {
      const zar = Currency.default();

      expect(Money.fromCents(7550).format(zar, { showSign: true })).toBe(
        "+R75.50",
      );
      expect(Money.fromCents(-5550).format(zar, { showSign: true })).toBe(
        "-R55.50",
      );
      expect(Money.zero().format(zar, { showSign: true })).toBe("R0.00");
    });

    it("formats across USD, EUR, and GBP without FX conversion", () => {
      const amount = Money.fromCents(12550);

      expect(amount.format(Currency.fromCode("USD"))).toBe("$125.50");
      expect(amount.format(Currency.fromCode("EUR"))).toBe("€125.50");
      expect(amount.format(Currency.fromCode("GBP"))).toBe("£125.50");
      expect(
        amount.format(Currency.fromCode("USD"), { showSign: true }),
      ).toBe("+$125.50");
      expect(amount.cents).toBe(12550);
    });
  });
});
