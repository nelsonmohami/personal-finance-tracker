import type { TransactionContext } from "./unit-of-work";

export interface UserSeederPort {
  seedStarterData(userId: string, tx?: TransactionContext): Promise<void>;
}
