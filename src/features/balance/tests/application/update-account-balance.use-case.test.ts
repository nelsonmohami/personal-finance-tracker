import { describe, expect, it } from "vitest";
import { Money, NotFoundError, ValidationError } from "@/shared/domain";
import { FixedClock } from "@/shared/tests/fakes";
import { AccountBalance } from "@/features/balance/domain";
import { UpdateAccountBalanceUseCase } from "@/features/balance/application";
import { InMemoryAccountBalanceRepository } from "@/features/balance/tests/fakes";

describe("UpdateAccountBalanceUseCase", () => {
  it("updates current, income, and expenses and persists them", async () => {
    const repo = new InMemoryAccountBalanceRepository();
    const initialDate = new Date("2024-08-19T14:23:11.000Z");
    const nextDate = new Date("2024-08-25T10:00:00.000Z");
    const clock = new FixedClock(nextDate);

    repo.seed(
      AccountBalance.create({
        id: "bal-1",
        userId: "user-1",
        current: Money.fromCents(0),
        income: Money.fromCents(0),
        expenses: Money.fromCents(0),
        updatedAt: initialDate,
      }),
    );

    const useCase = new UpdateAccountBalanceUseCase(repo, clock);
    const result = await useCase.execute({
      userId: "user-1",
      currentDecimal: "12500.50",
      incomeDecimal: "25000.00",
      expensesDecimal: "12499.50",
    });

    expect(result).toEqual({
      id: "bal-1",
      userId: "user-1",
      currentCents: 1250050,
      incomeCents: 2500000,
      expensesCents: 1249950,
      updatedAt: nextDate,
    });

    const saved = await repo.findByUserId("user-1");
    expect(saved?.current.cents).toBe(1250050);
    expect(saved?.income.cents).toBe(2500000);
    expect(saved?.expenses.cents).toBe(1249950);
  });

  it("throws ValidationError with fieldErrors for negative or invalid inputs", async () => {
    const repo = new InMemoryAccountBalanceRepository();
    const clock = new FixedClock(new Date("2024-08-25T10:00:00.000Z"));
    const useCase = new UpdateAccountBalanceUseCase(repo, clock);

    let caught: unknown;
    try {
      await useCase.execute({
        userId: "user-1",
        currentDecimal: "-50",
        incomeDecimal: "abc",
        expensesDecimal: "10.123",
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ValidationError);
    const err = caught as ValidationError;
    expect(err.fieldErrors?.current).toBeDefined();
    expect(err.fieldErrors?.income).toBeDefined();
    expect(err.fieldErrors?.expenses).toBeDefined();
  });

  it("throws NotFoundError when account balance does not exist", async () => {
    const repo = new InMemoryAccountBalanceRepository();
    const clock = new FixedClock(new Date("2024-08-25T10:00:00.000Z"));
    const useCase = new UpdateAccountBalanceUseCase(repo, clock);

    await expect(
      useCase.execute({
        userId: "missing-user",
        currentDecimal: "100.00",
      }),
    ).rejects.toThrow(NotFoundError);
  });
});
