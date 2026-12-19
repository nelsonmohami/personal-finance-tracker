import { describe, expect, it } from "vitest";
import { Money, ThemeColor, TransactionCategory } from "@/shared/domain";
import { FixedClock } from "@/shared/tests/fakes";
import {
  InMemoryTransactionRepository,
  buildTransaction,
} from "@/features/transactions/tests/fakes";
import { Budget } from "@/features/budgets/domain";
import { GetBudgetsSummaryUseCase } from "@/features/budgets/application";
import { InMemoryBudgetRepository } from "../fakes";

const CLOCK_NOW = new Date("2025-01-15T12:00:00.000Z");

describe("GetBudgetsSummaryUseCase", () => {
  it("computes monthly spending relative to latest transaction date and formats in user currency", async () => {
    const budgetRepo = new InMemoryBudgetRepository();
    const txRepo = new InMemoryTransactionRepository();
    const clock = new FixedClock(CLOCK_NOW);

    budgetRepo.seed(
      Budget.create({
        id: "b-dining",
        userId: "user-1",
        category: TransactionCategory.create("Dining Out"),
        maximum: Money.fromCents(7500),
        theme: ThemeColor.fromHex("#F2CDAC"),
        now: new Date("2024-08-01T00:00:00.000Z"),
      }),
      Budget.create({
        id: "b-bills",
        userId: "user-1",
        category: TransactionCategory.create("Bills"),
        maximum: Money.fromCents(50000),
        theme: ThemeColor.fromHex("#82C9D7"),
        now: new Date("2024-08-02T00:00:00.000Z"),
      }),
    );

    txRepo.seed(
      buildTransaction({
        id: "tx-1",
        userId: "user-1",
        name: "Savory Bites Bistro",
        category: "Dining Out",
        date: new Date("2024-08-19T14:23:11.000Z"),
        amountCents: -5550,
      }),
      buildTransaction({
        id: "tx-2",
        userId: "user-1",
        name: "Flavor Fiesta",
        category: "Dining Out",
        date: new Date("2024-08-10T10:00:00.000Z"),
        amountCents: -1850,
      }),
      buildTransaction({
        id: "tx-3",
        userId: "user-1",
        name: "Old July Dinner",
        category: "Dining Out",
        date: new Date("2024-07-22T10:00:00.000Z"),
        amountCents: -9000,
      }),
      buildTransaction({
        id: "tx-4",
        userId: "user-1",
        name: "Spark Electric",
        category: "Bills",
        date: new Date("2024-08-05T08:00:00.000Z"),
        amountCents: -10000,
      }),
    );

    const useCase = new GetBudgetsSummaryUseCase(budgetRepo, txRepo, clock);
    const result = await useCase.execute({
      userId: "user-1",
      currencyCode: "EUR",
    });

    // Reference date resolved to latest transaction (Aug 2024), NOT clock (Jan 2025)
    expect(result.referenceDateIso).toBe("2024-08-19T14:23:11.000Z");
    expect(result.currencyCode).toBe("EUR");
    expect(result.currencySymbol).toBe("€");

    expect(result.totalSpentCents).toBe(17400);
    expect(result.formattedTotalSpent).toBe("€174.00");
    expect(result.totalLimitCents).toBe(57500);
    expect(result.formattedTotalLimit).toBe("€575.00");

    const dining = result.budgets[0];
    expect(dining?.category).toBe("Dining Out");
    expect(dining?.spentCents).toBe(7400);
    expect(dining?.formattedSpent).toBe("€74.00");
    expect(dining?.remainingCents).toBe(100);
    expect(dining?.formattedRemaining).toBe("€1.00");
    expect(dining?.latestTransactions.map((t) => t.name)).toEqual([
      "Savory Bites Bistro",
      "Flavor Fiesta",
      "Old July Dinner",
    ]);
    expect(dining?.latestTransactions[0]?.formattedAmount).toBe("-€55.50");
    expect(dining?.latestTransactions[0]?.formattedDate).toBe("19 Aug 2024");
  });

  it("falls back to Clock.now() and returns zeroed summary when user has no budgets", async () => {
    const budgetRepo = new InMemoryBudgetRepository();
    const txRepo = new InMemoryTransactionRepository();
    const clock = new FixedClock(CLOCK_NOW);

    const useCase = new GetBudgetsSummaryUseCase(budgetRepo, txRepo, clock);
    const result = await useCase.execute({
      userId: "user-empty",
      currencyCode: "ZAR",
    });

    expect(result.budgets).toEqual([]);
    expect(result.totalSpentCents).toBe(0);
    expect(result.formattedTotalSpent).toBe("R0.00");
    expect(result.totalLimitCents).toBe(0);
    expect(result.formattedTotalLimit).toBe("R0.00");
    expect(result.referenceDateIso).toBe(CLOCK_NOW.toISOString());
  });
});
