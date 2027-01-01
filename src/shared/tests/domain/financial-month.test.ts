import { describe, expect, it } from "vitest";
import {
  DEFAULT_FINANCIAL_MONTH_START_DAY,
  FinancialMonth,
  ValidationError,
} from "@/shared/domain";

describe("FinancialMonth", () => {
  it("constructs a standard calendar month when startDay is 1", () => {
    const fm = FinancialMonth.fromKey("2027-01", 1);

    expect(fm.key).toBe("2027-01");
    expect(fm.year).toBe(2027);
    expect(fm.month).toBe(1);
    expect(fm.startDay).toBe(DEFAULT_FINANCIAL_MONTH_START_DAY);
    expect(fm.startDate.toISOString()).toBe("2027-01-01T00:00:00.000Z");
    expect(fm.endDateExclusive.toISOString()).toBe("2027-02-01T00:00:00.000Z");
    expect(fm.label).toBe("January 2027");
    expect(fm.shortLabel).toBe("Jan 2027");
  });

  it("constructs a custom payday cycle when startDay > 1 across year boundary", () => {
    const fm = FinancialMonth.fromDate(new Date("2027-01-10T12:00:00.000Z"), 25);

    expect(fm.key).toBe("2027-01");
    expect(fm.startDate.toISOString()).toBe("2026-12-25T00:00:00.000Z");
    expect(fm.endDateExclusive.toISOString()).toBe("2027-01-25T00:00:00.000Z");
    expect(fm.label).toBe("25 Dec 2026 – 24 Jan 2027");
    expect(fm.contains(new Date("2026-12-25T00:00:00.000Z"))).toBe(true);
    expect(fm.contains(new Date("2027-01-24T23:59:59.999Z"))).toBe(true);
    expect(fm.contains(new Date("2027-01-25T00:00:00.000Z"))).toBe(false);
    expect(fm.contains(new Date("2026-12-24T23:59:59.999Z"))).toBe(false);
  });

  it("resolves dates on or after startDay into the next month key", () => {
    const fm = FinancialMonth.fromDate(new Date("2026-12-25T00:00:00.000Z"), 25);

    expect(fm.key).toBe("2027-01");
    expect(fm.contains(new Date("2026-12-25T00:00:00.000Z"))).toBe(true);
  });

  it("formats same-year custom ranges concisely", () => {
    const fm = FinancialMonth.fromKey("2027-03", 25);

    expect(fm.startDate.toISOString()).toBe("2027-02-25T00:00:00.000Z");
    expect(fm.endDateExclusive.toISOString()).toBe("2027-03-25T00:00:00.000Z");
    expect(fm.label).toBe("25 Feb – 24 Mar 2027");
  });

  it("handles February leap-year dates cleanly with startDay = 28", () => {
    const leapDate = new Date("2024-02-29T10:00:00.000Z");
    const fm = FinancialMonth.fromDate(leapDate, 28);

    expect(fm.key).toBe("2024-03");
    expect(fm.startDate.toISOString()).toBe("2024-02-28T00:00:00.000Z");
    expect(fm.endDateExclusive.toISOString()).toBe("2024-03-28T00:00:00.000Z");
    expect(fm.contains(leapDate)).toBe(true);
  });

  it("steps cleanly to previous and next financial months across year boundaries", () => {
    const jan = FinancialMonth.fromKey("2027-01", 25);
    const dec = jan.previous();
    const feb = jan.next();

    expect(dec.key).toBe("2026-12");
    expect(dec.endDateExclusive.getTime()).toBe(jan.startDate.getTime());
    expect(feb.key).toBe("2027-02");
    expect(feb.startDate.getTime()).toBe(jan.endDateExclusive.getTime());
    expect(dec.isBefore(jan)).toBe(true);
    expect(feb.isAfter(jan)).toBe(true);
  });

  it("identifies current and past financial months relative to now", () => {
    const now = new Date("2027-01-15T09:00:00.000Z");
    const current = FinancialMonth.fromDate(now, 1);
    const previous = current.previous();

    expect(current.isCurrent(now)).toBe(true);
    expect(current.isPast(now)).toBe(false);
    expect(previous.isCurrent(now)).toBe(false);
    expect(previous.isPast(now)).toBe(true);
  });

  it("rejects invalid start days and malformed month keys", () => {
    expect(() => FinancialMonth.fromKey("2027-01", 0)).toThrow(ValidationError);
    expect(() => FinancialMonth.fromKey("2027-01", 29)).toThrow(ValidationError);
    expect(() => FinancialMonth.fromKey("2027-01", 1.5)).toThrow(ValidationError);
    expect(() => FinancialMonth.fromKey("2027-13", 1)).toThrow(ValidationError);
    expect(() => FinancialMonth.fromKey("not-a-month", 1)).toThrow(ValidationError);
  });
});
