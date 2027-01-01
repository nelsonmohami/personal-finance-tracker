import { beforeEach, describe, expect, it } from "vitest";
import { ValidationError } from "@/shared/domain";
import { FixedClock } from "@/shared/tests/fakes";
import { buildStarterTransactions } from "@/infrastructure/seed/starter-dataset";
import {
  buildTransaction,
  InMemoryTransactionRepository,
  resetTransactionBuilderSequence,
} from "@/features/transactions/tests/fakes";
import { ListRecurringBillsUseCase } from "@/features/recurring-bills/application";

describe("ListRecurringBillsUseCase", () => {
  let repo: InMemoryTransactionRepository;
  let clock: FixedClock;
  let useCase: ListRecurringBillsUseCase;

  beforeEach(() => {
    resetTransactionBuilderSequence();
    repo = new InMemoryTransactionRepository();
    clock = new FixedClock(new Date("2026-12-19T12:00:00.000Z"));
    useCase = new ListRecurringBillsUseCase(repo, clock);
  });

  function seedStarterTransactions(userId = "user-1") {
    const starterTxs = buildStarterTransactions(
      new Date("2024-08-19T14:23:11.000Z"),
    );
    repo.seed(
      ...starterTxs.map((tx, index) =>
        buildTransaction({
          id: `starter-${index + 1}`,
          userId,
          avatar: tx.avatar,
          name: tx.name,
          category: tx.category,
          date: tx.date,
          amountCents: tx.amountCents,
          recurring: tx.recurring,
        }),
      ),
    );
  }

  it("computes starter-dataset summary totals using overall latest transaction date (2024-08-19)", async () => {
    seedStarterTransactions("user-1");

    const result = await useCase.execute({ userId: "user-1" });

    expect(result.referenceDateIso).toBe("2024-08-19T14:23:11.000Z");
    expect(result.currencyCode).toBe("ZAR");
    expect(result.bills).toHaveLength(8);
    expect(result.summary).toEqual({
      totalBillsCount: 8,
      totalBillsCents: 38498,
      formattedTotalBills: "R384.98",
      paidCount: 4,
      paidTotalCents: 19000,
      formattedPaidTotal: "R190.00",
      upcomingCount: 4,
      upcomingTotalCents: 19498,
      formattedUpcomingTotal: "R194.98",
      dueSoonCount: 2,
      dueSoonTotalCents: 5998,
      formattedDueSoonTotal: "R59.98",
    });

    // Default sort = latest (dueDay ascending: 2, 5, 11, 15, 21, 23, 28, 29)
    expect(result.bills.map((b) => b.dueDay)).toEqual([
      2, 5, 11, 15, 21, 23, 28, 29,
    ]);
    expect(result.bills[0]?.dueDateLabel).toBe("Monthly - 2nd");
    expect(result.bills[4]?.status).toBe("due-soon");
    expect(result.bills[5]?.status).toBe("due-soon");
    expect(result.bills[6]?.status).toBe("upcoming");
  });

  it("filters table rows by vendor search while preserving full-ledger summary totals", async () => {
    seedStarterTransactions("user-1");

    const result = await useCase.execute({
      userId: "user-1",
      search: "  spark ",
      currencyCode: "USD",
    });

    expect(result.bills.map((b) => b.name)).toEqual([
      "Spark Electric Solutions",
    ]);
    expect(result.bills[0]?.formattedAmount).toBe("$100.00");
    expect(result.summary.totalBillsCount).toBe(8);
    expect(result.summary.formattedTotalBills).toBe("$384.98");
    expect(result.summary.formattedPaidTotal).toBe("$190.00");
    expect(result.summary.formattedUpcomingTotal).toBe("$194.98");
    expect(result.summary.formattedDueSoonTotal).toBe("$59.98");
  });

  it("supports all 6 canonical sort orders deterministically", async () => {
    repo.seed(
      buildTransaction({
        id: "b-1",
        name: "Bravo Fiber",
        date: "2024-08-10T08:00:00.000Z",
        amountCents: -5000,
        recurring: true,
      }),
      buildTransaction({
        id: "b-2",
        name: "Alpha Water",
        date: "2024-08-22T08:00:00.000Z",
        amountCents: -12000,
        recurring: true,
      }),
      buildTransaction({
        id: "b-3",
        name: "Charlie Cloud",
        date: "2024-08-03T08:00:00.000Z",
        amountCents: -1500,
        recurring: true,
      }),
    );

    expect(
      (await useCase.execute({ userId: "user-1", sort: "latest" })).bills.map(
        (b) => b.name,
      ),
    ).toEqual(["Charlie Cloud", "Bravo Fiber", "Alpha Water"]);

    expect(
      (await useCase.execute({ userId: "user-1", sort: "oldest" })).bills.map(
        (b) => b.name,
      ),
    ).toEqual(["Alpha Water", "Bravo Fiber", "Charlie Cloud"]);

    expect(
      (await useCase.execute({ userId: "user-1", sort: "atoz" })).bills.map(
        (b) => b.name,
      ),
    ).toEqual(["Alpha Water", "Bravo Fiber", "Charlie Cloud"]);

    expect(
      (await useCase.execute({ userId: "user-1", sort: "ztoa" })).bills.map(
        (b) => b.name,
      ),
    ).toEqual(["Charlie Cloud", "Bravo Fiber", "Alpha Water"]);

    expect(
      (await useCase.execute({ userId: "user-1", sort: "highest" })).bills.map(
        (b) => b.name,
      ),
    ).toEqual(["Alpha Water", "Bravo Fiber", "Charlie Cloud"]);

    expect(
      (await useCase.execute({ userId: "user-1", sort: "lowest" })).bills.map(
        (b) => b.name,
      ),
    ).toEqual(["Charlie Cloud", "Bravo Fiber", "Alpha Water"]);
  });

  it("falls back to Clock.now() when a user has no transactions and isolates users strictly", async () => {
    repo.seed(
      buildTransaction({
        id: "other-user-bill",
        userId: "user-2",
        name: "Other User Utility",
        date: "2024-08-05T08:00:00.000Z",
        amountCents: -9900,
        recurring: true,
      }),
    );

    const empty = await useCase.execute({ userId: "user-1" });
    expect(empty.referenceDateIso).toBe("2026-12-19T12:00:00.000Z");
    expect(empty.bills).toEqual([]);
    expect(empty.summary.totalBillsCents).toBe(0);
    expect(empty.summary.formattedTotalBills).toBe("R0.00");
    expect(empty.summary.paidCount).toBe(0);
    expect(empty.summary.upcomingCount).toBe(0);
    expect(empty.summary.dueSoonCount).toBe(0);
  });

  it("rejects empty userId or unsupported sort with ValidationError", async () => {
    await expect(useCase.execute({ userId: "  " })).rejects.toThrow(
      ValidationError,
    );
    await expect(
      useCase.execute({ userId: "user-1", sort: "invalid" }),
    ).rejects.toThrow(ValidationError);
  });
});
