import type { TransactionCategory, TransactionContext } from "@/shared/domain";
import {
  Budget,
  DuplicateBudgetCategoryError,
  type BudgetRepository,
} from "@/features/budgets/domain";

function cloneBudget(budget: Budget): Budget {
  return Budget.reconstitute({
    id: budget.id,
    userId: budget.userId,
    category: budget.category,
    maximum: budget.maximum,
    theme: budget.theme,
    createdAt: budget.createdAt,
    updatedAt: budget.updatedAt,
  });
}

export class InMemoryBudgetRepository implements BudgetRepository {
  private readonly store = new Map<string, Budget>();

  seed(...budgets: Budget[]): void {
    for (const budget of budgets) {
      this.store.set(budget.id, cloneBudget(budget));
    }
  }

  clear(): void {
    this.store.clear();
  }

  async findAllByUserId(
    userId: string,
    _tx?: TransactionContext,
  ): Promise<readonly Budget[]> {
    void _tx;
    return Array.from(this.store.values())
      .filter((budget) => budget.userId === userId)
      .sort((a, b) => {
        const timeDiff = a.createdAt.getTime() - b.createdAt.getTime();
        if (timeDiff !== 0) {
          return timeDiff;
        }
        return a.id.localeCompare(b.id);
      })
      .map(cloneBudget);
  }

  async findById(
    userId: string,
    budgetId: string,
    _tx?: TransactionContext,
  ): Promise<Budget | null> {
    void _tx;
    const found = this.store.get(budgetId);
    if (!found || found.userId !== userId) {
      return null;
    }
    return cloneBudget(found);
  }

  async existsByCategory(
    userId: string,
    category: TransactionCategory,
    excludeBudgetId?: string,
    _tx?: TransactionContext,
  ): Promise<boolean> {
    void _tx;
    for (const budget of this.store.values()) {
      if (
        budget.userId === userId &&
        budget.category.equals(category) &&
        budget.id !== excludeBudgetId
      ) {
        return true;
      }
    }
    return false;
  }

  async save(budget: Budget, _tx?: TransactionContext): Promise<void> {
    void _tx;
    for (const existing of this.store.values()) {
      if (
        existing.userId === budget.userId &&
        existing.category.equals(budget.category) &&
        existing.id !== budget.id
      ) {
        throw new DuplicateBudgetCategoryError(budget.category.value);
      }
    }
    this.store.set(budget.id, cloneBudget(budget));
  }

  async delete(
    userId: string,
    budgetId: string,
    _tx?: TransactionContext,
  ): Promise<boolean> {
    void _tx;
    const found = this.store.get(budgetId);
    if (!found || found.userId !== userId) {
      return false;
    }
    this.store.delete(budgetId);
    return true;
  }
}
