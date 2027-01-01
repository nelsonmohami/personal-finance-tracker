import type {
  CurrencyCode,
  FinancialMonthNavigation,
  ThemeColorHex,
  ThemeColorName,
  TransactionCategoryValue,
} from "@/shared/domain";

export interface BudgetDto {
  readonly id: string;
  readonly category: TransactionCategoryValue;
  readonly maximumCents: number;
  readonly formattedMaximum: string;
  readonly themeHex: ThemeColorHex;
  readonly themeName: ThemeColorName;
  readonly createdAtIso: string;
  readonly updatedAtIso: string;
}

export interface BudgetTransactionDto {
  readonly id: string;
  readonly avatar: string;
  readonly name: string;
  readonly category: TransactionCategoryValue;
  readonly dateIso: string;
  readonly formattedDate: string;
  readonly amountCents: number;
  readonly formattedAmount: string;
  readonly isCredit: boolean;
}

export interface BudgetSummaryItemDto extends BudgetDto {
  readonly spentCents: number;
  readonly formattedSpent: string;
  readonly remainingCents: number;
  readonly formattedRemaining: string;
  readonly fillPercentage: number;
  readonly latestTransactions: readonly BudgetTransactionDto[];
}

export interface BudgetsSummaryDto {
  readonly budgets: readonly BudgetSummaryItemDto[];
  readonly totalSpentCents: number;
  readonly formattedTotalSpent: string;
  readonly totalLimitCents: number;
  readonly formattedTotalLimit: string;
  readonly referenceDateIso: string;
  readonly monthNavigation: FinancialMonthNavigation;
  readonly currencyCode: CurrencyCode;
  readonly currencySymbol: string;
}

export interface CreateBudgetInput {
  readonly userId: string;
  readonly category: string;
  readonly maximumDecimal: string | number;
  readonly themeHex: string;
  readonly currencyCode?: string;
}

export interface UpdateBudgetInput {
  readonly id: string;
  readonly userId: string;
  readonly category: string;
  readonly maximumDecimal: string | number;
  readonly themeHex: string;
  readonly currencyCode?: string;
}

export interface DeleteBudgetInput {
  readonly id: string;
  readonly userId: string;
}

export interface GetBudgetsSummaryInput {
  readonly userId: string;
  readonly currencyCode?: string;
  readonly month?: string;
  readonly financialMonthStartDay?: number;
}
