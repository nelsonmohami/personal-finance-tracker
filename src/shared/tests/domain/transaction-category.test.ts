import { describe, expect, it } from "vitest";
import { ValidationError } from "@/shared/domain/errors";
import {
  TRANSACTION_CATEGORIES,
  TransactionCategory,
} from "@/shared/domain/value-objects/transaction-category";

const EXPECTED_CATEGORIES = [
  "Entertainment",
  "Bills",
  "Groceries",
  "Dining Out",
  "Transportation",
  "Personal Care",
  "Education",
  "Lifestyle",
  "Shopping",
  "General",
  "Pots",
] as const;

describe("TransactionCategory", () => {
  it("exposes all 11 canonical categories in exact specification order", () => {
    const all = TransactionCategory.all();

    expect(all).toHaveLength(11);
    expect(all.map((c) => c.value)).toEqual(EXPECTED_CATEGORIES);
    expect(TRANSACTION_CATEGORIES).toEqual(EXPECTED_CATEGORIES);
    expect(Object.isFrozen(all)).toBe(true);
  });

  it.each(EXPECTED_CATEGORIES)(
    "creates immutable category value object for %s",
    (categoryName) => {
      const category = TransactionCategory.create(categoryName);

      expect(category.value).toBe(categoryName);
      expect(category.toString()).toBe(categoryName);
      expect(TransactionCategory.isValid(categoryName)).toBe(true);
      expect(Object.isFrozen(category)).toBe(true);
    },
  );

  it("compares category equality by canonical value", () => {
    const diningA = TransactionCategory.create("Dining Out");
    const diningB = TransactionCategory.create("Dining Out");
    const bills = TransactionCategory.create("Bills");

    expect(diningA.equals(diningB)).toBe(true);
    expect(diningA.equals(bills)).toBe(false);
  });

  it.each([
    "Utilities",
    "groceries",
    "DINING OUT",
    " Dining Out ",
    "",
    "   ",
    "All Transactions",
  ])(
    "rejects non-canonical category %j with ValidationError",
    (invalidCategory) => {
      expect(TransactionCategory.isValid(invalidCategory)).toBe(false);
      expect(() => TransactionCategory.create(invalidCategory)).toThrow(
        ValidationError,
      );
    },
  );
});
