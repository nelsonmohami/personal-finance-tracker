import { ValidationError } from "../errors/validation.error";
import { Currency } from "./currency";

export interface MoneyDecimalOptions {
  readonly allowNegative?: boolean;
}

export interface MoneyFormatOptions {
  readonly showSign?: boolean;
}

const MAX_SAFE_WHOLE_UNITS = Math.floor(Number.MAX_SAFE_INTEGER / 100);
const MAX_SAFE_WHOLE_DIGITS = String(MAX_SAFE_WHOLE_UNITS).length;
const MAX_SAFE_FRACTION_REMAINDER = Number.MAX_SAFE_INTEGER % 100;

const NON_NEGATIVE_DECIMAL_PATTERN = /^(\d+)(?:\.(\d{1,2}))?$/;
const SIGNED_DECIMAL_PATTERN = /^([+-])?(\d+)(?:\.(\d{1,2}))?$/;

export class Money {
  static readonly MAX_SAFE_CENTS = Number.MAX_SAFE_INTEGER;
  static readonly MIN_SAFE_CENTS = Number.MIN_SAFE_INTEGER;

  private static readonly ZERO_INSTANCE = new Money(0);

  readonly cents: number;

  private constructor(cents: number) {
    this.cents = Object.is(cents, -0) ? 0 : cents;
    Object.freeze(this);
  }

  static zero(): Money {
    return Money.ZERO_INSTANCE;
  }

  static fromCents(cents: number): Money {
    if (typeof cents !== "number" || !Number.isSafeInteger(cents)) {
      throw new ValidationError(
        `Invalid minor-unit monetary amount: ${String(cents)}. Expected a safe integer.`,
        { amount: "Must be a valid monetary amount." },
        { received: cents },
      );
    }

    return cents === 0 ? Money.ZERO_INSTANCE : new Money(cents);
  }

  static fromDecimal(
    input: string | number,
    options?: MoneyDecimalOptions,
  ): Money {
    const allowNegative = options?.allowNegative ?? false;

    let raw: string;
    if (typeof input === "number") {
      if (!Number.isFinite(input)) {
        throw new ValidationError(
          `Invalid monetary decimal amount: ${String(input)}.`,
          { amount: "Must be a valid decimal amount." },
          { received: input },
        );
      }
      raw = Object.is(input, -0) ? "0" : String(input);
    } else if (typeof input === "string") {
      raw = input.trim();
    } else {
      throw new ValidationError(
        "Monetary decimal input must be a string or finite number.",
        { amount: "Must be a valid decimal amount." },
        { received: input },
      );
    }

    let sign = "";
    let wholePart: string;
    let fractionPart: string | undefined;

    if (allowNegative) {
      const match = SIGNED_DECIMAL_PATTERN.exec(raw);
      if (!match) {
        throw new ValidationError(
          `Invalid monetary decimal input: "${raw}". Expected a decimal with up to 2 decimal places.`,
          { amount: "Enter a valid amount with up to 2 decimal places." },
          { received: input },
        );
      }
      sign = match[1] ?? "";
      wholePart = match[2];
      fractionPart = match[3];
    } else {
      const match = NON_NEGATIVE_DECIMAL_PATTERN.exec(raw);
      if (!match) {
        throw new ValidationError(
          `Invalid non-negative monetary decimal input: "${raw}". Expected a non-negative decimal with up to 2 decimal places.`,
          { amount: "Enter a non-negative amount with up to 2 decimal places." },
          { received: input },
        );
      }
      wholePart = match[1];
      fractionPart = match[2];
    }

    const normalizedWhole = wholePart.replace(/^0+/, "") || "0";
    if (normalizedWhole.length > MAX_SAFE_WHOLE_DIGITS) {
      throw new ValidationError(
        `Monetary amount "${raw}" exceeds supported bounds.`,
        { amount: "Amount exceeds the maximum supported value." },
        { received: input },
      );
    }

    const wholeUnits = Number(normalizedWhole);
    const fractionUnits = Number((fractionPart ?? "").padEnd(2, "0"));

    if (
      wholeUnits > MAX_SAFE_WHOLE_UNITS ||
      (wholeUnits === MAX_SAFE_WHOLE_UNITS &&
        fractionUnits > MAX_SAFE_FRACTION_REMAINDER)
    ) {
      throw new ValidationError(
        `Monetary amount "${raw}" exceeds supported bounds.`,
        { amount: "Amount exceeds the maximum supported value." },
        { received: input },
      );
    }

    const unsignedCents = wholeUnits * 100 + fractionUnits;
    const signedCents = sign === "-" ? -unsignedCents : unsignedCents;

    return Money.fromCents(signedCents);
  }

  add(other: Money): Money {
    if (
      (other.cents > 0 && this.cents > Money.MAX_SAFE_CENTS - other.cents) ||
      (other.cents < 0 && this.cents < Money.MIN_SAFE_CENTS - other.cents)
    ) {
      throw new ValidationError(
        "Monetary addition exceeds safe integer bounds.",
        { amount: "Monetary calculation overflowed supported bounds." },
        { leftCents: this.cents, rightCents: other.cents },
      );
    }

    return Money.fromCents(this.cents + other.cents);
  }

  subtract(other: Money): Money {
    if (
      (other.cents < 0 && this.cents > Money.MAX_SAFE_CENTS + other.cents) ||
      (other.cents > 0 && this.cents < Money.MIN_SAFE_CENTS + other.cents)
    ) {
      throw new ValidationError(
        "Monetary subtraction exceeds safe integer bounds.",
        { amount: "Monetary calculation overflowed supported bounds." },
        { leftCents: this.cents, rightCents: other.cents },
      );
    }

    return Money.fromCents(this.cents - other.cents);
  }

  negate(): Money {
    return Money.fromCents(-this.cents);
  }

  abs(): Money {
    return this.cents < 0 ? this.negate() : this;
  }

  isZero(): boolean {
    return this.cents === 0;
  }

  isPositive(): boolean {
    return this.cents > 0;
  }

  isNegative(): boolean {
    return this.cents < 0;
  }

  equals(other: Money): boolean {
    return this.cents === other.cents;
  }

  greaterThan(other: Money): boolean {
    return this.cents > other.cents;
  }

  greaterThanOrEqual(other: Money): boolean {
    return this.cents >= other.cents;
  }

  lessThan(other: Money): boolean {
    return this.cents < other.cents;
  }

  lessThanOrEqual(other: Money): boolean {
    return this.cents <= other.cents;
  }

  percentageOf(target: Money): number {
    if (this.cents <= 0 || target.cents <= 0) {
      return 0;
    }

    if (this.cents <= MAX_SAFE_WHOLE_UNITS) {
      return (this.cents * 100) / target.cents;
    }

    return (this.cents / target.cents) * 100;
  }

  format(
    currency: Currency = Currency.default(),
    options?: MoneyFormatOptions,
  ): string {
    const showSign = options?.showSign ?? false;
    const absCents = Math.abs(this.cents);
    const whole = Math.trunc(absCents / 100);
    const fraction = String(absCents % 100).padStart(2, "0");
    const formattedWhole = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

    const signPrefix =
      this.cents < 0 ? "-" : this.cents > 0 && showSign ? "+" : "";

    return `${signPrefix}${currency.symbol}${formattedWhole}.${fraction}`;
  }
}
