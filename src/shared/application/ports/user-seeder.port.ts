import type { TransactionContext } from "./unit-of-work";

export interface UserSeederPort {
  seedStarterData(userId: string, tx?: TransactionContext): Promise<void>;
  initializeEmptyAccount(
    userId: string,
    initialBalanceCents?: number,
    tx?: TransactionContext,
  ): Promise<void>;
  resetAccountData(userId: string, tx?: TransactionContext): Promise<void>;
}
