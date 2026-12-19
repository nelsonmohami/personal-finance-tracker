import { describe, expect, it } from "vitest";
import { ValidationError } from "@/shared/domain";
import {
  TRANSACTION_SORT_VALUES,
  TransactionSort,
} from "@/features/transactions/domain";

describe("TransactionSort", () => {
  it("defaults to latest and supports all 6 canonical sort options", () => {
    expect(TransactionSort.default().value).toBe("latest");
    expect(TransactionSort.default().label).toBe("Latest");

    const options = TransactionSort.options();
    expect(options.map((o) => o.value)).toEqual([...TRANSACTION_SORT_VALUES]);

    for (const value of TRANSACTION_SORT_VALUES) {
      const sort = TransactionSort.from(value);
      expect(sort.value).toBe(value);
      expect(sort.toString()).toBe(value);
    }
  });

  it("normalizes whitespace and casing on valid sort values", () => {
    const sort = TransactionSort.from("  HIGHEST ");
    expect(sort.value).toBe("highest");
    expect(sort.label).toBe("Highest");
    expect(sort.equals(TransactionSort.from("highest"))).toBe(true);
  });

  it("rejects unsupported sort keys with ValidationError", () => {
    expect(() => TransactionSort.from("newest")).toThrow(ValidationError);
    expect(() => TransactionSort.from("")).toThrow(ValidationError);
  });
});
