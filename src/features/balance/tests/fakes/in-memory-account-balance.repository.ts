import type { TransactionContext } from "@/shared/domain";
import {
  AccountBalance,
  type AccountBalanceRepository,
} from "@/features/balance/domain";

function cloneBalance(balance: AccountBalance): AccountBalance {
  return AccountBalance.reconstitute({
    id: balance.id,
    userId: balance.userId,
    current: balance.current,
    income: balance.income,
    expenses: balance.expenses,
    updatedAt: balance.updatedAt,
  });
}

export class InMemoryAccountBalanceRepository
  implements AccountBalanceRepository
{
  private readonly store = new Map<string, AccountBalance>();

  seed(balance: AccountBalance): void {
    this.store.set(balance.userId, cloneBalance(balance));
  }

  clear(): void {
    this.store.clear();
  }

  async findByUserId(
    userId: string,
    _tx?: TransactionContext,
  ): Promise<AccountBalance | null> {
    void _tx;
    const found = this.store.get(userId);
    return found ? cloneBalance(found) : null;
  }

  async save(
    balance: AccountBalance,
    _tx?: TransactionContext,
  ): Promise<void> {
    void _tx;
    this.store.set(balance.userId, cloneBalance(balance));
  }
}
