import { describe, expect, it } from "vitest";
import { FixedClock } from "@/shared/tests/fakes";
import { ListTransactionsUseCase } from "@/features/transactions/application";
import {
  InMemoryTransactionRepository,
  buildTransaction,
} from "../fakes";

describe("ListTransactionsUseCase financial month scoping", () => {
  it("defaults to current financial month using user startDay and supports previous month and all time", async () => {
    const repo = new InMemoryTransactionRepository();
    const clock = new FixedClock(new Date("2027-01-10T10:00:00.000Z"));
    const useCase = new ListTransactionsUseCase(repo, clock);

    // With startDay = 25, current financial month 2027-01 is [2026-12-25, 2027-01-25)
    repo.seed(
      buildTransaction({
        id: "tx-current",
        userId: "user-1",
        name: "January Coffee",
        date: new Date("2026-12-28T10:00:00.000Z"),
        amountCents: -4500,
      }),
      buildTransaction({
        id: "tx-prev",
        userId: "user-1",
        name: "December Groceries",
        date: new Date("2026-12-10T10:00:00.000Z"),
        amountCents: -12000,
      }),
    );

    const current = await useCase.execute({
      userId: "user-1",
      financialMonthStartDay: 25,
    });
    expect(current.items.map((t) => t.id)).toEqual(["tx-current"]);
    expect(current.monthNavigation?.activeMonthKey).toBe("2027-01");
    expect(current.monthNavigation?.isCurrentMonth).toBe(true);
    expect(current.monthNavigation?.isAllTime).toBe(false);

    const prev = await useCase.execute({
      userId: "user-1",
      month: "2026-12",
      financialMonthStartDay: 25,
    });
    expect(prev.items.map((t) => t.id)).toEqual(["tx-prev"]);
    expect(prev.monthNavigation?.activeMonthKey).toBe("2026-12");
    expect(prev.monthNavigation?.isCurrentMonth).toBe(false);

    const all = await useCase.execute({
      userId: "user-1",
      month: "all",
      financialMonthStartDay: 25,
    });
    expect(all.items).toHaveLength(2);
    expect(all.monthNavigation?.isAllTime).toBe(true);
  });
});
