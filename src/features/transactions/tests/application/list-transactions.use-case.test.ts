import { beforeEach, describe, expect, it } from "vitest";
import { ValidationError } from "@/shared/domain";
import {
  ALL_TRANSACTIONS_CATEGORY,
  ListTransactionsUseCase,
  TRANSACTIONS_PAGE_SIZE,
} from "@/features/transactions/application";
import {
  buildTransaction,
  InMemoryTransactionRepository,
  resetTransactionBuilderSequence,
} from "@/features/transactions/tests/fakes";

describe("ListTransactionsUseCase", () => {
  let repo: InMemoryTransactionRepository;
  let useCase: ListTransactionsUseCase;

  beforeEach(() => {
    resetTransactionBuilderSequence();
    repo = new InMemoryTransactionRepository();
    useCase = new ListTransactionsUseCase(repo);
  });

  it("paginates strictly at PAGE_SIZE = 10 and clamps out-of-range pages", async () => {
    for (let i = 1; i <= 23; i += 1) {
      const day = String(i).padStart(2, "0");
      repo.seed(
        buildTransaction({
          id: `tx-${i}`,
          userId: "user-1",
          name: `Merchant ${i}`,
          date: `2024-08-${day}T12:00:00.000Z`,
          amountCents: -1000 * i,
        }),
      );
    }

    const page1 = await useCase.execute({ userId: "user-1" });
    expect(TRANSACTIONS_PAGE_SIZE).toBe(10);
    expect(page1.items).toHaveLength(10);
    expect(page1.items[0]?.id).toBe("tx-23");
    expect(page1.pagination.page).toBe(1);
    expect(page1.pagination.totalPages).toBe(3);
    expect(page1.pagination.totalItems).toBe(23);
    expect(page1.pagination.hasPrevious).toBe(false);
    expect(page1.pagination.hasNext).toBe(true);

    const clampedHigh = await useCase.execute({ userId: "user-1", page: 99 });
    expect(clampedHigh.pagination.page).toBe(3);
    expect(clampedHigh.items).toHaveLength(3);
    expect(clampedHigh.pagination.hasPrevious).toBe(true);
    expect(clampedHigh.pagination.hasNext).toBe(false);

    const clampedLow = await useCase.execute({ userId: "user-1", page: 0 });
    expect(clampedLow.pagination.page).toBe(1);
  });

  it("filters by case-insensitive vendor name and currency-formatted amount", async () => {
    repo.seed(
      buildTransaction({
        id: "tx-emma",
        userId: "user-1",
        name: "Emma Richardson",
        category: "General",
        amountCents: 7550,
      }),
      buildTransaction({
        id: "tx-bistro",
        userId: "user-1",
        name: "Savory Bites Bistro",
        category: "Dining Out",
        amountCents: -5550,
      }),
      buildTransaction({
        id: "tx-payroll",
        userId: "user-1",
        name: "Acme Corp Payroll",
        category: "General",
        amountCents: 381425,
      }),
    );

    const byName = await useCase.execute({
      userId: "user-1",
      search: "  emma ",
    });
    expect(byName.items.map((t) => t.id)).toEqual(["tx-emma"]);
    expect(byName.items[0]?.formattedAmount).toBe("+R75.50");
    expect(byName.items[0]?.isCredit).toBe(true);

    const byCurrencyAmount = await useCase.execute({
      userId: "user-1",
      search: "$3,814.25",
      currencyCode: "USD",
    });
    expect(byCurrencyAmount.items.map((t) => t.id)).toEqual(["tx-payroll"]);
    expect(byCurrencyAmount.items[0]?.formattedAmount).toBe("+$3,814.25");

    const byPlainAmount = await useCase.execute({
      userId: "user-1",
      search: "55.50",
    });
    expect(byPlainAmount.items.map((t) => t.id)).toEqual(["tx-bistro"]);
    expect(byPlainAmount.items[0]?.formattedAmount).toBe("-R55.50");
    expect(byPlainAmount.items[0]?.isCredit).toBe(false);
  });

  it("filters by canonical category and supports All Transactions default", async () => {
    repo.seed(
      buildTransaction({ id: "tx-1", category: "Dining Out" }),
      buildTransaction({ id: "tx-2", category: "Groceries" }),
      buildTransaction({ id: "tx-3", category: "Dining Out" }),
    );

    const dining = await useCase.execute({
      userId: "user-1",
      category: "Dining Out",
    });
    expect(dining.items.map((t) => t.id)).toEqual(["tx-1", "tx-3"]);
    expect(dining.appliedFilters.category).toBe("Dining Out");

    const all = await useCase.execute({
      userId: "user-1",
      category: ALL_TRANSACTIONS_CATEGORY,
    });
    expect(all.items).toHaveLength(3);
    expect(all.appliedFilters.category).toBe("All Transactions");
  });

  it("supports all 6 canonical sort options deterministically", async () => {
    repo.seed(
      buildTransaction({
        id: "tx-b",
        name: "Beta Cafe",
        date: "2024-08-10T10:00:00.000Z",
        amountCents: -2000,
      }),
      buildTransaction({
        id: "tx-a",
        name: "Alpha Market",
        date: "2024-08-15T10:00:00.000Z",
        amountCents: 15000,
      }),
      buildTransaction({
        id: "tx-c",
        name: "Cedar Utilities",
        date: "2024-08-05T10:00:00.000Z",
        amountCents: -8000,
      }),
    );

    expect(
      (await useCase.execute({ userId: "user-1", sort: "latest" })).items.map(
        (t) => t.id,
      ),
    ).toEqual(["tx-a", "tx-b", "tx-c"]);

    expect(
      (await useCase.execute({ userId: "user-1", sort: "oldest" })).items.map(
        (t) => t.id,
      ),
    ).toEqual(["tx-c", "tx-b", "tx-a"]);

    expect(
      (await useCase.execute({ userId: "user-1", sort: "atoz" })).items.map(
        (t) => t.id,
      ),
    ).toEqual(["tx-a", "tx-b", "tx-c"]);

    expect(
      (await useCase.execute({ userId: "user-1", sort: "ztoa" })).items.map(
        (t) => t.id,
      ),
    ).toEqual(["tx-c", "tx-b", "tx-a"]);

    expect(
      (await useCase.execute({ userId: "user-1", sort: "highest" })).items.map(
        (t) => t.id,
      ),
    ).toEqual(["tx-a", "tx-b", "tx-c"]);

    expect(
      (await useCase.execute({ userId: "user-1", sort: "lowest" })).items.map(
        (t) => t.id,
      ),
    ).toEqual(["tx-c", "tx-b", "tx-a"]);
  });

  it("isolates transactions strictly by userId and returns clean empty state", async () => {
    repo.seed(
      buildTransaction({ id: "tx-u1", userId: "user-1", name: "User One" }),
      buildTransaction({ id: "tx-u2", userId: "user-2", name: "User Two" }),
    );

    const user1 = await useCase.execute({ userId: "user-1" });
    expect(user1.items.map((t) => t.id)).toEqual(["tx-u1"]);

    const empty = await useCase.execute({ userId: "user-3" });
    expect(empty.items).toEqual([]);
    expect(empty.pagination.totalItems).toBe(0);
    expect(empty.pagination.totalPages).toBe(0);
    expect(empty.pagination.page).toBe(1);
  });

  it("rejects empty userId, invalid category, or invalid sort with ValidationError", async () => {
    await expect(useCase.execute({ userId: "  " })).rejects.toThrow(
      ValidationError,
    );
    await expect(
      useCase.execute({ userId: "user-1", category: "InvalidCat" }),
    ).rejects.toThrow(ValidationError);
    await expect(
      useCase.execute({ userId: "user-1", sort: "random" }),
    ).rejects.toThrow(ValidationError);
  });
});
