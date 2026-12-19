import {
  Currency,
  Money,
  NotFoundError,
  ThemeColor,
  TransactionCategory,
} from "@/shared/domain";
import type { Clock } from "@/shared/application/ports";
import {
  DuplicateBudgetCategoryError,
  type BudgetRepository,
} from "@/features/budgets/domain";
import type { BudgetDto, UpdateBudgetInput } from "../dtos/budget.dto";
import { toBudgetDto } from "./create-budget.use-case";

export class UpdateBudgetUseCase {
  constructor(
    private readonly budgetRepository: BudgetRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: UpdateBudgetInput): Promise<BudgetDto> {
    const currency = input.currencyCode
      ? Currency.fromCode(input.currencyCode)
      : Currency.default();

    const budget = await this.budgetRepository.findById(input.userId, input.id);
    if (!budget) {
      throw new NotFoundError("Budget not found.", { budgetId: input.id });
    }

    const nextCategory = TransactionCategory.create(input.category);
    const nextMaximum = Money.fromDecimal(input.maximumDecimal);
    const nextTheme = ThemeColor.fromHex(input.themeHex);

    if (!budget.category.equals(nextCategory)) {
      const conflict = await this.budgetRepository.existsByCategory(
        input.userId,
        nextCategory,
        budget.id,
      );
      if (conflict) {
        throw new DuplicateBudgetCategoryError(nextCategory.value);
      }
    }

    budget.updateDetails({
      category: nextCategory,
      maximum: nextMaximum,
      theme: nextTheme,
      now: this.clock.now(),
    });

    await this.budgetRepository.save(budget);
    return toBudgetDto(budget, currency);
  }
}
