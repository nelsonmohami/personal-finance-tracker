import { eq } from "drizzle-orm";
import type { TransactionContext } from "@/shared/domain";
import type { Database } from "@/infrastructure/db/client";
import { accountBalances } from "@/infrastructure/db/schema";
import { resolveDbClient } from "@/infrastructure/db/unit-of-work";
import type {
  AccountBalance,
  AccountBalanceRepository,
} from "@/features/balance/domain";
import { AccountBalanceMapper } from "./mappers/account-balance.mapper";

export class DrizzleAccountBalanceRepository
  implements AccountBalanceRepository
{
  constructor(private readonly db: Database) {}

  async findByUserId(
    userId: string,
    tx?: TransactionContext,
  ): Promise<AccountBalance | null> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .select()
      .from(accountBalances)
      .where(eq(accountBalances.userId, userId))
      .limit(1);

    const row = rows[0];
    return row ? AccountBalanceMapper.toDomain(row) : null;
  }

  async save(
    balance: AccountBalance,
    tx?: TransactionContext,
  ): Promise<void> {
    const executor = resolveDbClient(this.db, tx);
    const persistence = AccountBalanceMapper.toPersistence(balance);

    await executor
      .insert(accountBalances)
      .values(persistence)
      .onConflictDoUpdate({
        target: accountBalances.userId,
        set: {
          currentCents: persistence.currentCents,
          incomeCents: persistence.incomeCents,
          expensesCents: persistence.expensesCents,
          updatedAt: persistence.updatedAt,
        },
      });
  }
}
