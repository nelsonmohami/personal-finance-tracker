import type {
  CurrencyCode,
  FinancialMonthNavigation,
  ThemeColorHex,
  TransactionCategoryValue,
} from "@/shared/domain";

export interface OverviewBalanceDto {
  readonly currentCents: number;
  readonly formattedCurrent: string;
  readonly incomeCents: number;
  readonly formattedIncome: string;
  readonly expensesCents: number;
  readonly formattedExpenses: string;
}

export interface OverviewPotItemDto {
  readonly id: string;
  readonly name: string;
  readonly totalCents: number;
  readonly formattedTotal: string;
  readonly themeHex: ThemeColorHex;
}

export interface OverviewPotsDto {
  readonly totalSavedCents: number;
  readonly formattedTotalSaved: string;
  readonly topPots: readonly OverviewPotItemDto[];
  readonly totalCount: number;
}

export interface OverviewTransactionItemDto {
  readonly id: string;
  readonly avatar: string;
  readonly name: string;
  readonly dateIso: string;
  readonly formattedDate: string;
  readonly amountCents: number;
  readonly formattedAmount: string;
  readonly isCredit: boolean;
}

export interface OverviewBudgetSliceDto {
  readonly id: string;
  readonly category: TransactionCategoryValue;
  readonly maximumCents: number;
  readonly formattedMaximum: string;
  readonly spentCents: number;
  readonly formattedSpent: string;
  readonly themeHex: ThemeColorHex;
}

export interface OverviewBudgetsDto {
  readonly totalSpentCents: number;
  readonly formattedTotalSpent: string;
  readonly totalLimitCents: number;
  readonly formattedTotalLimit: string;
  readonly chartSlices: readonly OverviewBudgetSliceDto[];
  readonly topCategories: readonly OverviewBudgetSliceDto[];
}

export interface OverviewRecurringBillsDto {
  readonly paidTotalCents: number;
  readonly formattedPaidTotal: string;
  readonly upcomingTotalCents: number;
  readonly formattedUpcomingTotal: string;
  readonly dueSoonTotalCents: number;
  readonly formattedDueSoonTotal: string;
}

export interface DashboardOverviewDto {
  readonly balance: OverviewBalanceDto;
  readonly pots: OverviewPotsDto;
  readonly transactions: readonly OverviewTransactionItemDto[];
  readonly budgets: OverviewBudgetsDto;
  readonly recurringBills: OverviewRecurringBillsDto;
  readonly referenceDateIso: string;
  readonly monthNavigation: FinancialMonthNavigation;
  readonly currencyCode: CurrencyCode;
  readonly currencySymbol: string;
}

export interface GetDashboardOverviewInput {
  readonly userId: string;
  readonly currencyCode?: string;
  readonly month?: string;
  readonly financialMonthStartDay?: number;
}
