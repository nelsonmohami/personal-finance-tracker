import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  inArray,
  lt,
  max,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import {
  Pagination,
  type TransactionCategory,
  type TransactionContext,
} from "@/shared/domain";
import type { Database } from "@/infrastructure/db/client";
import { transactions } from "@/infrastructure/db/schema";
import { resolveDbClient } from "@/infrastructure/db/unit-of-work";
import type {
  Transaction,
  TransactionListQuery,
  TransactionPageResult,
  TransactionRepository,
  TransactionSort,
} from "@/features/transactions/domain";
import { TransactionMapper } from "./mappers/transaction.mapper";

function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function buildOrderBy(sort: TransactionSort): SQL[] {
  switch (sort.value) {
    case "latest":
      return [
        desc(transactions.date),
        desc(transactions.createdAt),
        asc(transactions.id),
      ];
    case "oldest":
      return [
        asc(transactions.date),
        asc(transactions.createdAt),
        asc(transactions.id),
      ];
    case "atoz":
      return [
        asc(sql`lower(${transactions.name})`),
        asc(transactions.name),
        desc(transactions.date),
        desc(transactions.createdAt),
        asc(transactions.id),
      ];
    case "ztoa":
      return [
        desc(sql`lower(${transactions.name})`),
        desc(transactions.name),
        desc(transactions.date),
        desc(transactions.createdAt),
        asc(transactions.id),
      ];
    case "highest":
      return [
        desc(transactions.amountCents),
        desc(transactions.date),
        desc(transactions.createdAt),
        asc(transactions.id),
      ];
    case "lowest":
      return [
        asc(transactions.amountCents),
        desc(transactions.date),
        desc(transactions.createdAt),
        asc(transactions.id),
      ];
  }
}

export class DrizzleTransactionRepository implements TransactionRepository {
  constructor(private readonly db: Database) { }

  async findById(
    id: string,
    userId: string,
    tx?: TransactionContext,
  ): Promise<Transaction | null> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .select()
      .from(transactions)
      .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
      .limit(1);

