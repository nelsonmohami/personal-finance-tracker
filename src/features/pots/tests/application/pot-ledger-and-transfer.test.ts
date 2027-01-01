import { describe, expect, it } from "vitest";
import {
  Money,
  ThemeColor,
  TransactionCategory,
  ValidationError,
} from "@/shared/domain";
import { FixedClock, InMemoryUnitOfWork } from "@/shared/tests/fakes";
import { AccountBalance } from "@/features/balance/domain";
import { InMemoryAccountBalanceRepository } from "@/features/balance/tests/fakes";
import { InMemoryTransactionRepository } from "@/features/transactions/tests/fakes";
import { InsufficientPotFundsError, Pot } from "@/features/pots/domain";
import {
  DepositToPotUseCase,
  TransferBetweenPotsUseCase,
  WithdrawFromPotUseCase,
} from "@/features/pots/application";
import { InMemoryPotRepository } from "../fakes";

describe("Pot ledger recording and pot-to-pot transfers", () => {
  const now = new Date("2027-01-10T10:00:00.000Z");

  async function setup() {
    const potRepo = new InMemoryPotRepository();
    const balanceRepo = new InMemoryAccountBalanceRepository();
    const txRepo = new InMemoryTransactionRepository();
    const uow = new InMemoryUnitOfWork();
    const clock = new FixedClock(now);

    await balanceRepo.save(
      AccountBalance.create({
        id: "bal-1",
        userId: "user-1",
        current: Money.fromCents(100000),
        income: Money.fromCents(100000),
        expenses: Money.zero(),
        updatedAt: now,
      }),
    );

    await potRepo.save(
      Pot.reconstitute({
        id: "pot-1",
        userId: "user-1",
        name: "Savings",
        target: Money.fromCents(200000),
        total: Money.fromCents(50000),
        theme: ThemeColor.fromHex("#277c78"),
        createdAt: now,
        updatedAt: now,
      }),
    );

    await potRepo.save(
      Pot.reconstitute({
        id: "pot-2",
        userId: "user-1",
        name: "Holiday",
        target: Money.fromCents(100000),
        total: Money.fromCents(10000),
        theme: ThemeColor.fromHex("#826cb0"),
        createdAt: now,
        updatedAt: now,
      }),
    );

    return {
      potRepo,
      balanceRepo,
      txRepo,
      deposit: new DepositToPotUseCase(potRepo, balanceRepo, uow, clock, txRepo),
      withdraw: new WithdrawFromPotUseCase(potRepo, balanceRepo, uow, clock, txRepo),
      transfer: new TransferBetweenPotsUseCase(potRepo, txRepo, uow, clock),
    };
  }

  it("records a Pots transaction on deposit and withdrawal", async () => {
    const { deposit, withdraw, txRepo } = await setup();

    await deposit.execute({
      id: "pot-1",
      userId: "user-1",
      amountDecimal: "150.00",
    });

    await withdraw.execute({
      id: "pot-1",
      userId: "user-1",
      amountDecimal: "50.00",
    });

    const recorded = await txRepo.findByUserIdAndCategories("user-1", [
      TransactionCategory.create("Pots"),
    ]);
    expect(recorded).toHaveLength(2);
    expect(recorded.map((t) => ({ name: t.name, cents: t.amount.cents }))).toEqual(
      expect.arrayContaining([
        { name: "Transfer to Savings", cents: -15000 },
        { name: "Withdrawal from Savings", cents: 5000 },
      ]),
    );
  });

  it("transfers between two pots atomically, leaves AccountBalance unchanged, and records a Pots transaction", async () => {
    const { transfer, potRepo, balanceRepo, txRepo } = await setup();

    const result = await transfer.execute({
      sourcePotId: "pot-1",
      destinationPotId: "pot-2",
      userId: "user-1",
      amountDecimal: "200.00",
    });

    expect(result.sourcePot.totalCents).toBe(30000);
    expect(result.destinationPot.totalCents).toBe(30000);

    const balance = await balanceRepo.findByUserId("user-1");
    expect(balance?.current.cents).toBe(100000);

    const source = await potRepo.findById("pot-1", "user-1");
    const dest = await potRepo.findById("pot-2", "user-1");
    expect(source?.total.cents).toBe(30000);
    expect(dest?.total.cents).toBe(30000);

    const recorded = await txRepo.findByUserIdAndCategories("user-1", [
      TransactionCategory.create("Pots"),
    ]);
    expect(recorded).toHaveLength(1);
    expect(recorded[0]?.name).toBe("Pot Transfer: Savings → Holiday");
    expect(recorded[0]?.amount.cents).toBe(-20000);
  });

  it("rejects transferring to the same pot or exceeding source pot balance", async () => {
    const { transfer } = await setup();

    await expect(
      transfer.execute({
        sourcePotId: "pot-1",
        destinationPotId: "pot-1",
        userId: "user-1",
        amountDecimal: "50.00",
      }),
    ).rejects.toThrow(ValidationError);

    await expect(
      transfer.execute({
        sourcePotId: "pot-1",
        destinationPotId: "pot-2",
        userId: "user-1",
        amountDecimal: "600.00",
      }),
    ).rejects.toThrow(InsufficientPotFundsError);
  });
});
