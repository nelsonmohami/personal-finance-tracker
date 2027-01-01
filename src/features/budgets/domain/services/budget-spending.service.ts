import {
  FinancialMonth,
  Money,
  TransactionCategory,
} from "@/shared/domain";
import type { Budget } from "../entities/budget";

export interface BudgetTransactionInput {
  readonly id: string;
  readonly avatar: string;
  readonly name: string;
  readonly category: TransactionCategory;
  readonly date: Date;
  readonly amount: Money;
  readonly createdAt: Date;
}

export interface BudgetSpendingSummary {
  readonly spent: Money;
  readonly remaining: Money;
  readonly fillPercentage: number;
  readonly latestTransactions: readonly BudgetTransactionInput[];
}

export const BUDGET_LATEST_TRANSACTIONS_LIMIT = 3;

export class BudgetSpendingService {
  static summarize(
    budget: Budget,
    transactions: readonly BudgetTransactionInput[],
    periodOrReferenceDate: Date | FinancialMonth,
  ): BudgetSpendingSummary {
    const period =
      periodOrReferenceDate instanceof FinancialMonth
        ? periodOrReferenceDate
        : FinancialMonth.fromDate(periodOrReferenceDate, 1);

    const categoryTransactions = transactions.filter((tx) =>
      tx.category.equals(budget.category),
    );

    let spent = Money.zero();
    for (const tx of categoryTransactions) {
      if (tx.amount.isNegative() && period.contains(tx.date)) {
        spent = spent.add(tx.amount.abs());
      }
    }

    const remaining = spent.greaterThan(budget.maximum)
      ? Money.zero()
      : budget.maximum.subtract(spent);

    const fillPercentage = Math.min(100, spent.percentageOf(budget.maximum));

    const latestTransactions = [...categoryTransactions]
      .sort((a, b) => {
        const timeDiff = b.date.getTime() - a.date.getTime();
        if (timeDiff !== 0) {
          return timeDiff;
        }
        const createdDiff = b.createdAt.getTime() - a.createdAt.getTime();
        if (createdDiff !== 0) {
          return createdDiff;
        }
        return a.id.localeCompare(b.id);
      })
      .slice(0, BUDGET_LATEST_TRANSACTIONS_LIMIT);

    return {
      spent,
      remaining,
      fillPercentage,
      latestTransactions,
    };
  }
}