    const row = rows[0];
    return row ? TransactionMapper.toDomain(row) : null;
  }

  async save(
    transaction: Transaction,
    tx?: TransactionContext,
  ): Promise<void> {
    const executor = resolveDbClient(this.db, tx);
    const persistence = TransactionMapper.toPersistence(transaction);

    await executor
      .insert(transactions)
      .values(persistence)
      .onConflictDoUpdate({
        target: transactions.id,
        set: {
          avatar: persistence.avatar,
          name: persistence.name,
          category: persistence.category,
          date: persistence.date,
          amountCents: persistence.amountCents,
          recurring: persistence.recurring,
        },
      });
  }

  async saveMany(
    items: readonly Transaction[],
    tx?: TransactionContext,
  ): Promise<void> {
    if (items.length === 0) {
      return;
    }

    const executor = resolveDbClient(this.db, tx);
    const values = items.map(TransactionMapper.toPersistence);

    await executor
      .insert(transactions)
      .values(values)
      .onConflictDoNothing();
  }

  async findExistingExternalIds(
    userId: string,
    externalIds: readonly string[],
    tx?: TransactionContext,
  ): Promise<ReadonlySet<string>> {
    if (externalIds.length === 0) {
      return new Set();
    }

    const executor = resolveDbClient(this.db, tx);
    const rows = await executor
      .select({ externalId: transactions.externalId })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          inArray(transactions.externalId, [...externalIds]),
        ),
      );

    const existing = new Set<string>();
    for (const row of rows) {
      if (row.externalId) {
        existing.add(row.externalId);
      }
    }
    return existing;
  }

  async delete(
    id: string,
    userId: string,
    tx?: TransactionContext,
  ): Promise<void> {
    const executor = resolveDbClient(this.db, tx);

    await executor
      .delete(transactions)
      .where(and(eq(transactions.id, id), eq(transactions.userId, userId)));
  }

  async findPaginated(
    query: TransactionListQuery,
    tx?: TransactionContext,
  ): Promise<TransactionPageResult> {
    const executor = resolveDbClient(this.db, tx);

    const conditions: SQL[] = [eq(transactions.userId, query.userId)];

    if (query.category) {
      conditions.push(eq(transactions.category, query.category.value));
    }

    if (query.dateRange) {
      conditions.push(gte(transactions.date, query.dateRange.start));
      conditions.push(lt(transactions.date, query.dateRange.endExclusive));
    }

    const trimmedSearch = query.search?.trim();
    if (trimmedSearch && trimmedSearch.length > 0) {
      const pattern = `%${escapeLikePattern(trimmedSearch)}%`;
      const symbol = query.currency.symbol;

      const formattedAmountExpr = sql`(
        CASE
          WHEN ${transactions.amountCents} < 0 THEN '-'
          WHEN ${transactions.amountCents} > 0 THEN '+'
          ELSE ''
        END
        || ${symbol}
        || trim(to_char(abs(${transactions.amountCents}) / 100, '999,999,999,999,990'))
        || '.'
        || lpad((abs(${transactions.amountCents}) % 100)::text, 2, '0')
      )`;

      const ungroupedAmountExpr = sql`(
        CASE
          WHEN ${transactions.amountCents} < 0 THEN '-'
          WHEN ${transactions.amountCents} > 0 THEN '+'
          ELSE ''
        END
        || (abs(${transactions.amountCents}) / 100)::text
        || '.'
        || lpad((abs(${transactions.amountCents}) % 100)::text, 2, '0')
      )`;

      const searchCondition = or(
        sql`${transactions.name} ILIKE ${pattern} ESCAPE '\\'`,
        sql`${formattedAmountExpr} ILIKE ${pattern} ESCAPE '\\'`,
        sql`${ungroupedAmountExpr} ILIKE ${pattern} ESCAPE '\\'`,
      );

      if (searchCondition) {
        conditions.push(searchCondition);
      }
    }

    const whereClause = and(...conditions);

    const countRows = await executor
      .select({ value: count() })
      .from(transactions)
      .where(whereClause);

    const totalItems = Number(countRows[0]?.value ?? 0);
    const pagination = Pagination.create({
      page: query.page,
      pageSize: query.pageSize,
      totalItems,
    });

    if (totalItems === 0) {
      return {
        items: [],
        totalItems: 0,
        pagination,
      };
    }

    const rows = await executor
      .select()
      .from(transactions)
      .where(whereClause)
      .orderBy(...buildOrderBy(query.sort))
      .limit(pagination.pageSize)
      .offset(pagination.offset);

    return {
      items: rows.map(TransactionMapper.toDomain),
      totalItems,
      pagination,
    };
  }

  async findRecurringByUserId(
    userId: string,
    tx?: TransactionContext,
  ): Promise<readonly Transaction[]> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .select()
      .from(transactions)
      .where(
        and(eq(transactions.userId, userId), eq(transactions.recurring, true)),
      )
      .orderBy(
        desc(transactions.date),
        desc(transactions.createdAt),
        asc(transactions.id),
      );

    return rows.map(TransactionMapper.toDomain);
  }

  async findLatestTransactionDate(
    userId: string,
    tx?: TransactionContext,
  ): Promise<Date | null> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .select({ latestDate: max(transactions.date) })
      .from(transactions)
      .where(eq(transactions.userId, userId));

    const latest = rows[0]?.latestDate;
    if (!latest) {
      return null;
    }

    return latest instanceof Date ? new Date(latest.getTime()) : new Date(latest);
  }

  async findByUserIdAndCategories(
    userId: string,
    categories: readonly TransactionCategory[],
    tx?: TransactionContext,
  ): Promise<readonly Transaction[]> {
    if (categories.length === 0) {
      return [];
    }

    const executor = resolveDbClient(this.db, tx);
    const categoryValues = categories.map((category) => category.value);

    const rows = await executor
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          inArray(transactions.category, categoryValues),
        ),
      )
      .orderBy(
        desc(transactions.date),
        desc(transactions.createdAt),
        asc(transactions.id),
      );

    return rows.map(TransactionMapper.toDomain);
  }

  async findByUserIdAndDateRange(
    userId: string,
    start: Date,
    endExclusive: Date,
    tx?: TransactionContext,
  ): Promise<readonly Transaction[]> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          gte(transactions.date, start),
          lt(transactions.date, endExclusive),
        ),
      )
      .orderBy(
        desc(transactions.date),
        desc(transactions.createdAt),
        asc(transactions.id),
      );

    return rows.map(TransactionMapper.toDomain);
  }
}
