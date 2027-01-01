import type {
  Currency,
  Pagination,
  TransactionCategory,
  TransactionContext,
} from "@/shared/domain";
import type { Transaction } from "../entities/transaction";
import type { TransactionSort } from "../value-objects/transaction-sort";

export interface TransactionDateRange {
  readonly start: Date;
  readonly endExclusive: Date;
}

export interface TransactionListQuery {
  readonly userId: string;
  readonly search?: string;
  readonly category?: TransactionCategory | null;
  readonly sort: TransactionSort;
  readonly page: number;
  readonly pageSize: number;
  readonly currency: Currency;
  readonly dateRange?: TransactionDateRange;
}

export interface TransactionPageResult {
  readonly items: readonly Transaction[];
  readonly totalItems: number;
  readonly pagination: Pagination;
}

export interface TransactionRepository {
  findById(
    id: string,
    userId: string,
    tx?: TransactionContext,
  ): Promise<Transaction | null>;
  save(transaction: Transaction, tx?: TransactionContext): Promise<void>;
  saveMany(
    transactions: readonly Transaction[],
    tx?: TransactionContext,
  ): Promise<void>;
  findExistingExternalIds(
    userId: string,
    externalIds: readonly string[],
    tx?: TransactionContext,
  ): Promise<ReadonlySet<string>>;
  delete(id: string, userId: string, tx?: TransactionContext): Promise<void>;
  findPaginated(
    query: TransactionListQuery,
    tx?: TransactionContext,
  ): Promise<TransactionPageResult>;
  findRecurringByUserId(
    userId: string,
    tx?: TransactionContext,
  ): Promise<readonly Transaction[]>;
  findLatestTransactionDate(
    userId: string,
    tx?: TransactionContext,
  ): Promise<Date | null>;
  findByUserIdAndCategories(
    userId: string,
    categories: readonly TransactionCategory[],
    tx?: TransactionContext,
  ): Promise<readonly Transaction[]>;
  findByUserIdAndDateRange(
    userId: string,
    start: Date,
    endExclusive: Date,
    tx?: TransactionContext,
  ): Promise<readonly Transaction[]>;
}
