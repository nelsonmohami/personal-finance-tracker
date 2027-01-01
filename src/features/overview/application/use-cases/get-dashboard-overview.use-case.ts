import {
  Currency,
  DEFAULT_FINANCIAL_MONTH_START_DAY,
  FinancialMonth,
  Money,
} from "@/shared/domain";
import type { GetAccountBalanceUseCase } from "@/features/balance/application";
import type { ListPotsUseCase } from "@/features/pots/application";
import type { TransactionRepository } from "@/features/transactions/domain";
import type { ListTransactionsUseCase } from "@/features/transactions/application";
import type { GetBudgetsSummaryUseCase } from "@/features/budgets/application";
import type { ListRecurringBillsUseCase } from "@/features/recurring-bills/application";
import type {
  DashboardOverviewDto,
  GetDashboardOverviewInput,
  OverviewBudgetSliceDto,
} from "../dtos/dashboard-overview.dto";

export const OVERVIEW_MAX_POTS = 4;
export const OVERVIEW_MAX_TRANSACTIONS = 5;
export const OVERVIEW_MAX_BUDGETS = 4;

export class GetDashboardOverviewUseCase {
  constructor(
    private readonly getAccountBalanceUseCase: GetAccountBalanceUseCase,
    private readonly listPotsUseCase: ListPotsUseCase,
    private readonly listTransactionsUseCase: ListTransactionsUseCase,
    private readonly getBudgetsSummaryUseCase: GetBudgetsSummaryUseCase,
    private readonly listRecurringBillsUseCase: ListRecurringBillsUseCase,
    private readonly transactionRepository?: TransactionRepository,
  ) {}

  async execute(
    input: GetDashboardOverviewInput,
  ): Promise<DashboardOverviewDto> {
    const currency = input.currencyCode
      ? Currency.fromCode(input.currencyCode)
      : Currency.default();

    const [balanceResult, potsResult, txResult, budgetsResult, billsResult] =
      await Promise.all([
        this.getAccountBalanceUseCase.execute(input.userId).catch(() => null),
        this.listPotsUseCase.execute({
          userId: input.userId,
          currencyCode: currency.code,
        }),
        this.listTransactionsUseCase.execute({
          userId: input.userId,
          sort: "latest",
          page: 1,
          currencyCode: currency.code,
          month: input.month,
          financialMonthStartDay: input.financialMonthStartDay,
        }),
        this.getBudgetsSummaryUseCase.execute({
          userId: input.userId,
          currencyCode: currency.code,
          month: input.month,
          financialMonthStartDay: input.financialMonthStartDay,
        }),
        this.listRecurringBillsUseCase.execute({
          userId: input.userId,
          currencyCode: currency.code,
          month: input.month,
          financialMonthStartDay: input.financialMonthStartDay,
        }),
      ]);

    const currentMoney = balanceResult
      ? Money.fromCents(balanceResult.currentCents)
      : Money.zero();
    let incomeMoney = balanceResult
      ? Money.fromCents(balanceResult.incomeCents)
      : Money.zero();
    let expensesMoney = balanceResult
      ? Money.fromCents(balanceResult.expensesCents)
      : Money.zero();

    if (
      !budgetsResult.monthNavigation.isCurrentMonth &&
      this.transactionRepository
    ) {
      const startDay =
        input.financialMonthStartDay ?? DEFAULT_FINANCIAL_MONTH_START_DAY;
      const period = FinancialMonth.fromKey(
        budgetsResult.monthNavigation.activeMonthKey,
        startDay,
      );
      const periodTransactions =
        await this.transactionRepository.findByUserIdAndDateRange(
          input.userId,
          period.startDate,
          period.endDateExclusive,
        );

      let periodIncome = Money.zero();
      let periodExpenses = Money.zero();
      for (const tx of periodTransactions) {
        if (tx.amount.isPositive()) {
          periodIncome = periodIncome.add(tx.amount);
        } else if (tx.amount.isNegative()) {
          periodExpenses = periodExpenses.add(tx.amount.abs());
        }
      }
      incomeMoney = periodIncome;
      expensesMoney = periodExpenses;
    }

    const budgetSlices: OverviewBudgetSliceDto[] = budgetsResult.budgets.map(
      (budget) => ({
        id: budget.id,
        category: budget.category,
        maximumCents: budget.maximumCents,
        formattedMaximum: budget.formattedMaximum,
        spentCents: budget.spentCents,
        formattedSpent: budget.formattedSpent,
        themeHex: budget.themeHex,
      }),
    );

    return {
      balance: {
        currentCents: currentMoney.cents,
        formattedCurrent: currentMoney.format(currency),
        incomeCents: incomeMoney.cents,
        formattedIncome: incomeMoney.format(currency),
        expensesCents: expensesMoney.cents,
        formattedExpenses: expensesMoney.format(currency),
      },
      pots: {
        totalSavedCents: potsResult.totalSavedCents,
        formattedTotalSaved: potsResult.formattedTotalSaved,
        topPots: potsResult.pots.slice(0, OVERVIEW_MAX_POTS).map((pot) => ({
          id: pot.id,
          name: pot.name,
          totalCents: pot.totalCents,
          formattedTotal: pot.formattedTotal,
          themeHex: pot.themeHex,
        })),
        totalCount: potsResult.pots.length,
      },
      transactions: txResult.items
        .slice(0, OVERVIEW_MAX_TRANSACTIONS)
        .map((tx) => ({
          id: tx.id,
          avatar: tx.avatar,
          name: tx.name,
          dateIso: tx.dateIso,
          formattedDate: tx.formattedDate,
          amountCents: tx.amountCents,
          formattedAmount: tx.formattedAmount,
          isCredit: tx.isCredit,
        })),
      budgets: {
        totalSpentCents: budgetsResult.totalSpentCents,
        formattedTotalSpent: budgetsResult.formattedTotalSpent,
        totalLimitCents: budgetsResult.totalLimitCents,
        formattedTotalLimit: budgetsResult.formattedTotalLimit,
        chartSlices: budgetSlices,
        topCategories: budgetSlices.slice(0, OVERVIEW_MAX_BUDGETS),
      },
      recurringBills: {
        paidTotalCents: billsResult.summary.paidTotalCents,
        formattedPaidTotal: billsResult.summary.formattedPaidTotal,
        upcomingTotalCents: billsResult.summary.upcomingTotalCents,
        formattedUpcomingTotal: billsResult.summary.formattedUpcomingTotal,
        dueSoonTotalCents: billsResult.summary.dueSoonTotalCents,
        formattedDueSoonTotal: billsResult.summary.formattedDueSoonTotal,
      },
      referenceDateIso: budgetsResult.referenceDateIso,
      monthNavigation: budgetsResult.monthNavigation,
      currencyCode: currency.code,
      currencySymbol: currency.symbol,
    };
  }
}
