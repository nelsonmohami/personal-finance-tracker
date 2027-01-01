import {
  Currency,
  DEFAULT_FINANCIAL_MONTH_START_DAY,
  FinancialMonth,
  Pagination,
  TransactionCategory,
  ValidationError,
} from "@/shared/domain";
import type { Clock } from "@/shared/application/ports";
import {
  TransactionSort,
  type Transaction,
  type TransactionRepository,
} from "@/features/transactions/domain";
import {
  ALL_TRANSACTIONS_CATEGORY,
  type ListTransactionsInput,
  type TransactionDto,
  type TransactionListDto,
} from "../dtos/transaction-list.dto";

export const TRANSACTIONS_PAGE_SIZE = 10;

const DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatTransactionDate(date: Date): string {
  return DATE_FORMATTER.format(date);
}

export function toTransactionDto(
  tx: Transaction,
  currency: Currency,
): TransactionDto {
  return {
    id: tx.id,
    avatar: tx.avatar,
    name: tx.name,
    category: tx.category.value,
    dateIso: tx.date.toISOString(),
    formattedDate: formatTransactionDate(tx.date),
    amountCents: tx.amount.cents,
    formattedAmount: tx.amount.format(currency, { showSign: true }),
    isCredit: tx.isCredit(),
    recurring: tx.recurring,
  };
}

export class ListTransactionsUseCase {
  static readonly PAGE_SIZE = TRANSACTIONS_PAGE_SIZE;

  constructor(
    private readonly transactionRepository: TransactionRepository,
    private readonly clock?: Clock,
  ) {}

  async execute(input: ListTransactionsInput): Promise<TransactionListDto> {
    const userId = input.userId.trim();
    if (userId.length === 0) {
      throw new ValidationError("Authenticated userId is required.", {
        userId: "userId is required.",
      });
    }

    const currency = input.currencyCode
      ? Currency.fromCode(input.currencyCode)
      : Currency.default();

    const trimmedSearch = input.search?.trim() ?? "";
    const trimmedCategory = input.category?.trim() ?? "";
    const category =
      trimmedCategory.length === 0 ||
      trimmedCategory === ALL_TRANSACTIONS_CATEGORY
        ? null
        : TransactionCategory.create(trimmedCategory);

    const sort =
      input.sort && input.sort.trim().length > 0
        ? TransactionSort.from(input.sort)
        : TransactionSort.default();

    const requestedPage = input.page ?? Pagination.DEFAULT_PAGE;

    const shouldScopeByMonth =
      input.financialMonthStartDay !== undefined || input.month !== undefined;
    const isAllTime = input.month?.trim().toLowerCase() === "all";

    let dateRange: { start: Date; endExclusive: Date } | undefined;
    let monthNavigation:
      | (ReturnType<typeof FinancialMonth.resolve>["navigation"] & {
          readonly isAllTime: boolean;
        })
      | undefined;

    if (shouldScopeByMonth) {
      const startDay =
        input.financialMonthStartDay ?? DEFAULT_FINANCIAL_MONTH_START_DAY;
      const now = this.clock ? this.clock.now() : new Date();
      const resolved = FinancialMonth.resolve(
        isAllTime ? undefined : input.month,
        startDay,
        now,
      );
      monthNavigation = {
        ...resolved.navigation,
        isAllTime,
      };
      if (!isAllTime) {
        dateRange = {
          start: resolved.selected.startDate,
          endExclusive: resolved.selected.endDateExclusive,
        };
      }
    }

    const result = await this.transactionRepository.findPaginated({
      userId,
      search: trimmedSearch.length > 0 ? trimmedSearch : undefined,
      category,
      sort,
      page: requestedPage,
      pageSize: ListTransactionsUseCase.PAGE_SIZE,
      currency,
      dateRange,
    });

    const items: TransactionDto[] = result.items.map((tx) => ({
      id: tx.id,
      avatar: tx.avatar,
      name: tx.name,
      category: tx.category.value,
      dateIso: tx.date.toISOString(),
      formattedDate: formatTransactionDate(tx.date),
      amountCents: tx.amount.cents,
      formattedAmount: tx.amount.format(currency, { showSign: true }),
      isCredit: tx.isCredit(),
      recurring: tx.recurring,
    }));

    return {
      items,
      pagination: {
        page: result.pagination.page,
        pageSize: result.pagination.pageSize,
        totalItems: result.pagination.totalItems,
        totalPages: result.pagination.totalPages,
        hasPrevious: result.pagination.hasPrevious,
        hasNext: result.pagination.hasNext,
        pageDescriptors: result.pagination.getPageDescriptors(),
      },
      currencyCode: currency.code,
      ...(monthNavigation ? { monthNavigation } : {}),
      appliedFilters: {
        search: trimmedSearch,
        category: category ? category.value : ALL_TRANSACTIONS_CATEGORY,
        sort: sort.value,
        ...(isAllTime
          ? { month: "all" }
          : monthNavigation && !monthNavigation.isCurrentMonth
            ? { month: monthNavigation.activeMonthKey }
            : {}),
      },
    };
  }
}
