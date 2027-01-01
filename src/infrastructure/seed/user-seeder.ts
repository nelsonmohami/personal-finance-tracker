import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type {
  Clock,
  TransactionContext,
  UnitOfWork,
} from "@/shared/application/ports";
import type { UserSeederPort } from "@/shared/application/ports/user-seeder.port";
import type { Database } from "@/infrastructure/db/client";
import { SystemClock } from "@/infrastructure/db/system-clock";
import {
  accountBalances,
  budgets,
  pots,
  transactions,
} from "@/infrastructure/db/schema";
import { resolveDbClient } from "@/infrastructure/db/unit-of-work";
import {
  STARTER_BALANCE,
  STARTER_BUDGETS,
  STARTER_POTS,
  buildStarterTransactions,
} from "./starter-dataset";

export class DrizzleUserSeeder implements UserSeederPort {
  constructor(
    private readonly db: Database,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock = new SystemClock(),
  ) {}

  async seedStarterData(
    userId: string,
    tx?: TransactionContext,
  ): Promise<void> {
    if (!tx) {
      await this.unitOfWork.execute((innerTx) =>
        this.seedWithinTransaction(userId, innerTx),
      );
      return;
    }

    await this.seedWithinTransaction(userId, tx);
  }

  async initializeEmptyAccount(
    userId: string,
    initialBalanceCents = 0,
    tx?: TransactionContext,
  ): Promise<void> {
    const safeBalanceCents = Math.max(0, Math.trunc(initialBalanceCents));
    if (!tx) {
      await this.unitOfWork.execute((innerTx) =>
        this.initializeEmptyWithinTransaction(userId, safeBalanceCents, innerTx),
      );
      return;
    }

    await this.initializeEmptyWithinTransaction(userId, safeBalanceCents, tx);
  }

  async resetAccountData(
    userId: string,
    tx?: TransactionContext,
  ): Promise<void> {
    if (!tx) {
      await this.unitOfWork.execute((innerTx) =>
        this.resetWithinTransaction(userId, innerTx),
      );
      return;
    }

    await this.resetWithinTransaction(userId, tx);
  }

  private async initializeEmptyWithinTransaction(
    userId: string,
    initialBalanceCents: number,
    tx: TransactionContext,
  ): Promise<void> {
    const executor = resolveDbClient(this.db, tx);

    const existingBalance = await executor
      .select({ id: accountBalances.id })
      .from(accountBalances)
      .where(eq(accountBalances.userId, userId))
      .limit(1);

    if (existingBalance.length > 0) {
      return;
    }

    await executor
      .insert(accountBalances)
      .values({
        id: randomUUID(),
        userId,
        currentCents: initialBalanceCents,
        incomeCents: 0,
        expensesCents: 0,
      })
      .onConflictDoNothing({ target: accountBalances.userId });
  }

  private async resetWithinTransaction(
    userId: string,
    tx: TransactionContext,
  ): Promise<void> {
    const executor = resolveDbClient(this.db, tx);

    await executor
      .delete(transactions)
      .where(eq(transactions.userId, userId));
    await executor.delete(budgets).where(eq(budgets.userId, userId));
    await executor.delete(pots).where(eq(pots.userId, userId));

    await executor
      .insert(accountBalances)
      .values({
        id: randomUUID(),
        userId,
        currentCents: 0,
        incomeCents: 0,
        expensesCents: 0,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: accountBalances.userId,
        set: {
          currentCents: 0,
          incomeCents: 0,
          expensesCents: 0,
          updatedAt: new Date(),
        },
      });
  }

  private async seedWithinTransaction(
    userId: string,
    tx: TransactionContext,
  ): Promise<void> {
    const executor = resolveDbClient(this.db, tx);

    const existingBalance = await executor
      .select({ id: accountBalances.id })
      .from(accountBalances)
      .where(eq(accountBalances.userId, userId))
      .limit(1);

    if (existingBalance.length > 0) {
      return;
    }

    await executor.insert(accountBalances).values({
      id: randomUUID(),
      userId,
      currentCents: STARTER_BALANCE.currentCents,
      incomeCents: STARTER_BALANCE.incomeCents,
      expensesCents: STARTER_BALANCE.expensesCents,
    });

    await executor.insert(budgets).values(
      STARTER_BUDGETS.map((budget) => ({
        id: randomUUID(),
        userId,
        category: budget.category,
        maximumCents: budget.maximumCents,
        theme: budget.theme,
      })),
    );

    await executor.insert(pots).values(
      STARTER_POTS.map((pot) => ({
        id: randomUUID(),
        userId,
        name: pot.name,
        targetCents: pot.targetCents,
        totalCents: pot.totalCents,
        theme: pot.theme,
      })),
    );

    const starterTransactions = buildStarterTransactions(this.clock.now());
    await executor.insert(transactions).values(
      starterTransactions.map((transaction) => ({
        id: randomUUID(),
        userId,
        avatar: transaction.avatar,
        name: transaction.name,
        category: transaction.category,
        date: transaction.date,
        amountCents: transaction.amountCents,
        recurring: transaction.recurring,
      })),
    );
  }
}
