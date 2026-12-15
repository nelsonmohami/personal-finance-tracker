import { Money } from "@/shared/domain";
import { accountBalances } from "@/infrastructure/db/schema";
import { AccountBalance } from "@/features/balance/domain";

export type AccountBalanceRow = typeof accountBalances.$inferSelect;
export type AccountBalanceInsertRow = typeof accountBalances.$inferInsert;

export class AccountBalanceMapper {
  static toDomain(row: AccountBalanceRow): AccountBalance {
    return AccountBalance.reconstitute({
      id: row.id,
      userId: row.userId,
      current: Money.fromCents(row.currentCents),
      income: Money.fromCents(row.incomeCents),
      expenses: Money.fromCents(row.expensesCents),
      updatedAt: row.updatedAt,
    });
  }

  static toPersistence(entity: AccountBalance): AccountBalanceInsertRow {
    return {
      id: entity.id,
      userId: entity.userId,
      currentCents: entity.current.cents,
      incomeCents: entity.income.cents,
      expensesCents: entity.expenses.cents,
      updatedAt: entity.updatedAt,
    };
  }
}
