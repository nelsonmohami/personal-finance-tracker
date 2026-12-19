import { beforeEach, describe, expect, it } from "vitest";
import { Money, NotFoundError, ThemeColor } from "@/shared/domain";
import { FixedClock, InMemoryUnitOfWork } from "@/shared/tests/fakes";
import {
  AccountBalance,
  InsufficientFundsError,
} from "@/features/balance/domain";
import { InMemoryAccountBalanceRepository } from "@/features/balance/tests/fakes";
import { InsufficientPotFundsError, Pot } from "@/features/pots/domain";
import {
  DeletePotUseCase,
  DepositToPotUseCase,
  WithdrawFromPotUseCase,
} from "@/features/pots/application";
import { InMemoryPotRepository } from "@/features/pots/tests/fakes";

describe("Pot Transfer & Refund-on-Delete Use Cases", () => {
  let potRepo: InMemoryPotRepository;
  let balanceRepo: InMemoryAccountBalanceRepository;
  let uow: InMemoryUnitOfWork;
  let clock: FixedClock;
  let depositToPot: DepositToPotUseCase;
  let withdrawFromPot: WithdrawFromPotUseCase;
  let deletePot: DeletePotUseCase;

  const now = new Date("2024-08-19T14:23:11.000Z");

  beforeEach(() => {
    potRepo = new InMemoryPotRepository();
    balanceRepo = new InMemoryAccountBalanceRepository();
    uow = new InMemoryUnitOfWork();
    clock = new FixedClock(now);
    depositToPot = new DepositToPotUseCase(potRepo, balanceRepo, uow, clock);
    withdrawFromPot = new WithdrawFromPotUseCase(
      potRepo,
      balanceRepo,
      uow,
      clock,
    );
    deletePot = new DeletePotUseCase(potRepo, balanceRepo, uow, clock);

    balanceRepo.seed(
      AccountBalance.create({
        id: "bal-1",
        userId: "user-1",
        current: Money.fromCents(100000),
        income: Money.fromCents(200000),
        expenses: Money.fromCents(100000),
        updatedAt: now,
      }),
    );

    potRepo.seed(
      Pot.reconstitute({
        id: "pot-1",
        userId: "user-1",
        name: "Savings",
        target: Money.fromCents(200000),
        total: Money.fromCents(30000),
        theme: ThemeColor.fromHex("#277c78"),
        createdAt: now,
        updatedAt: now,
      }),
    );
  });

  it("atomically debits AccountBalance and deposits to Pot", async () => {
    const updated = await depositToPot.execute({
      id: "pot-1",
      userId: "user-1",
      amountDecimal: "250.00",
    });

    expect(updated.totalCents).toBe(55000);
    const balance = await balanceRepo.findByUserId("user-1");
    expect(balance?.current.cents).toBe(75000);
    expect(uow.committedCount).toBe(1);
  });

  it("rejects deposit exceeding AccountBalance with InsufficientFundsError", async () => {
    await expect(
      depositToPot.execute({
        id: "pot-1",
        userId: "user-1",
        amountDecimal: "1000.01",
      }),
    ).rejects.toThrow(InsufficientFundsError);

    expect((await potRepo.findById("pot-1", "user-1"))?.total.cents).toBe(30000);
    expect((await balanceRepo.findByUserId("user-1"))?.current.cents).toBe(
      100000,
    );
  });

  it("atomically withdraws from Pot and credits AccountBalance", async () => {
    const updated = await withdrawFromPot.execute({
      id: "pot-1",
      userId: "user-1",
      amountDecimal: "100.00",
    });

    expect(updated.totalCents).toBe(20000);
    expect((await balanceRepo.findByUserId("user-1"))?.current.cents).toBe(
      110000,
    );
  });

  it("rejects withdrawal exceeding pot total with InsufficientPotFundsError", async () => {
    await expect(
      withdrawFromPot.execute({
        id: "pot-1",
        userId: "user-1",
        amountDecimal: "300.01",
      }),
    ).rejects.toThrow(InsufficientPotFundsError);

    expect((await potRepo.findById("pot-1", "user-1"))?.total.cents).toBe(30000);
    expect((await balanceRepo.findByUserId("user-1"))?.current.cents).toBe(
      100000,
    );
  });

  it("refunds pot.total to AccountBalance when deleting a pot with saved funds", async () => {
    await deletePot.execute({ id: "pot-1", userId: "user-1" });

    expect(await potRepo.findById("pot-1", "user-1")).toBeNull();
    expect((await balanceRepo.findByUserId("user-1"))?.current.cents).toBe(
      130000,
    );
  });

  it("enforces cross-user isolation on transfers and deletion", async () => {
    await expect(
      depositToPot.execute({
        id: "pot-1",
        userId: "user-2",
        amountDecimal: "10",
      }),
    ).rejects.toThrow(NotFoundError);

    await expect(
      deletePot.execute({ id: "pot-1", userId: "user-2" }),
    ).rejects.toThrow(NotFoundError);
  });
});
