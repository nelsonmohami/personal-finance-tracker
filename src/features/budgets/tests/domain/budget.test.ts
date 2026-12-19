import { describe, expect, it } from "vitest";
import {
  Money,
  ThemeColor,
  TransactionCategory,
  ValidationError,
} from "@/shared/domain";
import { Budget, DuplicateBudgetCategoryError } from "@/features/budgets/domain";

const NOW = new Date("2024-08-19T14:23:11.000Z");
const LATER = new Date("2024-08-20T09:00:00.000Z");

describe("Budget aggregate", () => {
  it("creates a valid budget with canonical category, positive maximum, and theme", () => {
    const budget = Budget.create({
      id: "budget-1",
      userId: "user-1",
      category: TransactionCategory.create("Entertainment"),
      maximum: Money.fromCents(5000),
      theme: ThemeColor.fromHex("#277C78"),
      now: NOW,
    });

    expect(budget.id).toBe("budget-1");
    expect(budget.userId).toBe("user-1");
    expect(budget.category.value).toBe("Entertainment");
    expect(budget.maximum.cents).toBe(5000);
    expect(budget.theme.hex).toBe("#277c78");
    expect(budget.createdAt.toISOString()).toBe(NOW.toISOString());
    expect(budget.updatedAt.toISOString()).toBe(NOW.toISOString());
  });

  it("rejects zero or negative maximum spend", () => {
    for (const cents of [0, -1, -5000]) {
      expect(() =>
        Budget.create({
          id: "budget-1",
          userId: "user-1",
          category: TransactionCategory.create("Bills"),
          maximum: Money.fromCents(cents),
          theme: ThemeColor.fromHex("#82C9D7"),
          now: NOW,
        }),
      ).toThrowError(ValidationError);
    }
  });

  it("rejects empty id, userId, or invalid dates", () => {
    expect(() =>
      Budget.create({
        id: "   ",
        userId: "user-1",
        category: TransactionCategory.create("Groceries"),
        maximum: Money.fromCents(10000),
        theme: ThemeColor.fromHex("#277C78"),
        now: NOW,
      }),
    ).toThrowError(ValidationError);

    expect(() =>
      Budget.create({
        id: "budget-1",
        userId: "",
        category: TransactionCategory.create("Groceries"),
        maximum: Money.fromCents(10000),
        theme: ThemeColor.fromHex("#277C78"),
        now: NOW,
      }),
    ).toThrowError(ValidationError);

    expect(() =>
      Budget.create({
        id: "budget-1",
        userId: "user-1",
        category: TransactionCategory.create("Groceries"),
        maximum: Money.fromCents(10000),
        theme: ThemeColor.fromHex("#277C78"),
        now: new Date("invalid"),
      }),
    ).toThrowError(ValidationError);
  });

  it("updates category, maximum, theme, and updatedAt while preserving createdAt", () => {
    const budget = Budget.create({
      id: "budget-1",
      userId: "user-1",
      category: TransactionCategory.create("Entertainment"),
      maximum: Money.fromCents(5000),
      theme: ThemeColor.fromHex("#277C78"),
      now: NOW,
    });

    budget.updateDetails({
      category: TransactionCategory.create("Dining Out"),
      maximum: Money.fromCents(7500),
      theme: ThemeColor.fromHex("#F2CDAC"),
      now: LATER,
    });

    expect(budget.category.value).toBe("Dining Out");
    expect(budget.maximum.cents).toBe(7500);
    expect(budget.theme.hex).toBe("#f2cdac");
    expect(budget.createdAt.toISOString()).toBe(NOW.toISOString());
    expect(budget.updatedAt.toISOString()).toBe(LATER.toISOString());
  });

  it("rejects non-positive maximum on updateDetails", () => {
    const budget = Budget.create({
      id: "budget-1",
      userId: "user-1",
      category: TransactionCategory.create("Entertainment"),
      maximum: Money.fromCents(5000),
      theme: ThemeColor.fromHex("#277C78"),
      now: NOW,
    });

    expect(() =>
      budget.updateDetails({
        category: TransactionCategory.create("Entertainment"),
        maximum: Money.zero(),
        theme: ThemeColor.fromHex("#277C78"),
        now: LATER,
      }),
    ).toThrowError(ValidationError);
  });

  it("constructs DuplicateBudgetCategoryError with DUPLICATE_BUDGET_CATEGORY code", () => {
    const err = new DuplicateBudgetCategoryError("Entertainment");
    expect(err.code).toBe("DUPLICATE_BUDGET_CATEGORY");
    expect(err.category).toBe("Entertainment");
    expect(err.message).toContain("Entertainment");
  });
});
