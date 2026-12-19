import { describe, expect, it } from "vitest";
import { Money, TransactionCategory } from "@/shared/domain";
import {
  RecurringBillStatusPolicy,
  type RecurringTransactionInput,
} from "@/features/recurring-bills/domain";

function makeTx(
  overrides: Partial<RecurringTransactionInput> & {
    id: string;
    name: string;
    date: Date;
  },
): RecurringTransactionInput {
  return {
    id: overrides.id,
    avatar: overrides.avatar ?? "/assets/images/avatars/spark-electric-solutions.jpg",
    name: overrides.name,
    category: overrides.category ?? TransactionCategory.create("Bills"),
    date: overrides.date,
    amount: overrides.amount ?? Money.fromCents(-10000),
    recurring: overrides.recurring ?? true,
    createdAt: overrides.createdAt ?? overrides.date,
  };
}

describe("RecurringBillStatusPolicy", () => {
  it("deduplicates multi-month vendor occurrences using the latest occurrence and ignores non-recurring items", () => {
    const referenceDate = new Date("2024-08-19T14:23:11.000Z");

    const bills = RecurringBillStatusPolicy.evaluate(
      [
        makeTx({
          id: "spark-jun",
          name: "Spark Electric Solutions",
          date: new Date("2024-06-02T08:00:00.000Z"),
          amount: Money.fromCents(-9000),
        }),
        makeTx({
          id: "spark-aug",
          name: "Spark Electric Solutions",
          date: new Date("2024-08-02T08:00:00.000Z"),
          amount: Money.fromCents(-10500),
        }),
        makeTx({
          id: "spark-jul",
          name: "Spark Electric Solutions",
          date: new Date("2024-07-02T08:00:00.000Z"),
          amount: Money.fromCents(-9500),
        }),
        makeTx({
          id: "one-off",
          name: "Emma Richardson",
          date: new Date("2024-08-19T14:23:11.000Z"),
          amount: Money.fromCents(7550),
          recurring: false,
        }),
      ],
      referenceDate,
    );

    expect(bills).toHaveLength(1);
    expect(bills[0]?.id).toBe("spark-aug");
    expect(bills[0]?.name).toBe("Spark Electric Solutions");
    expect(bills[0]?.dueDay).toBe(2);
    expect(bills[0]?.dueDateLabel).toBe("Monthly - 2nd");
    expect(bills[0]?.amount.cents).toBe(10500);
    expect(bills[0]?.status.value).toBe("paid");
  });

  it("enforces exact 5-day Due Soon boundaries relative to referenceDay (19)", () => {
    const referenceDate = new Date("2024-08-19T14:23:11.000Z");

    const bills = RecurringBillStatusPolicy.evaluate(
      [
        makeTx({
          id: "day-19",
          name: "Bill Day 19",
          date: new Date("2024-08-19T09:00:00.000Z"),
        }),
        makeTx({
          id: "day-20",
          name: "Bill Day 20",
          date: new Date("2024-07-20T09:00:00.000Z"),
        }),
        makeTx({
          id: "day-24",
          name: "Bill Day 24",
          date: new Date("2024-07-24T09:00:00.000Z"),
        }),
        makeTx({
          id: "day-25",
          name: "Bill Day 25",
          date: new Date("2024-07-25T09:00:00.000Z"),
        }),
      ],
      referenceDate,
    );

    const byId = new Map(bills.map((bill) => [bill.id, bill]));
    expect(byId.get("day-19")?.status.value).toBe("paid");
    expect(byId.get("day-19")?.status.countsTowardUpcoming()).toBe(false);

    expect(byId.get("day-20")?.status.value).toBe("due-soon");
    expect(byId.get("day-20")?.status.countsTowardUpcoming()).toBe(true);

    expect(byId.get("day-24")?.status.value).toBe("due-soon");
    expect(byId.get("day-24")?.status.countsTowardUpcoming()).toBe(true);

    expect(byId.get("day-25")?.status.value).toBe("upcoming");
    expect(byId.get("day-25")?.status.countsTowardUpcoming()).toBe(true);
  });

  it("deduplicates vendor names case-insensitively with whitespace normalization", () => {
    const referenceDate = new Date("2024-08-19T14:23:11.000Z");
    const bills = RecurringBillStatusPolicy.evaluate(
      [
        makeTx({
          id: "old",
          name: "  bytewise ",
          date: new Date("2024-06-23T11:00:00.000Z"),
          amount: Money.fromCents(-4500),
        }),
        makeTx({
          id: "new",
          name: "ByteWise",
          date: new Date("2024-07-23T11:00:00.000Z"),
          amount: Money.fromCents(-4999),
        }),
      ],
      referenceDate,
    );

    expect(bills).toHaveLength(1);
    expect(bills[0]?.name).toBe("ByteWise");
    expect(bills[0]?.amount.cents).toBe(4999);
  });
});
