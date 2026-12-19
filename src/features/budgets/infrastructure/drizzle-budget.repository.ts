import { and, asc, eq, ne } from "drizzle-orm";
import type { TransactionCategory, TransactionContext } from "@/shared/domain";
import type { Database } from "@/infrastructure/db/client";
import { budgets } from "@/infrastructure/db/schema";
import { resolveDbClient } from "@/infrastructure/db/unit-of-work";
import {
  DuplicateBudgetCategoryError,
  type Budget,
  type BudgetRepository,
} from "@/features/budgets/domain";
import { BudgetMapper } from "./mappers/budget.mapper";

interface PgErrorShape {
  readonly code?: string;
  readonly constraint?: string;
  readonly cause?: PgErrorShape;
}

function isDuplicateBudgetCategoryPgError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const candidate = error as PgErrorShape;
  const pgError =
    candidate.code === "23505"
      ? candidate
      : candidate.cause?.code === "23505"
        ? candidate.cause
        : null;

  if (!pgError) {
    return false;
  }

  return (
    pgError.constraint === undefined ||
    pgError.constraint === "budgets_user_category_unique"
  );
}

export class DrizzleBudgetRepository implements BudgetRepository {
  constructor(private readonly db: Database) {}

  async findAllByUserId(
    userId: string,
    tx?: TransactionContext,
  ): Promise<readonly Budget[]> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .select()
      .from(budgets)
      .where(eq(budgets.userId, userId))
      .orderBy(asc(budgets.createdAt), asc(budgets.id));

    return rows.map(BudgetMapper.toDomain);
  }

  async findById(
    userId: string,
    budgetId: string,
    tx?: TransactionContext,
  ): Promise<Budget | null> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .select()
      .from(budgets)
      .where(and(eq(budgets.id, budgetId), eq(budgets.userId, userId)))
      .limit(1);

    const row = rows[0];
    return row ? BudgetMapper.toDomain(row) : null;
  }

  async existsByCategory(
    userId: string,
    category: TransactionCategory,
    excludeBudgetId?: string,
    tx?: TransactionContext,
  ): Promise<boolean> {
    const executor = resolveDbClient(this.db, tx);

    const conditions = [
      eq(budgets.userId, userId),
      eq(budgets.category, category.value),
    ];

    if (excludeBudgetId) {
      conditions.push(ne(budgets.id, excludeBudgetId));
    }

    const rows = await executor
      .select({ id: budgets.id })
      .from(budgets)
      .where(and(...conditions))
      .limit(1);

    return rows.length > 0;
  }

  async save(budget: Budget, tx?: TransactionContext): Promise<void> {
    const executor = resolveDbClient(this.db, tx);
    const persistence = BudgetMapper.toPersistence(budget);

    try {
      await executor
        .insert(budgets)
        .values(persistence)
        .onConflictDoUpdate({
          target: budgets.id,
          set: {
            category: persistence.category,
            maximumCents: persistence.maximumCents,
            theme: persistence.theme,
            updatedAt: persistence.updatedAt,
          },
        });
    } catch (error) {
      if (isDuplicateBudgetCategoryPgError(error)) {
        throw new DuplicateBudgetCategoryError(budget.category.value);
      }
      throw error;
    }
  }

  async delete(
    userId: string,
    budgetId: string,
    tx?: TransactionContext,
  ): Promise<boolean> {
    const executor = resolveDbClient(this.db, tx);

    const deletedRows = await executor
      .delete(budgets)
      .where(and(eq(budgets.id, budgetId), eq(budgets.userId, userId)))
      .returning({ id: budgets.id });

    return deletedRows.length > 0;
  }
}
