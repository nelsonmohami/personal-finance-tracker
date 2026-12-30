import { describe, expect, it } from "vitest";
import { Money, NotFoundError, ValidationError } from "@/shared/domain";
import { FixedClock, InMemoryUnitOfWork } from "@/shared/tests/fakes";
import {
  AccountBalance,
  InsufficientFundsError,
} from "@/features/balance/domain";
import { InMemoryAccountBalanceRepository } from "@/features/balance/tests/fakes";
import {
  CreateTransactionUseCase,
  DeleteTransactionUseCase,
  UpdateTransactionUseCase,
} from "@/features/transactions/application";
import { InMemoryTransactionRepository } from "@/features/transactions/tests/fakes";

function createSetup(initialBalance = { current: 100000, income: 100000, expenses: 0 }) {
  const clock = new FixedClock(new Date("2026-03-10T10:00:00.000Z"));
  const unitOfWork = new InMemoryUnitOfWork();
  const transactionRepo = new InMemoryTransactionRepository();
  const balanceRepo = new InMemoryAccountBalanceRepository();

  balanceRepo.seed(
    AccountBalance.create({
      id: "bal-user-1",
      userId: "user-1",
      current: Money.fromCents(initialBalance.current),
      income: Money.fromCents(initialBalance.income),
      expenses: Money.fromCents(initialBalance.expenses),
      updatedAt: new Date("2026-03-01T00:00:00.000Z"),
    }),
  );

  const createUseCase = new CreateTransactionUseCase(
    transactionRepo,
    balanceRepo,
    unitOfWork,
    clock,
  );
  const updateUseCase = new UpdateTransactionUseCase(
    transactionRepo,
    balanceRepo,
    unitOfWork,
    clock,
  );
  const deleteUseCase = new DeleteTransactionUseCase(
    transactionRepo,
    balanceRepo,
    unitOfWork,
    clock,
  );

  return {
    clock,
    unitOfWork,
    transactionRepo,
    balanceRepo,
    createUseCase,
    updateUseCase,
    deleteUseCase,
  };
}

