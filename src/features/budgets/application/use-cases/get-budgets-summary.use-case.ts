import { Currency, Money, ReferenceDatePolicy } from "@/shared/domain";
import type { Clock } from "@/shared/application/ports";
import type { TransactionRepository } from "@/features/transactions/domain";
import {
  BudgetSpendingService,
  type BudgetRepository,
  type BudgetTransactionInput,
} from "@/features/budgets/domain";
import type {
  BudgetsSummaryDto,
  BudgetSummaryItemDto,
  BudgetTransactionDto,
  GetBudgetsSummaryInput,
} from "../dtos/budget.dto";
import { toBudgetDto } from "./create-budget.use-case";

const DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function toBudgetTransactionDto(
  tx: BudgetTransactionInput,
  currency: Currency,
): BudgetTransactionDto {
  return {
    id: tx.id,
    avatar: tx.avatar,
    name: tx.name,
    category: tx.category.value,
    dateIso: tx.date.toISOString(),
    formattedDate: DATE_FORMATTER.format(tx.date),
    amountCents: tx.amount.cents,
    formattedAmount: tx.amount.format(currency, { showSign: true }),
    isCredit: tx.amount.isPositive(),
  };
}

export class GetBudgetsSummaryUseCase {
  constructor(
    private readonly budgetRepository: BudgetRepository,
    private readonly transactionRepository: TransactionRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: GetBudgetsSummaryInput): Promise<BudgetsSummaryDto> {
    const currency = input.currencyCode
      ? Currency.fromCode(input.currencyCode)
      : Currency.default();

    const [budgets, latestTransactionDate] = await Promise.all([
      this.budgetRepository.findAllByUserId(input.userId),
      this.transactionRepository.findLatestTransactionDate(input.userId),
    ]);

    const referenceDate = ReferenceDatePolicy.resolve(
      latestTransactionDate,
      this.clock.now(),
    );

    if (budgets.length === 0) {
      const zero = Money.zero();
      return {
        budgets: [],
        totalSpentCents: 0,
        formattedTotalSpent: zero.format(currency),
        totalLimitCents: 0,
        formattedTotalLimit: zero.format(currency),
        referenceDateIso: referenceDate.toISOString(),
        currencyCode: currency.code,
        currencySymbol: currency.symbol,
      };
    }

    const categories = budgets.map((budget) => budget.category);
    const transactions =
      await this.transactionRepository.findByUserIdAndCategories(
        input.userId,
        categories,
      );

    const txInputs: readonly BudgetTransactionInput[] = transactions.map(
      (tx) => ({
        id: tx.id,
        avatar: tx.avatar,
        name: tx.name,
        category: tx.category,
        date: tx.date,
        amount: tx.amount,
        createdAt: tx.createdAt,
      }),
    );

    let totalSpent = Money.zero();
    let totalLimit = Money.zero();

    const items: BudgetSummaryItemDto[] = budgets.map((budget) => {
      const spending = BudgetSpendingService.summarize(
        budget,
        txInputs,
        referenceDate,
      );

      totalSpent = totalSpent.add(spending.spent);
      totalLimit = totalLimit.add(budget.maximum);

      return {
        ...toBudgetDto(budget, currency),
        spentCents: spending.spent.cents,
        formattedSpent: spending.spent.format(currency),
        remainingCents: spending.remaining.cents,
        formattedRemaining: spending.remaining.format(currency),
        fillPercentage: spending.fillPercentage,
        latestTransactions: spending.latestTransactions.map((tx) =>
          toBudgetTransactionDto(tx, currency),
        ),
      };
    });

    return {
      budgets: items,
      totalSpentCents: totalSpent.cents,
      formattedTotalSpent: totalSpent.format(currency),
      totalLimitCents: totalLimit.cents,
      formattedTotalLimit: totalLimit.format(currency),
      referenceDateIso: referenceDate.toISOString(),
      currencyCode: currency.code,
      currencySymbol: currency.symbol,
    };
  }
}
