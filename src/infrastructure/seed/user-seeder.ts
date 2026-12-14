import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type {
  TransactionContext,
  UnitOfWork,
} from "@/shared/application/ports/unit-of-work";
import type { UserSeederPort } from "@/shared/application/ports/user-seeder.port";
import type { Database } from "@/infrastructure/db/client";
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
  STARTER_TRANSACTIONS,
} from "./starter-dataset";

export class DrizzleUserSeeder implements UserSeederPort {
  constructor(
    private readonly db: Database,
    private readonly unitOfWork: UnitOfWork,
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

    await executor.insert(transactions).values(
      STARTER_TRANSACTIONS.map((transaction) => ({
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
