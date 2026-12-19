import type { TransactionCategory, TransactionContext } from "@/shared/domain";
import type { Budget } from "../entities/budget";

export interface BudgetRepository {
  findAllByUserId(
    userId: string,
    tx?: TransactionContext,
  ): Promise<readonly Budget[]>;
  findById(
    userId: string,
    budgetId: string,
    tx?: TransactionContext,
  ): Promise<Budget | null>;
  existsByCategory(
    userId: string,
    category: TransactionCategory,
    excludeBudgetId?: string,
    tx?: TransactionContext,
  ): Promise<boolean>;
  save(budget: Budget, tx?: TransactionContext): Promise<void>;
  delete(
    userId: string,
    budgetId: string,
    tx?: TransactionContext,
  ): Promise<boolean>;
}
