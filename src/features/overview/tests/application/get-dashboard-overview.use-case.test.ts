import { describe, expect, it } from "vitest";
import { Money, ThemeColor, TransactionCategory } from "@/shared/domain";
import { FixedClock } from "@/shared/tests/fakes";
import { createContainer } from "@/infrastructure/container";
import type { Database } from "@/infrastructure/db/client";
import { AccountBalance } from "@/features/balance/domain";
import { InMemoryAccountBalanceRepository } from "@/features/balance/tests/fakes";
import { Pot } from "@/features/pots/domain";
import { InMemoryPotRepository } from "@/features/pots/tests/fakes";
import {
  InMemoryTransactionRepository,
  buildTransaction,
} from "@/features/transactions/tests/fakes";
import { Budget } from "@/features/budgets/domain";
import { InMemoryBudgetRepository } from "@/features/budgets/tests/fakes";

const CLOCK_NOW = new Date("2025-02-01T12:00:00.000Z");

function buildHarness() {
  const clock = new FixedClock(CLOCK_NOW);
  const balanceRepo = new InMemoryAccountBalanceRepository();
  const potRepo = new InMemoryPotRepository();
  const txRepo = new InMemoryTransactionRepository();
  const budgetRepo = new InMemoryBudgetRepository();

  const container = createContainer({
    db: {} as Database,
    clock,
    accountBalanceRepository: balanceRepo,
    potRepository: potRepo,
    transactionRepository: txRepo,
    budgetRepository: budgetRepo,
  });

  return {
    useCase: container.getDashboardOverviewUseCase,
    balanceRepo,
    potRepo,
    txRepo,
    budgetRepo,
  };
}

