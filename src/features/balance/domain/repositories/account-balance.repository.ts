import type { TransactionContext } from "@/shared/domain";
import type { AccountBalance } from "../entities/account-balance";

export interface AccountBalanceRepository {
  findByUserId(
    userId: string,
    tx?: TransactionContext,
  ): Promise<AccountBalance | null>;
  save(balance: AccountBalance, tx?: TransactionContext): Promise<void>;
}
