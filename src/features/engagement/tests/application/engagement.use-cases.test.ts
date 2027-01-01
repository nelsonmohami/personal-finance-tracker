import { describe, expect, it } from "vitest";
import { Money, ThemeColor, TransactionCategory } from "@/shared/domain";
import { FixedClock } from "@/shared/tests/fakes";
import {
  InMemoryTransactionRepository,
  buildTransaction,
} from "@/features/transactions/tests/fakes";
import { Budget } from "@/features/budgets/domain";
import { InMemoryBudgetRepository } from "@/features/budgets/tests/fakes";
import { Pot } from "@/features/pots/domain";
import { InMemoryPotRepository } from "@/features/pots/tests/fakes";
import {
  GetEngagementSummaryUseCase,
  UpdateEngagementPreferencesUseCase,
  UpdateOnboardingStatusUseCase,
} from "@/features/engagement/application";
import { InMemoryEngagementPreferencesRepository } from "../fakes/in-memory-engagement-preferences.repository";

describe("Engagement use cases", () => {
  const now = new Date("2027-01-15T12:00:00.000Z");

  async function setup() {
    const prefsRepo = new InMemoryEngagementPreferencesRepository();
    const txRepo = new InMemoryTransactionRepository();
    const budgetRepo = new InMemoryBudgetRepository();
    const potRepo = new InMemoryPotRepository();
    const clock = new FixedClock(now);

    await budgetRepo.save(
      Budget.reconstitute({
        id: "b-1",
        userId: "user-1",
        category: TransactionCategory.create("Dining Out"),
        maximum: Money.fromCents(5000),
        theme: ThemeColor.fromHex("#f2cdac"),
        createdAt: now,
        updatedAt: now,
      }),
    );

    await potRepo.save(
      Pot.reconstitute({
        id: "p-1",
        userId: "user-1",
        name: "Holiday",
        target: Money.fromCents(100000),
        total: Money.fromCents(20000),
        theme: ThemeColor.fromHex("#826cb0"),
        createdAt: now,
        updatedAt: now,
      }),
    );

    txRepo.seed(
      buildTransaction({
        id: "tx-dining",
        userId: "user-1",
        category: "Dining Out",
        date: new Date("2027-01-13T12:00:00.000Z"),
        amountCents: -6000,
      }),
      buildTransaction({
        id: "tx-general",
        userId: "user-1",
        category: "General",
        date: new Date("2027-01-14T12:00:00.000Z"),
        amountCents: -2500,
      }),
    );

    return {
      getSummary: new GetEngagementSummaryUseCase(
        prefsRepo,
        txRepo,
        budgetRepo,
        potRepo,
        clock,
      ),
      updatePrefs: new UpdateEngagementPreferencesUseCase(prefsRepo, clock),
      updateOnboarding: new UpdateOnboardingStatusUseCase(prefsRepo, clock),
    };
  }

  it("computes alerts and weekly spending report and persists onboarding skip/preferences", async () => {
    const { getSummary, updatePrefs, updateOnboarding } = await setup();

    const initial = await getSummary.execute({
      userId: "user-1",
      currencyCode: "ZAR",
      financialMonthStartDay: 1,
    });

    expect(initial.preferences.onboardingStatus).toBe("pending");
    expect(initial.alerts.some((a) => a.id === "budget-over-Dining Out")).toBe(true);
    expect(initial.alerts.some((a) => a.id === "uncategorized-transactions")).toBe(true);
    expect(initial.alerts.some((a) => a.id === "reminder-add-to-pot")).toBe(true);
    expect(initial.weeklyReport?.totalSpentCents).toBe(8500);

    await updateOnboarding.execute({ userId: "user-1", status: "skipped" });
    await updatePrefs.execute({
      userId: "user-1",
      remindBillsDueSoon: false,
      remindAddToPot: false,
      remindUncategorizedTransactions: false,
      notifyBudgetOverspending: true,
      notifyUncategorizedTransactions: false,
      notifyWeeklySpendingReport: false,
    });

    const updated = await getSummary.execute({
      userId: "user-1",
      currencyCode: "ZAR",
      financialMonthStartDay: 1,
    });

    expect(updated.preferences.onboardingStatus).toBe("skipped");
    expect(updated.weeklyReport).toBeNull();
    expect(updated.alerts.map((a) => a.id)).toEqual(["budget-over-Dining Out"]);
  });
});
