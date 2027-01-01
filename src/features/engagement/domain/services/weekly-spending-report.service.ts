import { Money, type TransactionCategoryValue } from "@/shared/domain";

export interface WeeklyReportTransactionInput {
  readonly category: TransactionCategoryValue;
  readonly date: Date;
  readonly amount: Money;
}

export interface WeeklySpendingReport {
  readonly periodStart: Date;
  readonly periodEnd: Date;
  readonly totalSpent: Money;
  readonly previousWeekSpent: Money;
  readonly deltaPercent: number | null;
  readonly transactionCount: number;
  readonly topCategory: TransactionCategoryValue | null;
  readonly topCategorySpent: Money;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export class WeeklySpendingReportService {
  static generate(
    transactions: readonly WeeklyReportTransactionInput[],
    now: Date,
  ): WeeklySpendingReport {
    const periodEnd = new Date(now.getTime());
    const periodStart = new Date(now.getTime() - 7 * MS_PER_DAY);
    const prevStart = new Date(now.getTime() - 14 * MS_PER_DAY);

    const startTs = periodStart.getTime();
    const endTs = periodEnd.getTime();
    const prevStartTs = prevStart.getTime();

    let totalSpent = Money.zero();
    let previousWeekSpent = Money.zero();
    let transactionCount = 0;
    const categoryTotals = new Map<TransactionCategoryValue, Money>();

    for (const tx of transactions) {
      // Exclude credits and internal Pots transfers from spending totals
      if (!tx.amount.isNegative() || tx.category === "Pots") {
        continue;
      }

      const ts = tx.date.getTime();
      const absAmount = tx.amount.abs();

      if (ts >= startTs && ts <= endTs) {
        totalSpent = totalSpent.add(absAmount);
        transactionCount += 1;
        const currentCat = categoryTotals.get(tx.category) ?? Money.zero();
        categoryTotals.set(tx.category, currentCat.add(absAmount));
      } else if (ts >= prevStartTs && ts < startTs) {
        previousWeekSpent = previousWeekSpent.add(absAmount);
      }
    }

    let topCategory: TransactionCategoryValue | null = null;
    let topCategorySpent = Money.zero();
    for (const [category, spent] of categoryTotals.entries()) {
      if (spent.greaterThan(topCategorySpent)) {
        topCategory = category;
        topCategorySpent = spent;
      }
    }

    let deltaPercent: number | null = null;
    if (previousWeekSpent.cents > 0) {
      deltaPercent = Math.round(
        ((totalSpent.cents - previousWeekSpent.cents) /
          previousWeekSpent.cents) *
          100,
      );
    }

    return {
      periodStart,
      periodEnd,
      totalSpent,
      previousWeekSpent,
      deltaPercent,
      transactionCount,
      topCategory,
      topCategorySpent,
    };
  }
}
