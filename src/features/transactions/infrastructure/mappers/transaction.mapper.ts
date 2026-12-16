import { Money, TransactionCategory } from "@/shared/domain";
import type { transactions } from "@/infrastructure/db/schema";
import { Transaction } from "@/features/transactions/domain";

export type TransactionRow = typeof transactions.$inferSelect;
export type NewTransactionRow = typeof transactions.$inferInsert;

export const TransactionMapper = Object.freeze({
  toDomain(row: TransactionRow): Transaction {
    return Transaction.reconstitute({
      id: row.id,
      userId: row.userId,
      avatar: row.avatar,
      name: row.name,
      category: TransactionCategory.create(row.category),
      date: row.date,
      amount: Money.fromCents(row.amountCents),
      recurring: row.recurring,
      createdAt: row.createdAt,
    });
  },

  toPersistence(transaction: Transaction): NewTransactionRow {
    return {
      id: transaction.id,
      userId: transaction.userId,
      avatar: transaction.avatar,
      name: transaction.name,
      category: transaction.category.value,
      date: transaction.date,
      amountCents: transaction.amount.cents,
      recurring: transaction.recurring,
      createdAt: transaction.createdAt,
    };
  },
});
