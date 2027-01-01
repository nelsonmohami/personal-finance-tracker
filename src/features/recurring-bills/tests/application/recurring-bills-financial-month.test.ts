import { describe, expect, it } from "vitest";
import { FixedClock } from "@/shared/tests/fakes";
import { RecurringBillStatusPolicy } from "@/features/recurring-bills/domain";
import { ListRecurringBillsUseCase } from "@/features/recurring-bills/application";
import {
  InMemoryTransactionRepository,
  buildTransaction,
} from "@/features/transactions/tests/fakes";

describe("Recurring bills financial month scoping", () => {
  it("classifies due days relative to custom financial month startDay", () => {
    // startDay = 25, today = 10th -> day 26 already happened in this cycle (Paid), day 13 is Due Soon, day 20 is Upcoming
    expect(RecurringBillStatusPolicy.classifyDueDay(26, 10, 25).value).toBe("paid");
    expect(RecurringBillStatusPolicy.classifyDueDay(13, 10, 25).value).toBe("due-soon");
    expect(RecurringBillStatusPolicy.classifyDueDay(20, 10, 25).value).toBe("upcoming");
  });

  it("shows recorded recurring bill expenses for a previous financial month", async () => {
    const txRepo = new InMemoryTransactionRepository();
    const clock = new FixedClock(new Date("2027-01-15T10:00:00.000Z"));
    const useCase = new ListRecurringBillsUseCase(txRepo, clock);

    txRepo.seed(
      buildTransaction({
        id: "bill-dec-1",
        userId: "user-1",
        name: "Spark Electric",
        category: "Bills",
        date: new Date("2026-12-05T08:00:00.000Z"),
        amountCents: -12000,
        recurring: true,
      }),
      buildTransaction({
        id: "bill-jan-1",
        userId: "user-1",
        name: "Spark Electric",
        category: "Bills",
        date: new Date("2027-01-05T08:00:00.000Z"),
        amountCents: -13500,
        recurring: true,
      }),
    );

    const prev = await useCase.execute({
      userId: "user-1",
      month: "2026-12",
      financialMonthStartDay: 1,
    });

    expect(prev.monthNavigation.activeMonthKey).toBe("2026-12");
    expect(prev.monthNavigation.isCurrentMonth).toBe(false);
    expect(prev.bills).toHaveLength(1);
    expect(prev.bills[0]?.amountCents).toBe(12000);
    expect(prev.bills[0]?.status).toBe("paid");
  });
});