describe("GetDashboardOverviewUseCase", () => {
  it("aggregates all 5 domains in parallel, slices top-N lists while keeping full totals, and formats in active currency", async () => {
    const { useCase, balanceRepo, potRepo, txRepo, budgetRepo } =
      buildHarness();

    await balanceRepo.save(
      AccountBalance.reconstitute({
        id: "bal-1",
        userId: "user-1",
        current: Money.fromCents(483600),
        income: Money.fromCents(381425),
        expenses: Money.fromCents(170050),
        updatedAt: new Date("2024-08-19T14:23:11.000Z"),
      }),
    );

    // Seed 5 pots (expect top 4 in topPots, totalSaved across all 5 = 75000)
    const potNames = [
      "Savings",
      "Concert Ticket",
      "Gift",
      "New Laptop",
      "Holiday",
    ];
    for (let i = 0; i < potNames.length; i++) {
      const pot = Pot.reconstitute({
        id: `pot-${i + 1}`,
        userId: "user-1",
        name: potNames[i]!,
        target: Money.fromCents(200000),
        total: Money.fromCents((i + 1) * 5000),
        theme: ThemeColor.all()[i]!,
        createdAt: new Date(`2024-08-0${i + 1}T00:00:00.000Z`),
        updatedAt: new Date(`2024-08-0${i + 1}T00:00:00.000Z`),
      });
      await potRepo.save(pot);
    }

    // Seed 5 budgets (expect 5 in chartSlices, 4 in topCategories)
    const categories = [
      "Entertainment",
      "Bills",
      "Dining Out",
      "Personal Care",
      "Groceries",
    ] as const;
    for (let i = 0; i < categories.length; i++) {
      await budgetRepo.save(
        Budget.create({
          id: `budget-${i + 1}`,
          userId: "user-1",
          category: TransactionCategory.create(categories[i]),
          maximum: Money.fromCents(10000),
          theme: ThemeColor.all()[i]!,
          now: new Date(`2024-08-0${i + 1}T00:00:00.000Z`),
        }),
      );
    }

    // Seed 7 transactions (including 3 recurring bills: paid day 5, due soon day 21, upcoming day 28)
    txRepo.seed(
      buildTransaction({
        id: "tx-1",
        userId: "user-1",
        name: "Emma Richardson",
        category: "General",
        date: new Date("2024-08-19T14:23:11.000Z"),
        amountCents: 7550,
      }),
      buildTransaction({
        id: "tx-2",
        userId: "user-1",
        name: "Savory Bites Bistro",
        category: "Dining Out",
        date: new Date("2024-08-18T10:00:00.000Z"),
        amountCents: -5550,
      }),
      buildTransaction({
        id: "tx-3",
        userId: "user-1",
        name: "Spark Electric",
        category: "Bills",
        date: new Date("2024-08-05T08:00:00.000Z"),
        amountCents: -10000,
        recurring: true,
      }),
      buildTransaction({
        id: "tx-4",
        userId: "user-1",
        name: "Pixel Playground",
        category: "Entertainment",
        date: new Date("2024-07-21T08:00:00.000Z"),
        amountCents: -2500,
        recurring: true,
      }),
      buildTransaction({
        id: "tx-5",
        userId: "user-1",
        name: "ByteWise",
        category: "Bills",
        date: new Date("2024-07-28T08:00:00.000Z"),
        amountCents: -4999,
        recurring: true,
      }),
      buildTransaction({
        id: "tx-6",
        userId: "user-1",
        name: "Coffee Corner",
        category: "Dining Out",
        date: new Date("2024-07-10T08:00:00.000Z"),
        amountCents: -1200,
      }),
      buildTransaction({
        id: "tx-7",
        userId: "user-1",
        name: "Older Tx",
        category: "Groceries",
        date: new Date("2024-06-01T08:00:00.000Z"),
        amountCents: -3000,
      }),
    );

    const overview = await useCase.execute({
      userId: "user-1",
      currencyCode: "USD",
    });

    // Balance
    expect(overview.balance.formattedCurrent).toBe("$4,836.00");
    expect(overview.balance.formattedIncome).toBe("$3,814.25");
    expect(overview.balance.formattedExpenses).toBe("$1,700.50");

    // Pots: total across all 5 (50+100+150+200+250 = $750.00), top 4 displayed
    expect(overview.pots.totalSavedCents).toBe(75000);
    expect(overview.pots.formattedTotalSaved).toBe("$750.00");
    expect(overview.pots.topPots).toHaveLength(4);
    expect(overview.pots.totalCount).toBe(5);

    // Transactions: latest 5 newest first
    expect(overview.transactions).toHaveLength(5);
    expect(overview.transactions[0]?.name).toBe("Emma Richardson");
    expect(overview.transactions[0]?.formattedAmount).toBe("+$75.50");
    expect(overview.transactions[0]?.isCredit).toBe(true);

    // Budgets: reference date = Aug 19 2024 -> Aug spent = Dining Out ($55.50) + Bills ($100.00) = $155.50
    expect(overview.referenceDateIso).toBe("2024-08-19T14:23:11.000Z");
    expect(overview.budgets.chartSlices).toHaveLength(5);
    expect(overview.budgets.topCategories).toHaveLength(4);
    expect(overview.budgets.formattedTotalSpent).toBe("$155.50");
    expect(overview.budgets.formattedTotalLimit).toBe("$500.00");

    // Recurring bills relative to day 19: Paid = $100 (day 5), Due Soon = $25 (day 21), Upcoming = $25 + $49.99 = $74.99
    expect(overview.recurringBills.formattedPaidTotal).toBe("$100.00");
    expect(overview.recurringBills.formattedDueSoonTotal).toBe("$25.00");
    expect(overview.recurringBills.formattedUpcomingTotal).toBe("$74.99");
  });

  it("returns zero-value totals gracefully when an account has no balance, pots, transactions, or budgets", async () => {
    const { useCase } = buildHarness();

    const overview = await useCase.execute({
      userId: "empty-user",
      currencyCode: "ZAR",
    });

    expect(overview.balance.formattedCurrent).toBe("R0.00");
    expect(overview.balance.formattedIncome).toBe("R0.00");
    expect(overview.balance.formattedExpenses).toBe("R0.00");
    expect(overview.pots.formattedTotalSaved).toBe("R0.00");
    expect(overview.pots.topPots).toEqual([]);
    expect(overview.transactions).toEqual([]);
    expect(overview.budgets.formattedTotalSpent).toBe("R0.00");
    expect(overview.budgets.formattedTotalLimit).toBe("R0.00");
    expect(overview.budgets.chartSlices).toEqual([]);
    expect(overview.recurringBills.formattedPaidTotal).toBe("R0.00");
    expect(overview.recurringBills.formattedUpcomingTotal).toBe("R0.00");
    expect(overview.recurringBills.formattedDueSoonTotal).toBe("R0.00");
    expect(overview.referenceDateIso).toBe(CLOCK_NOW.toISOString());
  });
});
