import {
  Currency,
  DEFAULT_FINANCIAL_MONTH_START_DAY,
  FinancialMonth,
  Money,
  ReferenceDatePolicy,
  ValidationError,
} from "@/shared/domain";
import type { Clock } from "@/shared/application/ports";
import type { TransactionRepository } from "@/features/transactions/domain";
import {
  RecurringBillSort,
  RecurringBillStatusPolicy,
  type RecurringBill,
} from "@/features/recurring-bills/domain";
import type {
  ListRecurringBillsInput,
  RecurringBillDto,
  RecurringBillsListDto,
  RecurringBillsSummaryDto,
} from "../dtos/recurring-bills.dto";

function compareByTieBreaker(a: RecurringBill, b: RecurringBill): number {
  const dayDiff = a.dueDay - b.dueDay;
  if (dayDiff !== 0) {
    return dayDiff;
  }
  const nameDiff = a.name.localeCompare(b.name, undefined, {
    sensitivity: "base",
  });
  if (nameDiff !== 0) {
    return nameDiff;
  }
  return a.id.localeCompare(b.id);
}

function compareBills(
  a: RecurringBill,
  b: RecurringBill,
  sort: RecurringBillSort,
): number {
  switch (sort.value) {
    case "latest": {
      const diff = a.dueDay - b.dueDay;
      return diff !== 0 ? diff : compareByTieBreaker(a, b);
    }
    case "oldest": {
      const diff = b.dueDay - a.dueDay;
      return diff !== 0 ? diff : compareByTieBreaker(a, b);
    }
    case "atoz": {
      const diff = a.name.localeCompare(b.name, undefined, {
        sensitivity: "base",
      });
      return diff !== 0 ? diff : compareByTieBreaker(a, b);
    }
    case "ztoa": {
      const diff = b.name.localeCompare(a.name, undefined, {
        sensitivity: "base",
      });
      return diff !== 0 ? diff : compareByTieBreaker(a, b);
    }
    case "highest": {
      const diff = b.amount.cents - a.amount.cents;
      return diff !== 0 ? diff : compareByTieBreaker(a, b);
    }
    case "lowest": {
      const diff = a.amount.cents - b.amount.cents;
      return diff !== 0 ? diff : compareByTieBreaker(a, b);
    }
  }
}

function buildSummary(
  allBills: readonly RecurringBill[],
  currency: Currency,
): RecurringBillsSummaryDto {
  let totalBills = Money.zero();
  let paidCount = 0;
  let paidTotal = Money.zero();
  let upcomingCount = 0;
  let upcomingTotal = Money.zero();
  let dueSoonCount = 0;
  let dueSoonTotal = Money.zero();

  for (const bill of allBills) {
    totalBills = totalBills.add(bill.amount);

    if (bill.status.isPaid()) {
      paidCount += 1;
      paidTotal = paidTotal.add(bill.amount);
    }

    if (bill.status.countsTowardUpcoming()) {
      upcomingCount += 1;
      upcomingTotal = upcomingTotal.add(bill.amount);
    }

    if (bill.status.isDueSoon()) {
      dueSoonCount += 1;
      dueSoonTotal = dueSoonTotal.add(bill.amount);
    }
  }

  return {
    totalBillsCount: allBills.length,
    totalBillsCents: totalBills.cents,
    formattedTotalBills: totalBills.format(currency),
    paidCount,
    paidTotalCents: paidTotal.cents,
    formattedPaidTotal: paidTotal.format(currency),
    upcomingCount,
    upcomingTotalCents: upcomingTotal.cents,
    formattedUpcomingTotal: upcomingTotal.format(currency),
    dueSoonCount,
    dueSoonTotalCents: dueSoonTotal.cents,
    formattedDueSoonTotal: dueSoonTotal.format(currency),
  };
}

export class ListRecurringBillsUseCase {
  constructor(
    private readonly transactionRepository: TransactionRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    input: ListRecurringBillsInput,
  ): Promise<RecurringBillsListDto> {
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
    const sort =
      input.sort && input.sort.trim().length > 0
        ? RecurringBillSort.from(input.sort)
        : RecurringBillSort.default();

    const [recurringTransactions, latestTransactionDate] = await Promise.all([
      this.transactionRepository.findRecurringByUserId(userId),
      this.transactionRepository.findLatestTransactionDate(userId),
    ]);

    const now = this.clock.now();
    const referenceDate = ReferenceDatePolicy.resolve(
      latestTransactionDate,
      now,
    );

    const useExplicitFinancialMonth =
      input.financialMonthStartDay !== undefined || input.month !== undefined;
    const startDay =
      input.financialMonthStartDay ?? DEFAULT_FINANCIAL_MONTH_START_DAY;
    const resolvedMonth = FinancialMonth.resolve(
      input.month,
      startDay,
      useExplicitFinancialMonth ? now : referenceDate,
    );

    const allBills = resolvedMonth.navigation.isCurrentMonth
      ? RecurringBillStatusPolicy.evaluate(
          recurringTransactions,
          useExplicitFinancialMonth ? now : referenceDate,
          startDay,
        )
      : RecurringBillStatusPolicy.evaluateHistoricalPeriod(
          recurringTransactions,
          resolvedMonth.selected,
        );

    const summary = buildSummary(allBills, currency);

    const searchLower = trimmedSearch.toLowerCase();
    const filtered =
      searchLower.length > 0
        ? allBills.filter((bill) =>
            bill.name.toLowerCase().includes(searchLower),
          )
        : [...allBills];

    const sorted = [...filtered].sort((a, b) => compareBills(a, b, sort));

    const bills: RecurringBillDto[] = sorted.map((bill) => ({
      id: bill.id,
      name: bill.name,
      avatar: bill.avatar,
      category: bill.category.value,
      dueDay: bill.dueDay,
      dueDateLabel: bill.dueDateLabel,
      amountCents: bill.amount.cents,
      formattedAmount: bill.amount.format(currency),
      status: bill.status.value,
      statusLabel: bill.status.label,
      latestTransactionDateIso: bill.latestTransactionDate.toISOString(),
    }));

    return {
      bills,
      summary,
      referenceDateIso: referenceDate.toISOString(),
      monthNavigation: resolvedMonth.navigation,
      currencyCode: currency.code,
      appliedFilters: {
        search: trimmedSearch,
        sort: sort.value,
        ...(!resolvedMonth.navigation.isCurrentMonth
          ? { month: resolvedMonth.navigation.activeMonthKey }
          : {}),
      },
    };
  }
}
