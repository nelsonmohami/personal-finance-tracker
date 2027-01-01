import {
  Currency,
  DEFAULT_FINANCIAL_MONTH_START_DAY,
  FinancialMonth,
  Money,
  ReferenceDatePolicy,
  TransactionCategory,
} from "@/shared/domain";
import type { Clock } from "@/shared/application/ports";
import type { TransactionRepository } from "@/features/transactions/domain";
import {
  BudgetSpendingService,
  type BudgetRepository,
} from "@/features/budgets/domain";
import type { PotRepository } from "@/features/pots/domain";
import { RecurringBillStatusPolicy } from "@/features/recurring-bills/domain";
import {
  EngagementAlertService,
  EngagementPreferences,
  WeeklySpendingReportService,
  type EngagementPreferencesRepository,
} from "@/features/engagement/domain";
import type {
  EngagementPreferencesDto,
  EngagementSummaryDto,
  GetEngagementSummaryInput,
  WeeklySpendingReportDto,
} from "../dtos/engagement.dto";

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function toEngagementPreferencesDto(
  preferences: EngagementPreferences,
): EngagementPreferencesDto {
  return {
    onboardingStatus: preferences.onboardingStatus,
    remindBillsDueSoon: preferences.remindBillsDueSoon,
    remindAddToPot: preferences.remindAddToPot,
    remindUncategorizedTransactions:
      preferences.remindUncategorizedTransactions,
    notifyBudgetOverspending: preferences.notifyBudgetOverspending,
    notifyUncategorizedTransactions:
      preferences.notifyUncategorizedTransactions,
    notifyWeeklySpendingReport: preferences.notifyWeeklySpendingReport,
  };
}

export class GetEngagementSummaryUseCase {
  constructor(
    private readonly preferencesRepository: EngagementPreferencesRepository,
    private readonly transactionRepository: TransactionRepository,
    private readonly budgetRepository: BudgetRepository,
    private readonly potRepository: PotRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    input: GetEngagementSummaryInput,
  ): Promise<EngagementSummaryDto> {
    const now = this.clock.now();
    const currency = input.currencyCode
      ? Currency.fromCode(input.currencyCode)
      : Currency.default();
    const startDay =
      input.financialMonthStartDay ?? DEFAULT_FINANCIAL_MONTH_START_DAY;
    const activeMonth = FinancialMonth.fromDate(now, startDay);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * MS_PER_DAY);
    const rangeStart =
      fourteenDaysAgo.getTime() < activeMonth.startDate.getTime()
        ? fourteenDaysAgo
        : activeMonth.startDate;

    const [
      storedPrefs,
      recentTransactions,
      recurringTransactions,
      latestTransactionDate,
      budgets,
      pots,
    ] = await Promise.all([
      this.preferencesRepository.findByUserId(input.userId),
      this.transactionRepository.findByUserIdAndDateRange(
        input.userId,
        rangeStart,
        activeMonth.endDateExclusive,
      ),
      this.transactionRepository.findRecurringByUserId(input.userId),
      this.transactionRepository.findLatestTransactionDate(input.userId),
      this.budgetRepository.findAllByUserId(input.userId),
      this.potRepository.findAllByUserId(input.userId),
    ]);

    const preferences =
      storedPrefs ?? EngagementPreferences.createDefault(input.userId, now);

    // 1. Evaluate due-soon recurring bills
    const referenceDate = ReferenceDatePolicy.resolve(
      latestTransactionDate,
      now,
    );
    const bills = RecurringBillStatusPolicy.evaluate(
      recurringTransactions,
      referenceDate,
      startDay,
    );
    let dueSoonBillsCount = 0;
    let dueSoonBillsTotal = Money.zero();
    for (const bill of bills) {
      if (bill.status.isDueSoon()) {
        dueSoonBillsCount += 1;
        dueSoonBillsTotal = dueSoonBillsTotal.add(bill.amount);
      }
    }

    // 2. Evaluate budgets in active financial month
    const budgetInputs = budgets.map((budget) => {
      const summary = BudgetSpendingService.summarize(
        budget,
        recentTransactions,
        activeMonth,
      );
      return {
        category: budget.category.value,
        spent: summary.spent,
        maximum: budget.maximum,
      };
    });

    // 3. Evaluate uncategorized ("General") expenses in active financial month
    const generalCat = TransactionCategory.create("General");
    const potsCat = TransactionCategory.create("Pots");
    let uncategorizedExpenseCount = 0;
    let hasRecentPotDeposit = false;

    for (const tx of recentTransactions) {
      if (
        tx.amount.isNegative() &&
        tx.category.equals(generalCat) &&
        activeMonth.contains(tx.date)
      ) {
        uncategorizedExpenseCount += 1;
      }
      if (
        tx.amount.isNegative() &&
        tx.category.equals(potsCat) &&
        tx.date.getTime() >= fourteenDaysAgo.getTime()
      ) {
        hasRecentPotDeposit = true;
      }
    }

    const incompletePotsCount = pots.filter(
      (pot) => pot.total.cents < pot.target.cents,
    ).length;

    const alerts = EngagementAlertService.evaluate({
      preferences,
      currency,
      dueSoonBillsCount,
      dueSoonBillsTotal,
      incompletePotsCount,
      hasRecentPotDeposit,
      uncategorizedExpenseCount,
      budgets: budgetInputs,
    });

    // 4. Weekly spending report (last 7 days vs prior 7 days)
    let weeklyReport: WeeklySpendingReportDto | null = null;
    if (preferences.notifyWeeklySpendingReport) {
      const report = WeeklySpendingReportService.generate(
        recentTransactions.map((tx) => ({
          category: tx.category.value,
          date: tx.date,
          amount: tx.amount,
        })),
        now,
      );

      weeklyReport = {
        periodLabel: `${SHORT_DATE_FORMATTER.format(report.periodStart)} – ${SHORT_DATE_FORMATTER.format(report.periodEnd)}`,
        totalSpentCents: report.totalSpent.cents,
        formattedTotalSpent: report.totalSpent.format(currency),
        previousWeekSpentCents: report.previousWeekSpent.cents,
        formattedPreviousWeekSpent: report.previousWeekSpent.format(currency),
        deltaPercent: report.deltaPercent,
        transactionCount: report.transactionCount,
        topCategory: report.topCategory,
        formattedTopCategorySpent: report.topCategorySpent.format(currency),
      };
    }

    return {
      preferences: toEngagementPreferencesDto(preferences),
      alerts,
      weeklyReport,
      activeCount: alerts.length,
      currencyCode: currency.code,
    };
  }
}
