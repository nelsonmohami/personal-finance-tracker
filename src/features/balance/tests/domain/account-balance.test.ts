import { describe, expect, it } from "vitest";
import { DomainError, Money, ValidationError } from "@/shared/domain";
import {
  AccountBalance,
  InsufficientFundsError,
} from "@/features/balance/domain";

function buildBalance(overrides?: {
  id?: string;
  userId?: string;
  currentCents?: number;
  incomeCents?: number;
  expensesCents?: number;
  updatedAt?: Date;
}) {
  return AccountBalance.create({
    id: overrides?.id ?? "bal-1",
    userId: overrides?.userId ?? "user-1",
    current: Money.fromCents(overrides?.currentCents ?? 483600),
    income: Money.fromCents(overrides?.incomeCents ?? 381425),
    expenses: Money.fromCents(overrides?.expensesCents ?? 170050),
    updatedAt: overrides?.updatedAt ?? new Date("2024-08-19T14:23:11.000Z"),
  });
}

describe("AccountBalance", () => {
  it("constructs and reconstitutes valid non-negative balances with defensive updatedAt cloning", () => {
    const initialDate = new Date("2024-08-19T14:23:11.000Z");
    const balance = buildBalance({ updatedAt: initialDate });

    initialDate.setUTCFullYear(2030);
    expect(balance.updatedAt.toISOString()).toBe("2024-08-19T14:23:11.000Z");

    const getterDate = balance.updatedAt;
    getterDate.setUTCFullYear(2031);
    expect(balance.updatedAt.toISOString()).toBe("2024-08-19T14:23:11.000Z");

    const reconstituted = AccountBalance.reconstitute({
      id: "bal-2",
      userId: "user-2",
      current: Money.zero(),
      income: Money.zero(),
      expenses: Money.zero(),
      updatedAt: new Date("2024-08-19T14:23:11.000Z"),
    });
    expect(reconstituted.current.cents).toBe(0);
  });

  it("rejects negative balance components, blank identifiers, and invalid dates", () => {
    expect(() => buildBalance({ currentCents: -1 })).toThrow(ValidationError);
    expect(() => buildBalance({ incomeCents: -1 })).toThrow(ValidationError);
    expect(() => buildBalance({ expensesCents: -1 })).toThrow(ValidationError);
    expect(() => buildBalance({ id: "   " })).toThrow(ValidationError);
    expect(() => buildBalance({ userId: "" })).toThrow(ValidationError);
    expect(() => buildBalance({ updatedAt: new Date("invalid") })).toThrow(
      ValidationError,
    );
  });

  it("debits within available balance and allows debiting down to zero", () => {
    const balance = buildBalance({ currentCents: 10000 });
    const t1 = new Date("2024-08-20T10:00:00.000Z");
    const t2 = new Date("2024-08-20T11:00:00.000Z");

    balance.debit(Money.fromCents(2500), t1);
    expect(balance.current.cents).toBe(7500);
    expect(balance.updatedAt.toISOString()).toBe(t1.toISOString());

    balance.debit(Money.fromCents(7500), t2);
    expect(balance.current.cents).toBe(0);
    expect(balance.updatedAt.toISOString()).toBe(t2.toISOString());
  });

  it("throws InsufficientFundsError when debit exceeds current balance without mutating state", () => {
    const initialDate = new Date("2024-08-19T14:23:11.000Z");
    const balance = buildBalance({ currentCents: 5000, updatedAt: initialDate });

    let caught: unknown;
    try {
      balance.debit(
        Money.fromCents(5001),
        new Date("2024-08-20T12:00:00.000Z"),
      );
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(Error);
    expect(caught).toBeInstanceOf(DomainError);
    expect(caught).toBeInstanceOf(InsufficientFundsError);
    const err = caught as InsufficientFundsError;
    expect(err.code).toBe("INSUFFICIENT_FUNDS");
    expect(err.availableCents).toBe(5000);
    expect(err.requestedCents).toBe(5001);
    expect(err.details).toEqual({
      availableCents: 5000,
      requestedCents: 5001,
    });

    expect(balance.current.cents).toBe(5000);
    expect(balance.updatedAt.toISOString()).toBe(initialDate.toISOString());
  });

  it("rejects zero or negative debit and credit amounts with ValidationError", () => {
    const initialDate = new Date("2024-08-19T14:23:11.000Z");
    const balance = buildBalance({ currentCents: 5000, updatedAt: initialDate });

    expect(() => balance.debit(Money.zero())).toThrow(ValidationError);
    expect(() => balance.debit(Money.fromCents(-100))).toThrow(ValidationError);
    expect(() => balance.credit(Money.zero())).toThrow(ValidationError);
    expect(() => balance.credit(Money.fromCents(-100))).toThrow(ValidationError);
    expect(() =>
      balance.debit(Money.fromCents(100), new Date("invalid")),
    ).toThrow(ValidationError);

    expect(balance.current.cents).toBe(5000);
    expect(balance.updatedAt.toISOString()).toBe(initialDate.toISOString());
  });

  it("credits positive amounts to current balance and advances updatedAt", () => {
    const balance = buildBalance({ currentCents: 5000 });
    const nextDate = new Date("2024-08-21T09:15:00.000Z");

    balance.credit(Money.fromCents(12550), nextDate);

    expect(balance.current.cents).toBe(17550);
    expect(balance.updatedAt.toISOString()).toBe(nextDate.toISOString());
  });

  it("updates current, income, and expenses via update() and rejects negative values", () => {
    const balance = buildBalance({
      currentCents: 5000,
      incomeCents: 10000,
      expensesCents: 5000,
    });
    const nextDate = new Date("2024-08-22T08:00:00.000Z");

    balance.update(
      {
        current: Money.fromCents(25000),
        income: Money.fromCents(30000),
        expenses: Money.fromCents(5000),
      },
      nextDate,
    );

    expect(balance.current.cents).toBe(25000);
    expect(balance.income.cents).toBe(30000);
    expect(balance.expenses.cents).toBe(5000);
    expect(balance.updatedAt.toISOString()).toBe(nextDate.toISOString());

    expect(() =>
      balance.update({ current: Money.fromCents(-1) }, nextDate),
    ).toThrow(ValidationError);
    expect(() =>
      balance.update(
        { current: Money.fromCents(100), income: Money.fromCents(-1) },
        nextDate,
      ),
    ).toThrow(ValidationError);
  });

  it("applies income and expense transactions and rejects overdraft expenses", () => {
    const balance = buildBalance({
      currentCents: 10000,
      incomeCents: 10000,
      expensesCents: 0,
    });
    const t1 = new Date("2024-08-22T09:00:00.000Z");
    const t2 = new Date("2024-08-22T10:00:00.000Z");

    balance.applyTransaction(Money.fromCents(5000), t1);
    expect(balance.current.cents).toBe(15000);
    expect(balance.income.cents).toBe(15000);
    expect(balance.expenses.cents).toBe(0);

    balance.applyTransaction(Money.fromCents(-4000), t2);
    expect(balance.current.cents).toBe(11000);
    expect(balance.income.cents).toBe(15000);
    expect(balance.expenses.cents).toBe(4000);

    expect(() => balance.applyTransaction(Money.fromCents(-11001), t2)).toThrow(
      InsufficientFundsError,
    );
    expect(balance.current.cents).toBe(11000);
    expect(balance.expenses.cents).toBe(4000);
    expect(() => balance.applyTransaction(Money.zero(), t2)).toThrow(
      ValidationError,
    );
  });

  it("reverts deleted transactions and clamps at zero when needed", () => {
    const balance = buildBalance({
      currentCents: 2000,
      incomeCents: 3000,
      expensesCents: 1000,
    });
    const t1 = new Date("2024-08-23T09:00:00.000Z");

    balance.revertTransaction(Money.fromCents(-2500), t1);
    expect(balance.current.cents).toBe(4500);
    expect(balance.expenses.cents).toBe(0);

    balance.revertTransaction(Money.fromCents(6000), t1);
    expect(balance.current.cents).toBe(0);
    expect(balance.income.cents).toBe(0);
  });

  it("replaces transaction amounts atomically and throws InsufficientFundsError without partial mutation", () => {
    const balance = buildBalance({
      currentCents: 5000,
      incomeCents: 8000,
      expensesCents: 3000,
    });
    const t1 = new Date("2024-08-24T12:00:00.000Z");

    // Edit expense from -3000 to -4500 (net -1500)
    balance.replaceTransaction(
      Money.fromCents(-3000),
      Money.fromCents(-4500),
      t1,
    );
    expect(balance.current.cents).toBe(3500);
    expect(balance.expenses.cents).toBe(4500);

    // Edit expense from -4500 to income +2000 (net +6500)
    balance.replaceTransaction(
      Money.fromCents(-4500),
      Money.fromCents(2000),
      t1,
    );
    expect(balance.current.cents).toBe(10000);
    expect(balance.income.cents).toBe(10000);
    expect(balance.expenses.cents).toBe(0);

    // Attempt edit that would take current negative (-10001 from +2000 -> net -12001)
    expect(() =>
      balance.replaceTransaction(
        Money.fromCents(2000),
        Money.fromCents(-8001),
        t1,
      ),
    ).toThrow(InsufficientFundsError);
    expect(balance.current.cents).toBe(10000);
    expect(balance.income.cents).toBe(10000);
    expect(balance.expenses.cents).toBe(0);
  });
});
