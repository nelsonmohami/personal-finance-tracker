import { describe, expect, it } from "vitest";
import { ValidationError } from "@/shared/domain";
import {
  BILL_STATUS_VALUES,
  BillStatus,
  formatOrdinalDay,
  RECURRING_BILL_SORT_VALUES,
  RecurringBillSort,
} from "@/features/recurring-bills/domain";

describe("BillStatus", () => {
  it("models paid, due-soon, and upcoming with Total Upcoming membership", () => {
    const paid = BillStatus.paid();
    const dueSoon = BillStatus.dueSoon();
    const upcoming = BillStatus.upcoming();

    expect(paid.isPaid()).toBe(true);
    expect(paid.countsTowardUpcoming()).toBe(false);
    expect(paid.label).toBe("Paid");

    expect(dueSoon.isDueSoon()).toBe(true);
    expect(dueSoon.countsTowardUpcoming()).toBe(true);
    expect(dueSoon.label).toBe("Due Soon");

    expect(upcoming.isUpcoming()).toBe(true);
    expect(upcoming.countsTowardUpcoming()).toBe(true);
    expect(upcoming.label).toBe("Upcoming");

    for (const value of BILL_STATUS_VALUES) {
      expect(BillStatus.from(value).value).toBe(value);
    }
  });

  it("rejects invalid status values with ValidationError", () => {
    expect(() => BillStatus.from("overdue")).toThrow(ValidationError);
  });
});

describe("RecurringBillSort", () => {
  it("defaults to latest and validates all 6 canonical sort modes", () => {
    expect(RecurringBillSort.default().value).toBe("latest");
    expect(RecurringBillSort.options().map((o) => o.value)).toEqual([
      ...RECURRING_BILL_SORT_VALUES,
    ]);
    expect(RecurringBillSort.from("  HIGHEST ").value).toBe("highest");
    expect(() => RecurringBillSort.from("invalid")).toThrow(ValidationError);
  });
});

describe("formatOrdinalDay", () => {
  it("formats English ordinal day suffixes accurately including teens", () => {
    expect(formatOrdinalDay(1)).toBe("1st");
    expect(formatOrdinalDay(2)).toBe("2nd");
    expect(formatOrdinalDay(3)).toBe("3rd");
    expect(formatOrdinalDay(4)).toBe("4th");
    expect(formatOrdinalDay(11)).toBe("11th");
    expect(formatOrdinalDay(12)).toBe("12th");
    expect(formatOrdinalDay(13)).toBe("13th");
    expect(formatOrdinalDay(21)).toBe("21st");
    expect(formatOrdinalDay(22)).toBe("22nd");
    expect(formatOrdinalDay(23)).toBe("23rd");
    expect(formatOrdinalDay(31)).toBe("31st");
  });

  it("rejects out-of-range days with ValidationError", () => {
    expect(() => formatOrdinalDay(0)).toThrow(ValidationError);
    expect(() => formatOrdinalDay(32)).toThrow(ValidationError);
  });
});
