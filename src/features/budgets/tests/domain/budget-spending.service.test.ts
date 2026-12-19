import { describe, expect, it } from "vitest";
import { Money, ThemeColor, TransactionCategory } from "@/shared/domain";
import {
  Budget,
  BudgetSpendingService,
  type BudgetTransactionInput,
} from "@/features/budgets/domain";

const REF_DATE = new Date("2024-08-19T14:23:11.000Z");

function makeBudget(category: string, maximumCents: number): Budget {
  return Budget.create({
    id: "budget-1",
    userId: "user-1",
    category: TransactionCategory.create(category),
    maximum: Money.fromCents(maximumCents),
    theme: ThemeColor.fromHex("#277C78"),
    now: REF_DATE,
  });
}

function makeTx(
  overrides: Partial<{
    id: string;
    name: string;
    category: string;
    date: string;
    amountCents: number;
  }> = {},
): BudgetTransactionInput {
  const date = new Date(overrides.date ?? "2024-08-10T12:00:00.000Z");
  return {
    id: overrides.id ?? "tx-1",
    avatar: "/assets/images/avatars/emma-richardson.jpg",
    name: overrides.name ?? "Sample Vendor",
    category: TransactionCategory.create(overrides.category ?? "Dining Out"),
    date,
    amount: Money.fromCents(overrides.amountCents ?? -1500),
    createdAt: date,
  };
}

describe("BudgetSpendingService", () => {
  it("sums only negative transactions in the budget category during the reference UTC month", () => {
    const budget = makeBudget("Dining Out", 7500);
    const txs: BudgetTransactionInput[] = [
      // Included: Dining Out, negative, Aug 2024
      makeTx({ id: "tx-1", amountCents: -4000, date: "2024-08-18T10:00:00.000Z" }),
      makeTx({ id: "tx-2", amountCents: -3400, date: "2024-08-02T10:00:00.000Z" }),
      // Excluded from spent: positive credit in same month & category
      makeTx({ id: "tx-3", amountCents: 2000, date: "2024-08-15T10:00:00.000Z" }),
      // Excluded from spent: prior month (July 2024)
      makeTx({ id: "tx-4", amountCents: -5000, date: "2024-07-31T23:59:59.000Z" }),
      // Excluded completely: different category
      makeTx({
        id: "tx-5",
        category: "Groceries",
        amountCents: -9900,
        date: "2024-08-19T10:00:00.000Z",
      }),
    ];

    const summary = BudgetSpendingService.summarize(budget, txs, REF_DATE);

    expect(summary.spent.cents).toBe(7400);
    expect(summary.remaining.cents).toBe(100);
    expect(summary.fillPercentage).toBeCloseTo(98.67, 2);
  });

  it("clamps remaining to zero and fillPercentage to 100 when overspending", () => {
    const budget = makeBudget("Bills", 5000);
    const txs: BudgetTransactionInput[] = [
      makeTx({
        id: "tx-1",
        category: "Bills",
        amountCents: -4500,
        date: "2024-08-05T08:00:00.000Z",
      }),
      makeTx({
        id: "tx-2",
        category: "Bills",
        amountCents: -2500,
        date: "2024-08-12T08:00:00.000Z",
      }),
    ];

    const summary = BudgetSpendingService.summarize(budget, txs, REF_DATE);

    expect(summary.spent.cents).toBe(7000);
    expect(summary.remaining.cents).toBe(0);
    expect(summary.fillPercentage).toBe(100);
  });

  it("returns the latest 3 category transactions across all months ordered date DESC, id ASC", () => {
    const budget = makeBudget("Entertainment", 5000);
    const txs: BudgetTransactionInput[] = [
      makeTx({
        id: "tx-old",
        category: "Entertainment",
        date: "2024-06-01T10:00:00.000Z",
      }),
      makeTx({
        id: "tx-july",
        category: "Entertainment",
        date: "2024-07-15T10:00:00.000Z",
      }),
      makeTx({
        id: "tx-tie-b",
        category: "Entertainment",
        date: "2024-08-10T10:00:00.000Z",
      }),
      makeTx({
        id: "tx-tie-a",
        category: "Entertainment",
        date: "2024-08-10T10:00:00.000Z",
      }),
      makeTx({
        id: "tx-other-cat",
        category: "Bills",
        date: "2024-08-19T10:00:00.000Z",
      }),
    ];

    const summary = BudgetSpendingService.summarize(budget, txs, REF_DATE);

    expect(summary.latestTransactions.map((t) => t.id)).toEqual([
      "tx-tie-a",
      "tx-tie-b",
      "tx-july",
    ]);
  });

  it("handles zero transactions gracefully", () => {
    const budget = makeBudget("Education", 10000);
    const summary = BudgetSpendingService.summarize(budget, [], REF_DATE);

    expect(summary.spent.cents).toBe(0);
    expect(summary.remaining.cents).toBe(10000);
    expect(summary.fillPercentage).toBe(0);
    expect(summary.latestTransactions).toHaveLength(0);
  });
});