describe("Transaction mutation use cases", () => {
  it("creates an expense transaction and atomically debits balance and increments expenses", async () => {
    const { createUseCase, transactionRepo, balanceRepo, unitOfWork } =
      createSetup();

    const created = await createUseCase.execute({
      userId: "user-1",
      name: "Checkers Groceries",
      category: "Groceries",
      type: "expense",
      amountDecimal: "250.50",
      dateIso: "2026-03-09",
      recurring: false,
      currencyCode: "ZAR",
    });

    expect(created.name).toBe("Checkers Groceries");
    expect(created.category).toBe("Groceries");
    expect(created.amountCents).toBe(-25050);
    expect(created.formattedAmount).toBe("-R250.50");
    expect(created.isCredit).toBe(false);
    expect(created.recurring).toBe(false);
    expect(unitOfWork.committedCount).toBe(1);

    const savedTx = await transactionRepo.findById(created.id, "user-1");
    expect(savedTx).not.toBeNull();

    const balance = await balanceRepo.findByUserId("user-1");
    expect(balance?.current.cents).toBe(74950);
    expect(balance?.income.cents).toBe(100000);
    expect(balance?.expenses.cents).toBe(25050);
  });

  it("creates an income transaction and atomically credits balance and increments income", async () => {
    const { createUseCase, balanceRepo } = createSetup({
      current: 0,
      income: 0,
      expenses: 0,
    });

    const created = await createUseCase.execute({
      userId: "user-1",
      name: "Monthly Salary",
      category: "General",
      type: "income",
      amountDecimal: "15000.00",
      dateIso: "2026-03-01",
      recurring: true,
      currencyCode: "ZAR",
    });

    expect(created.amountCents).toBe(1500000);
    expect(created.formattedAmount).toBe("+R15,000.00");
    expect(created.isCredit).toBe(true);
    expect(created.recurring).toBe(true);

    const balance = await balanceRepo.findByUserId("user-1");
    expect(balance?.current.cents).toBe(1500000);
    expect(balance?.income.cents).toBe(1500000);
    expect(balance?.expenses.cents).toBe(0);
  });

  it("rejects expense exceeding available balance with InsufficientFundsError and rolls back", async () => {
    const { createUseCase, balanceRepo, unitOfWork } = createSetup({
      current: 5000,
      income: 5000,
      expenses: 0,
    });

    await expect(
      createUseCase.execute({
        userId: "user-1",
        name: "Rent",
        category: "Bills",
        type: "expense",
        amountDecimal: "60.00",
        dateIso: "2026-03-09",
        recurring: true,
      }),
    ).rejects.toThrow(InsufficientFundsError);

    expect(unitOfWork.rolledBackCount).toBe(1);
    const balance = await balanceRepo.findByUserId("user-1");
    expect(balance?.current.cents).toBe(5000);
  });

  it("rejects invalid transaction fields with ValidationError", async () => {
    const { createUseCase } = createSetup();

    await expect(
      createUseCase.execute({
        userId: "user-1",
        name: "   ",
        category: "Groceries",
        type: "expense",
        amountDecimal: "10.00",
        dateIso: "2026-03-09",
        recurring: false,
      }),
    ).rejects.toThrow(ValidationError);

    await expect(
      createUseCase.execute({
        userId: "user-1",
        name: "Coffee",
        category: "Dining Out",
        type: "expense",
        amountDecimal: "0",
        dateIso: "2026-03-09",
        recurring: false,
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("updates a transaction and synchronizes net balance delta", async () => {
    const { createUseCase, updateUseCase, balanceRepo } = createSetup({
      current: 50000,
      income: 50000,
      expenses: 0,
    });

    const created = await createUseCase.execute({
      userId: "user-1",
      name: "Fiber Internet",
      category: "Bills",
      type: "expense",
      amountDecimal: "100.00",
      dateIso: "2026-03-05",
      recurring: true,
    });

    const updated = await updateUseCase.execute({
      id: created.id,
      userId: "user-1",
      name: "Fiber Internet Pro",
      category: "Bills",
      type: "expense",
      amountDecimal: "150.00",
      dateIso: "2026-03-06",
      recurring: true,
      currencyCode: "ZAR",
    });

    expect(updated.name).toBe("Fiber Internet Pro");
    expect(updated.amountCents).toBe(-15000);

    const balance = await balanceRepo.findByUserId("user-1");
    expect(balance?.current.cents).toBe(35000);
    expect(balance?.expenses.cents).toBe(15000);
  });

  it("deletes a transaction and reverts its balance impact atomically", async () => {
    const { createUseCase, deleteUseCase, transactionRepo, balanceRepo } =
      createSetup({
        current: 50000,
        income: 50000,
        expenses: 0,
      });

    const created = await createUseCase.execute({
      userId: "user-1",
      name: "Dinner",
      category: "Dining Out",
      type: "expense",
      amountDecimal: "120.00",
      dateIso: "2026-03-08",
      recurring: false,
    });

    await deleteUseCase.execute({ id: created.id, userId: "user-1" });

    expect(await transactionRepo.findById(created.id, "user-1")).toBeNull();
    const balance = await balanceRepo.findByUserId("user-1");
    expect(balance?.current.cents).toBe(50000);
    expect(balance?.expenses.cents).toBe(0);
  });

  it("enforces cross-user isolation on update and delete", async () => {
    const { createUseCase, updateUseCase, deleteUseCase } = createSetup();

    const created = await createUseCase.execute({
      userId: "user-1",
      name: "Private Expense",
      category: "General",
      type: "expense",
      amountDecimal: "25.00",
      dateIso: "2026-03-08",
      recurring: false,
    });

    await expect(
      updateUseCase.execute({
        id: created.id,
        userId: "other-user",
        name: "Hacked",
        category: "General",
        type: "expense",
        amountDecimal: "1.00",
        dateIso: "2026-03-08",
        recurring: false,
      }),
    ).rejects.toThrow(NotFoundError);

    await expect(
      deleteUseCase.execute({ id: created.id, userId: "other-user" }),
    ).rejects.toThrow(NotFoundError);
  });
});
