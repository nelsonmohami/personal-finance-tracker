import type {
  CurrencyCode,
  FinancialMonthNavigation,
  TransactionCategoryValue,
} from "@/shared/domain";
import type {
  BillStatusValue,
  RecurringBillSortValue,
} from "@/features/recurring-bills/domain";

export interface ListRecurringBillsInput {
  readonly userId: string;
  readonly search?: string;
  readonly sort?: string;
  readonly currencyCode?: string;
  readonly month?: string;
  readonly financialMonthStartDay?: number;
}

export interface RecurringBillDto {
  readonly id: string;
  readonly name: string;
  readonly avatar: string;
  readonly category: TransactionCategoryValue;
  readonly dueDay: number;
  readonly dueDateLabel: string;
  readonly amountCents: number;
  readonly formattedAmount: string;
  readonly status: BillStatusValue;
  readonly statusLabel: string;
  readonly latestTransactionDateIso: string;
}

export interface RecurringBillsSummaryDto {
  readonly totalBillsCount: number;
  readonly totalBillsCents: number;
  readonly formattedTotalBills: string;
  readonly paidCount: number;
  readonly paidTotalCents: number;
  readonly formattedPaidTotal: string;
  readonly upcomingCount: number;
  readonly upcomingTotalCents: number;
  readonly formattedUpcomingTotal: string;
  readonly dueSoonCount: number;
  readonly dueSoonTotalCents: number;
  readonly formattedDueSoonTotal: string;
}

export interface RecurringBillsListDto {
  readonly bills: readonly RecurringBillDto[];
  readonly summary: RecurringBillsSummaryDto;
  readonly referenceDateIso: string;
  readonly monthNavigation: FinancialMonthNavigation;
  readonly currencyCode: CurrencyCode;
  readonly appliedFilters: {
    readonly search: string;
    readonly sort: RecurringBillSortValue;
    readonly month?: string;
  };
}
