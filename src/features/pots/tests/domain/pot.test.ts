import { describe, expect, it } from "vitest";
import { Money, ThemeColor, ValidationError } from "@/shared/domain";
import { InsufficientPotFundsError, Pot } from "@/features/pots/domain";

describe("Pot aggregate", () => {
  const now = new Date("2024-08-19T14:23:11.000Z");
  const green = ThemeColor.fromHex("#277c78");
  const cyan = ThemeColor.fromHex("#82c9d7");

  it("creates a new pot starting at 0 total and enforces trimmed name bounds (1..30)", () => {
    const pot = Pot.create({
      id: "pot-1",
      userId: "user-1",
      name: "  Emergency Fund  ",
      target: Money.fromCents(200000),
      theme: green,
      now,
    });

    expect(pot.name).toBe("Emergency Fund");
    expect(pot.total.cents).toBe(0);
    expect(pot.target.cents).toBe(200000);
    expect(pot.savedPercentage()).toBe(0);

    const exact30 = Pot.create({
      id: "pot-30",
      userId: "user-1",
      name: "a".repeat(30),
      target: Money.fromCents(10000),
      theme: green,
      now,
    });
    expect(exact30.name).toHaveLength(30);

    expect(() =>
      Pot.create({
        id: "pot-empty",
        userId: "user-1",
        name: "   ",
        target: Money.fromCents(10000),
        theme: green,
        now,
      }),
    ).toThrow(ValidationError);

    expect(() =>
      Pot.create({
        id: "pot-31",
        userId: "user-1",
        name: "a".repeat(31),
        target: Money.fromCents(10000),
        theme: green,
        now,
      }),
    ).toThrow(ValidationError);
  });

  it("rejects non-positive target and negative total", () => {
    expect(() =>
      Pot.create({
        id: "pot-0",
        userId: "user-1",
        name: "Zero Target",
        target: Money.zero(),
        theme: green,
        now,
      }),
    ).toThrow(ValidationError);

    expect(() =>
      Pot.reconstitute({
        id: "pot-neg",
        userId: "user-1",
        name: "Negative Total",
        target: Money.fromCents(10000),
        total: Money.fromCents(-1),
        theme: green,
        createdAt: now,
        updatedAt: now,
      }),
    ).toThrow(ValidationError);
  });

  it("deposits, withdraws, and throws InsufficientPotFundsError without mutating state", () => {
    const pot = Pot.reconstitute({
      id: "pot-1",
      userId: "user-1",
      name: "Savings",
      target: Money.fromCents(100000),
      total: Money.fromCents(25000),
      theme: green,
      createdAt: now,
      updatedAt: now,
    });

    const later = new Date("2024-08-20T10:00:00.000Z");
    pot.deposit(Money.fromCents(15000), later);
    expect(pot.total.cents).toBe(40000);
    expect(pot.updatedAt.toISOString()).toBe(later.toISOString());

    pot.withdraw(Money.fromCents(10000), later);
    expect(pot.total.cents).toBe(30000);

    expect(() => pot.withdraw(Money.fromCents(30001), later)).toThrow(
      InsufficientPotFundsError,
    );
    expect(pot.total.cents).toBe(30000);

    expect(() => pot.deposit(Money.zero(), later)).toThrow(ValidationError);
    expect(() => pot.withdraw(Money.zero(), later)).toThrow(ValidationError);

    pot.updateDetails({
      name: "Holiday",
      target: Money.fromCents(150000),
      theme: cyan,
      now: later,
    });
    expect(pot.name).toBe("Holiday");
    expect(pot.target.cents).toBe(150000);
    expect(pot.theme.hex).toBe(cyan.hex);
  });

  it("computes two-tone previewProgress accurately with 0..100% clamping", () => {
    const pot = Pot.reconstitute({
      id: "pot-1",
      userId: "user-1",
      name: "Laptop",
      target: Money.fromCents(100000),
      total: Money.fromCents(40000),
      theme: green,
      createdAt: now,
      updatedAt: now,
    });

    const addPreview = pot.previewProgress("deposit", Money.fromCents(25000));
    expect(addPreview.projectedTotal.cents).toBe(65000);
    expect(addPreview.basePercentage).toBeCloseTo(40);
    expect(addPreview.deltaPercentage).toBeCloseTo(25);
    expect(addPreview.projectedPercentage).toBeCloseTo(65);

    const overflowAdd = pot.previewProgress("deposit", Money.fromCents(90000));
    expect(overflowAdd.projectedTotal.cents).toBe(130000);
    expect(overflowAdd.projectedPercentage).toBe(100);
    expect(overflowAdd.basePercentage).toBeCloseTo(40);
    expect(overflowAdd.deltaPercentage).toBeCloseTo(60);

    const withdrawPreview = pot.previewProgress(
      "withdraw",
      Money.fromCents(15000),
    );
    expect(withdrawPreview.projectedTotal.cents).toBe(25000);
    expect(withdrawPreview.basePercentage).toBeCloseTo(25);
    expect(withdrawPreview.deltaPercentage).toBeCloseTo(15);
    expect(withdrawPreview.projectedPercentage).toBeCloseTo(25);
  });
});
