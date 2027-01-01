import { describe, expect, it } from "vitest";
import {
  Money,
  ThemeColor,
  TransactionCategory,
  ValidationError,
} from "@/shared/domain";
import { FixedClock, InMemoryUnitOfWork } from "@/shared/tests/fakes";
import { InMemoryAccountBalanceRepository } from "@/features/balance/tests/fakes";
import { Pot } from "@/features/pots/domain";
import { InMemoryPotRepository } from "@/features/pots/tests/fakes";
import { ImportTransactionsUseCase } from "@/features/transactions/application";
import {
  InMemoryTransactionRepository,
  buildTransaction,
} from "../fakes";

describe("ImportTransactionsUseCase Pots category sync", () => {
  const now = new Date("2027-01-15T10:00:00.000Z");

  async function setup() {
    const txRepo = new InMemoryTransactionRepository();
    const balanceRepo = new InMemoryAccountBalanceRepository();
    const potRepo = new InMemoryPotRepository();
    const uow = new InMemoryUnitOfWork();
    const clock = new FixedClock(now);

    await potRepo.save(
      Pot.reconstitute({
        id: "pot-holiday",
        userId: "user-1",
        name: "Holiday",
        target: Money.fromCents(200000),
        total: Money.fromCents(20000),
        theme: ThemeColor.fromHex("#826cb0"),
        createdAt: now,
        updatedAt: now,
      }),
    );

    const useCase = new ImportTransactionsUseCase(
      txRepo,
      balanceRepo,
      uow,
      clock,
      potRepo,
    );

    return { txRepo, potRepo, useCase };
  }

  it("rejects unconfirmed Pots rows server-side with ValidationError", async () => {
    const { useCase } = await setup();

    await expect(
      useCase.execute({
        userId: "user-1",
        source: "csv_import",
        balanceMode: "none",
        rows: [
          {
            dateYmd: "2027-01-10",
            name: "Transfer to Holiday",
            category: "Pots",
            amountCents: -50000,
            recurring: false,
            potId: "pot-holiday",
            potSyncConfirmed: false,
          },
        ],
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("imports confirmed Pots row and atomically updates the matched pot total", async () => {
    const { useCase, potRepo, txRepo } = await setup();

    const result = await useCase.execute({
      userId: "user-1",
      source: "pdf_import",
      balanceMode: "none",
      rows: [
        {
          dateYmd: "2027-01-10",
          name: "Transfer to Holiday",
          category: "Pots",
          amountCents: -50000,
          recurring: false,
          potId: "pot-holiday",
          potSyncConfirmed: true,
        },
      ],
    });

    expect(result).toEqual({ importedCount: 1, skippedCount: 0 });
    const pot = await potRepo.findById("pot-holiday", "user-1");
    expect(pot?.total.cents).toBe(70000);

    const saved = await txRepo.findByUserIdAndCategories("user-1", [
      TransactionCategory.create("Pots"),
    ]);
    expect(saved).toHaveLength(1);
  });

  it("skips a confirmed Pots statement row if an identical manual Pots transaction was already recorded that day", async () => {
    const { useCase, potRepo, txRepo } = await setup();

    txRepo.seed(
      buildTransaction({
        id: "manual-pot-1",
        userId: "user-1",
        name: "Transfer to Holiday",
        category: "Pots",
        date: new Date("2027-01-10T09:15:00.000Z"),
        amountCents: -50000,
      }),
    );

    const result = await useCase.execute({
      userId: "user-1",
      source: "csv_import",
      balanceMode: "none",
      rows: [
        {
          dateYmd: "2027-01-10",
          name: "FNB TRANSFER HOLIDAY",
          category: "Pots",
          amountCents: -50000,
          recurring: false,
          potId: "pot-holiday",
          potSyncConfirmed: true,
        },
      ],
    });

    expect(result).toEqual({ importedCount: 0, skippedCount: 1 });
    const pot = await potRepo.findById("pot-holiday", "user-1");
    expect(pot?.total.cents).toBe(20000); // Unchanged!
  });
});
