import { randomUUID } from "node:crypto";
import {
  Currency,
  Money,
  ThemeColor,
  TransactionCategory,
} from "@/shared/domain";
import type { Clock } from "@/shared/application/ports";
import {
  Budget,
  DuplicateBudgetCategoryError,
  type BudgetRepository,
} from "@/features/budgets/domain";
import type { BudgetDto, CreateBudgetInput } from "../dtos/budget.dto";

export function toBudgetDto(budget: Budget, currency: Currency): BudgetDto {
  return {
    id: budget.id,
    category: budget.category.value,
    maximumCents: budget.maximum.cents,
    formattedMaximum: budget.maximum.format(currency),
    themeHex: budget.theme.hex,
    themeName: budget.theme.name,
    createdAtIso: budget.createdAt.toISOString(),
    updatedAtIso: budget.updatedAt.toISOString(),
  };
}

export class CreateBudgetUseCase {
  constructor(
    private readonly budgetRepository: BudgetRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: CreateBudgetInput): Promise<BudgetDto> {
    const currency = input.currencyCode
      ? Currency.fromCode(input.currencyCode)
      : Currency.default();
    const category = TransactionCategory.create(input.category);
    const maximum = Money.fromDecimal(input.maximumDecimal);
    const theme = ThemeColor.fromHex(input.themeHex);

    const alreadyExists = await this.budgetRepository.existsByCategory(
      input.userId,
      category,
    );
    if (alreadyExists) {
      throw new DuplicateBudgetCategoryError(category.value);
    }

    const budget = Budget.create({
      id: randomUUID(),
      userId: input.userId,
      category,
      maximum,
      theme,
      now: this.clock.now(),
    });

    await this.budgetRepository.save(budget);
    return toBudgetDto(budget, currency);
  }
}
