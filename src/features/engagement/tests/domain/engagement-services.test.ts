import { describe, expect, it } from "vitest";
import { Currency, Money } from "@/shared/domain";
import {
  EngagementAlertService,
  EngagementPreferences,
  WeeklySpendingReportService,
} from "@/features/engagement/domain";

describe("WeeklySpendingReportService", () => {
  const now = new Date("2027-01-15T12:00:00.000Z");

  it("computes last-7-days spending, top category, and delta vs prior 7 days while excluding credits and Pots", () => {
    const report = WeeklySpendingReportService.generate(
      [
        {
          category: "Groceries",
          date: new Date("2027-01-14T10:00:00.000Z"),
          amount: Money.fromCents(-30000),
        },
        {
          category: "Dining Out",
          date: new Date("2027-01-12T10:00:00.000Z"),
          amount: Money.fromCents(-10000),
        },
        {
          category: "Pots",
          date: new Date("2027-01-13T10:00:00.000Z"),
          amount: Money.fromCents(-50000),
        },
        {
          category: "General",
          date: new Date("2027-01-11T10:00:00.000Z"),
          amount: Money.fromCents(200000),
        },
        {
          category: "Groceries",
          date: new Date("2027-01-05T10:00:00.000Z"),
          amount: Money.fromCents(-20000),
        },
      ],
      now,
    );

    expect(report.totalSpent.cents).toBe(40000);
    expect(report.previousWeekSpent.cents).toBe(20000);
    expect(report.deltaPercent).toBe(100);
    expect(report.transactionCount).toBe(2);
    expect(report.topCategory).toBe("Groceries");
    expect(report.topCategorySpent.cents).toBe(30000);
  });
});

describe("EngagementAlertService", () => {
  const now = new Date("2027-01-15T12:00:00.000Z");

  it("emits enabled alerts and suppresses disabled preferences", () => {
    const prefs = EngagementPreferences.createDefault("user-1", now);

    const allAlerts = EngagementAlertService.evaluate({
      preferences: prefs,
      currency: Currency.fromCode("ZAR"),
      dueSoonBillsCount: 2,
      dueSoonBillsTotal: Money.fromCents(15000),
      incompletePotsCount: 1,
      hasRecentPotDeposit: false,
      uncategorizedExpenseCount: 3,
      budgets: [
        {
          category: "Dining Out",
          spent: Money.fromCents(9000),
          maximum: Money.fromCents(7500),
        },
      ],
    });

    expect(allAlerts.map((a) => a.id)).toEqual([
      "budget-over-Dining Out",
      "reminder-bills-due-soon",
      "uncategorized-transactions",
      "reminder-add-to-pot",
    ]);

    prefs.updateToggles(
      {
        remindBillsDueSoon: false,
        remindAddToPot: false,
        remindUncategorizedTransactions: false,
        notifyBudgetOverspending: false,
        notifyUncategorizedTransactions: false,
        notifyWeeklySpendingReport: false,
      },
      now,
    );

    const mutedAlerts = EngagementAlertService.evaluate({
      preferences: prefs,
      currency: Currency.fromCode("ZAR"),
      dueSoonBillsCount: 2,
      dueSoonBillsTotal: Money.fromCents(15000),
      incompletePotsCount: 1,
      hasRecentPotDeposit: false,
      uncategorizedExpenseCount: 3,
      budgets: [
        {
          category: "Dining Out",
          spent: Money.fromCents(9000),
          maximum: Money.fromCents(7500),
        },
      ],
    });

    expect(mutedAlerts).toHaveLength(0);
  });
});
