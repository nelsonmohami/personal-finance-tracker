import { describe, expect, it } from "vitest";
import { FixedClock } from "@/shared/tests/fakes";
import { Money } from "@/shared/domain";
import { createContainer } from "@/infrastructure/container";
import type { Database } from "@/infrastructure/db/client";
import { AccountBalance } from "@/features/balance/domain";
import { InMemoryAccountBalanceRepository } from "@/features/balance/tests/fakes";
import { InMemoryPotRepository } from "@/features/pots/tests/fakes";
import {
  InMemoryTransactionRepository,
  buildTransaction,
} from "@/features/transactions/tests/fakes";
import { InMemoryBudgetRepository } from "@/features/budgets/tests/fakes";

describe("GetDashboardOverviewUseCase historical month view", () => {
  it("computes historical period income and expenses while keeping live current balance", async () => {
    const clock = new FixedClock(new Date("2027-01-15T10:00:00.000Z"));
    const balanceRepo = new InMemoryAccountBalanceRepository();
    const potRepo = new InMemoryPotRepository();
    const txRepo = new InMemoryTransactionRepository();
    const budgetRepo = new InMemoryBudgetRepository();

    await balanceRepo.save(
      AccountBalance.create({
        id: "bal-1",
        userId: "user-1",
        current: Money.fromCents(500000),
        income: Money.fromCents(400000),
        expenses: Money.fromCents(100000),
        updatedAt: clock.now(),
      }),
    );

    txRepo.seed(
      buildTransaction({
        id: "dec-income",
        userId: "user-1",
        name: "December Salary",
        date: new Date("2026-12-01T08:00:00.000Z"),
        amountCents: 350000,
      }),
      buildTransaction({
        id: "dec-expense",
        userId: "user-1",
        name: "December Rent",
        date: new Date("2026-12-03T08:00:00.000Z"),
        amountCents: -125000,
      }),
    );

    const container = createContainer({
      db: {} as Database,
      clock,
      accountBalanceRepository: balanceRepo,
      potRepository: potRepo,
      transactionRepository: txRepo,
      budgetRepository: budgetRepo,
    });

    const prev = await container.getDashboardOverviewUseCase.execute({
      userId: "user-1",
      month: "2026-12",
      financialMonthStartDay: 1,
    });

    expect(prev.monthNavigation.activeMonthKey).toBe("2026-12");
    expect(prev.monthNavigation.isCurrentMonth).toBe(false);
    expect(prev.balance.currentCents).toBe(500000); // Live balance preserved
    expect(prev.balance.incomeCents).toBe(350000); // December income
    expect(prev.balance.expensesCents).toBe(125000); // December expenses
    expect(prev.transactions).toHaveLength(2);
  });
});
