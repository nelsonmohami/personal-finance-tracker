import { NotFoundError } from "@/shared/domain";
import type { AccountBalanceRepository } from "@/features/balance/domain";
import type { AccountBalanceDto } from "../dtos/account-balance.dto";

export class GetAccountBalanceUseCase {
  constructor(
    private readonly accountBalanceRepository: AccountBalanceRepository,
  ) {}

  async execute(userId: string): Promise<AccountBalanceDto> {
    const balance = await this.accountBalanceRepository.findByUserId(userId);
    if (!balance) {
      throw new NotFoundError("Account balance not found.", { userId });
    }

    return {
      id: balance.id,
      userId: balance.userId,
      currentCents: balance.current.cents,
      incomeCents: balance.income.cents,
      expensesCents: balance.expenses.cents,
      updatedAt: balance.updatedAt,
    };
  }
}
