import { describe, expect, it } from "vitest";
import {
  Money,
  TransactionCategory,
  ValidationError,
} from "@/shared/domain";
import { Transaction } from "@/features/transactions/domain";

describe("Transaction", () => {
  const validProps = {
    id: "tx-1",
    userId: "user-1",
    avatar: "/assets/images/avatars/emma-richardson.jpg",
    name: "Emma Richardson",
    category: TransactionCategory.create("General"),
    date: new Date("2024-08-19T14:23:11.000Z"),
    amount: Money.fromCents(7550),
    recurring: false,
    createdAt: new Date("2024-08-19T14:23:11.000Z"),
  };

  it("creates an immutable Transaction entity with defensive date copies", () => {
    const tx = Transaction.create(validProps);

    expect(tx.id).toBe("tx-1");
    expect(tx.userId).toBe("user-1");
    expect(tx.name).toBe("Emma Richardson");
    expect(tx.category.value).toBe("General");
    expect(tx.amount.cents).toBe(7550);
    expect(tx.isCredit()).toBe(true);
    expect(tx.isDebit()).toBe(false);
    expect(tx.recurring).toBe(false);

    const readDate = tx.date;
    readDate.setUTCFullYear(2000);
    expect(tx.date.toISOString()).toBe("2024-08-19T14:23:11.000Z");
  });

  it("distinguishes debit transactions from credit transactions", () => {
    const debit = Transaction.reconstitute({
      ...validProps,
      id: "tx-2",
      amount: Money.fromCents(-5550),
      recurring: true,
    });

    expect(debit.isDebit()).toBe(true);
    expect(debit.isCredit()).toBe(false);
    expect(debit.recurring).toBe(true);
  });

  it("rejects empty id, userId, name, or invalid dates with ValidationError", () => {
    expect(() => Transaction.create({ ...validProps, id: "   " })).toThrow(
      ValidationError,
    );
    expect(() => Transaction.create({ ...validProps, userId: "" })).toThrow(
      ValidationError,
    );
    expect(() => Transaction.create({ ...validProps, name: "  " })).toThrow(
      ValidationError,
    );
    expect(() =>
      Transaction.create({ ...validProps, date: new Date("invalid") }),
    ).toThrow(ValidationError);
    expect(() =>
      Transaction.create({ ...validProps, createdAt: new Date("invalid") }),
    ).toThrow(ValidationError);
  });
});
