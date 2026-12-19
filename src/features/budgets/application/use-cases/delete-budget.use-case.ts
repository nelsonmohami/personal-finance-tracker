import { NotFoundError } from "@/shared/domain";
import type { BudgetRepository } from "@/features/budgets/domain";
import type { DeleteBudgetInput } from "../dtos/budget.dto";

export class DeleteBudgetUseCase {
  constructor(private readonly budgetRepository: BudgetRepository) {}

  async execute(input: DeleteBudgetInput): Promise<void> {
    const deleted = await this.budgetRepository.delete(input.userId, input.id);
    if (!deleted) {
      throw new NotFoundError("Budget not found.", { budgetId: input.id });
    }
  }
}
