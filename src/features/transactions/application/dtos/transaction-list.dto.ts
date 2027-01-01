import type {
  CurrencyCode,
  FinancialMonthNavigation,
  PageButtonDescriptor,
  TransactionCategoryValue,
} from "@/shared/domain";
import type { TransactionSortValue } from "@/features/transactions/domain";

export const ALL_TRANSACTIONS_CATEGORY = "All Transactions" as const;

export type TransactionCategoryFilter =
  | TransactionCategoryValue
  | typeof ALL_TRANSACTIONS_CATEGORY;

export interface ListTransactionsInput {
  readonly userId: string;
  readonly search?: string;
  readonly category?: string;
  readonly sort?: string;
  readonly page?: number;
  readonly currencyCode?: string;
  readonly month?: string;
  readonly financialMonthStartDay?: number;
}

export interface TransactionDto {
  readonly id: string;
  readonly avatar: string;
  readonly name: string;
  readonly category: TransactionCategoryValue;
  readonly dateIso: string;
  readonly formattedDate: string;
  readonly amountCents: number;
  readonly formattedAmount: string;
  readonly isCredit: boolean;
  readonly recurring: boolean;
}

export interface PaginationDto {
  readonly page: number;
  readonly pageSize: number;
  readonly totalItems: number;
  readonly totalPages: number;
  readonly hasPrevious: boolean;
  readonly hasNext: boolean;
  readonly pageDescriptors: readonly PageButtonDescriptor[];
}

export interface TransactionMonthNavigationDto extends FinancialMonthNavigation {
  readonly isAllTime: boolean;
}

export interface TransactionListDto {
  readonly items: readonly TransactionDto[];
  readonly pagination: PaginationDto;
  readonly currencyCode: CurrencyCode;
  readonly monthNavigation?: TransactionMonthNavigationDto;
  readonly appliedFilters: {
    readonly search: string;
    readonly category: TransactionCategoryFilter;
    readonly sort: TransactionSortValue;
    readonly month?: string;
  };
}
