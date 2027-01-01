import type { CurrencyCode, TransactionCategoryValue } from "@/shared/domain";
import type {
  EngagementAlertItem,
  OnboardingStatus,
} from "@/features/engagement/domain";

export interface EngagementPreferencesDto {
  readonly onboardingStatus: OnboardingStatus;
  readonly remindBillsDueSoon: boolean;
  readonly remindAddToPot: boolean;
  readonly remindUncategorizedTransactions: boolean;
  readonly notifyBudgetOverspending: boolean;
  readonly notifyUncategorizedTransactions: boolean;
  readonly notifyWeeklySpendingReport: boolean;
}

export interface WeeklySpendingReportDto {
  readonly periodLabel: string;
  readonly totalSpentCents: number;
  readonly formattedTotalSpent: string;
  readonly previousWeekSpentCents: number;
  readonly formattedPreviousWeekSpent: string;
  readonly deltaPercent: number | null;
  readonly transactionCount: number;
  readonly topCategory: TransactionCategoryValue | null;
  readonly formattedTopCategorySpent: string;
}

export interface EngagementSummaryDto {
  readonly preferences: EngagementPreferencesDto;
  readonly alerts: readonly EngagementAlertItem[];
  readonly weeklyReport: WeeklySpendingReportDto | null;
  readonly activeCount: number;
  readonly currencyCode: CurrencyCode;
}

export interface GetEngagementSummaryInput {
  readonly userId: string;
  readonly currencyCode?: string;
  readonly financialMonthStartDay?: number;
}

export interface UpdateEngagementPreferencesInput {
  readonly userId: string;
  readonly remindBillsDueSoon: boolean;
  readonly remindAddToPot: boolean;
  readonly remindUncategorizedTransactions: boolean;
  readonly notifyBudgetOverspending: boolean;
  readonly notifyUncategorizedTransactions: boolean;
  readonly notifyWeeklySpendingReport: boolean;
}

export interface UpdateOnboardingStatusInput {
  readonly userId: string;
  readonly status: OnboardingStatus;
}
