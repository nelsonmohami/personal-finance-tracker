import { describe, expect, it } from "vitest";
import { Money, NotFoundError } from "@/shared/domain";
import { AccountBalance } from "@/features/balance/domain";
import { GetAccountBalanceUseCase } from "@/features/balance/application";
import { InMemoryAccountBalanceRepository } from "@/features/balance/tests/fakes";

describe("GetAccountBalanceUseCase", () => {
  it("returns the AccountBalanceDto for the requested user", async () => {
    const repo = new InMemoryAccountBalanceRepository();
    const updatedAt = new Date("2024-08-19T14:23:11.000Z");

    repo.seed(
      AccountBalance.create({
        id: "bal-user-1",
        userId: "user-1",
        current: Money.fromCents(483600),
        income: Money.fromCents(381425),
        expenses: Money.fromCents(170050),
        updatedAt,
      }),
    );

    const useCase = new GetAccountBalanceUseCase(repo);
    const result = await useCase.execute("user-1");

    expect(result).toEqual({
      id: "bal-user-1",
      userId: "user-1",
      currentCents: 483600,
      incomeCents: 381425,
      expensesCents: 170050,
      updatedAt,
    });
  });

  it("throws NotFoundError when user has no balance record", async () => {
    const repo = new InMemoryAccountBalanceRepository();
    const useCase = new GetAccountBalanceUseCase(repo);

    await expect(useCase.execute("missing-user")).rejects.toThrow(NotFoundError);
  });

  it("isolates balances strictly by userId", async () => {
    const repo = new InMemoryAccountBalanceRepository();
    repo.seed(
      AccountBalance.create({
        id: "bal-user-a",
        userId: "user-a",
        current: Money.fromCents(100000),
        income: Money.fromCents(200000),
        expenses: Money.fromCents(100000),
        updatedAt: new Date("2024-08-19T14:23:11.000Z"),
      }),
    );

    const useCase = new GetAccountBalanceUseCase(repo);

    await expect(useCase.execute("user-b")).rejects.toThrow(NotFoundError);
  });
});
