import { describe, expect, it } from "vitest";
import { FixedClock } from "@/shared/tests/fakes";
import {
  Money,
  ThemeColor,
  TransactionCategory,
} from "@/shared/domain";
import { Budget } from "@/features/budgets/domain";
import { GetBudgetsSummaryUseCase } from "@/features/budgets/application";
import {
  InMemoryTransactionRepository,
  buildTransaction,
} from "@/features/transactions/tests/fakes";
import { InMemoryBudgetRepository } from "../fakes";

describe("GetBudgetsSummaryUseCase financial month scoping", () => {
  it("evaluates current and previous financial months using custom startDay", async () => {
    const budgetRepo = new InMemoryBudgetRepository();
    const txRepo = new InMemoryTransactionRepository();
    const clock = new FixedClock(new Date("2027-01-10T10:00:00.000Z"));
    const useCase = new GetBudgetsSummaryUseCase(budgetRepo, txRepo, clock);

    await budgetRepo.save(
      Budget.reconstitute({
        id: "b-1",
        userId: "user-1",
        category: TransactionCategory.create("Groceries"),
        maximum: Money.fromCents(50000),
        theme: ThemeColor.fromHex("#277c78"),
        createdAt: new Date("2026-11-01T00:00:00.000Z"),
        updatedAt: new Date("2026-11-01T00:00:00.000Z"),
      }),
    );

    txRepo.seed(
      buildTransaction({
        id: "tx-jan-cycle",
        userId: "user-1",
        category: "Groceries",
        date: new Date("2026-12-27T12:00:00.000Z"),
        amountCents: -15000,
      }),
      buildTransaction({
        id: "tx-dec-cycle",
        userId: "user-1",
        category: "Groceries",
        date: new Date("2026-12-10T12:00:00.000Z"),
        amountCents: -30000,
      }),
    );

    const current = await useCase.execute({
      userId: "user-1",
      financialMonthStartDay: 25,
    });
    expect(current.totalSpentCents).toBe(15000);
    expect(current.monthNavigation.activeMonthKey).toBe("2027-01");

    const previous = await useCase.execute({
      userId: "user-1",
      month: "2026-12",
      financialMonthStartDay: 25,
    });
    expect(previous.totalSpentCents).toBe(30000);
    expect(previous.monthNavigation.activeMonthKey).toBe("2026-12");
    expect(previous.monthNavigation.isCurrentMonth).toBe(false);
  });
});
