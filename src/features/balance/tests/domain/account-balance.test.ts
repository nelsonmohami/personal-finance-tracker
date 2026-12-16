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
});
