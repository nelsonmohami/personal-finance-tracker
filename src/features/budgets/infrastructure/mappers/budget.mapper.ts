import { Money, ThemeColor, TransactionCategory } from "@/shared/domain";
import type { budgets } from "@/infrastructure/db/schema";
import { Budget } from "@/features/budgets/domain";

export type BudgetRow = typeof budgets.$inferSelect;
export type NewBudgetRow = typeof budgets.$inferInsert;

export class BudgetMapper {
  static toDomain(row: BudgetRow): Budget {
    return Budget.reconstitute({
      id: row.id,
      userId: row.userId,
      category: TransactionCategory.create(row.category),
      maximum: Money.fromCents(Number(row.maximumCents)),
      theme: ThemeColor.fromHex(row.theme),
      createdAt:
        row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt),
      updatedAt:
        row.updatedAt instanceof Date ? row.updatedAt : new Date(row.updatedAt),
    });
  }

  static toPersistence(budget: Budget): NewBudgetRow {
    return {
      id: budget.id,
      userId: budget.userId,
      category: budget.category.value,
      maximumCents: budget.maximum.cents,
      theme: budget.theme.hex,
      createdAt: budget.createdAt,
      updatedAt: budget.updatedAt,
    };
  }
}
