import { describe, expect, it } from "vitest";
import {
  Money,
  ReferenceDatePolicy,
  TRANSACTION_CATEGORIES,
  ThemeColor,
  TransactionCategory,
} from "@/shared/domain";
import {
  STARTER_BALANCE,
  STARTER_BUDGETS,
  STARTER_POTS,
  buildStarterTransactions,
} from "@/infrastructure/seed/starter-dataset";

describe("starter-dataset domain invariants", () => {
  it("defines valid non-negative integer-cent starter balance amounts", () => {
    expect(STARTER_BALANCE.currentCents).toBe(483600);
    expect(STARTER_BALANCE.incomeCents).toBe(381425);
    expect(STARTER_BALANCE.expensesCents).toBe(170050);

    expect(Money.fromCents(STARTER_BALANCE.currentCents).isPositive()).toBe(true);
    expect(Money.fromCents(STARTER_BALANCE.incomeCents).isPositive()).toBe(true);
    expect(Money.fromCents(STARTER_BALANCE.expensesCents).isPositive()).toBe(true);
  });

  it("defines starter budgets with unique canonical categories, valid themes, and positive limits", () => {
    expect(STARTER_BUDGETS).toHaveLength(4);
    const categories = new Set<string>();
    const themes = new Set<string>();

    for (const budget of STARTER_BUDGETS) {
      expect(TransactionCategory.create(budget.category).value).toBe(
        budget.category,
      );
      expect(ThemeColor.fromHex(budget.theme).hex).toBe(budget.theme);
      expect(Money.fromCents(budget.maximumCents).isPositive()).toBe(true);
      expect(categories.has(budget.category)).toBe(false);
      expect(themes.has(budget.theme)).toBe(false);
      categories.add(budget.category);
      themes.add(budget.theme);
    }
  });

  it("defines starter pots with valid name lengths, targets, totals, and canonical themes", () => {
    expect(STARTER_POTS).toHaveLength(5);

    for (const pot of STARTER_POTS) {
      const trimmed = pot.name.trim();
      expect(trimmed.length).toBeGreaterThanOrEqual(1);
      expect(trimmed.length).toBeLessThanOrEqual(30);
      expect(ThemeColor.fromHex(pot.theme).hex).toBe(pot.theme);
      expect(Money.fromCents(pot.targetCents).isPositive()).toBe(true);
      expect(Money.fromCents(pot.totalCents).cents).toBeGreaterThanOrEqual(0);
    }
  });

  it("generates dynamic 3-month transactions covering all 10 categories with latest timestamp at anchor", () => {
    const anchor = new Date("2027-01-19T14:23:11.000Z");
    const txs = buildStarterTransactions(anchor);
    const seenCategories = new Set<string>();
    let latestDate = txs[0]!.date;
    let earliestDate = txs[0]!.date;

    for (const tx of txs) {
      expect(TransactionCategory.create(tx.category).value).toBe(tx.category);
      expect(Money.fromCents(tx.amountCents).cents).toBe(tx.amountCents);
      expect(Number.isNaN(tx.date.getTime())).toBe(false);
      expect(tx.date.getTime()).toBeLessThanOrEqual(anchor.getTime());
      seenCategories.add(tx.category);
      if (tx.date.getTime() > latestDate.getTime()) {
        latestDate = tx.date;
      }
      if (tx.date.getTime() < earliestDate.getTime()) {
        earliestDate = tx.date;
      }
    }

    const spendingCategories = TRANSACTION_CATEGORIES.filter((c) => c !== "Pots");
    expect(seenCategories.size).toBe(spendingCategories.length);
    for (const category of spendingCategories) {
      expect(seenCategories.has(category)).toBe(true);
    }

    const resolved = ReferenceDatePolicy.resolve(
      latestDate,
      new Date("2027-01-20T00:00:00.000Z"),
    );
    expect(resolved.toISOString()).toBe(anchor.toISOString());

    // Earliest seeded transaction is in monthOffset = -2 (November 2026 for Jan 2027 anchor)
    expect(earliestDate.getUTCFullYear()).toBe(2026);
    expect(earliestDate.getUTCMonth()).toBe(10); // November (0-indexed)
  });

  it("includes multi-month recurring bills spanning Paid, Due Soon, and Upcoming relative to anchor", () => {
    const anchor = new Date("2027-01-19T14:23:11.000Z");
    const txs = buildStarterTransactions(anchor);

    const sparkBills = txs.filter(
      (tx) => tx.recurring && tx.name === "Spark Electric Solutions",
    );
    expect(sparkBills).toHaveLength(3);
    expect(sparkBills.map((b) => b.date.toISOString().slice(0, 10))).toEqual([
      "2027-01-02",
      "2026-12-02",
      "2026-11-02",
    ]);

    const recurringDays = new Set(
      txs.filter((tx) => tx.recurring).map((tx) => tx.date.getUTCDate()),
    );
    const referenceDay = anchor.getUTCDate(); // 19
    expect(Array.from(recurringDays).some((d) => d <= referenceDay)).toBe(true); // Paid
    expect(
      Array.from(recurringDays).some(
        (d) => d > referenceDay && d <= referenceDay + 5,
      ),
    ).toBe(true); // Due Soon
    expect(Array.from(recurringDays).some((d) => d > referenceDay + 5)).toBe(
      true,
    ); // Upcoming
  });

  it("never produces future-dated transactions even on the 1st of a month", () => {
    const anchor = new Date("2027-03-01T08:00:00.000Z");
    const txs = buildStarterTransactions(anchor);

    for (const tx of txs) {
      expect(tx.date.getTime()).toBeLessThanOrEqual(anchor.getTime());
    }
  });
});
