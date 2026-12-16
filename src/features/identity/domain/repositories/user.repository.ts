import type { Currency, TransactionContext } from "@/shared/domain";
import type { User } from "../entities/user";
import type { Email } from "../value-objects/email";

export interface UserRepository {
  findById(id: string, tx?: TransactionContext): Promise<User | null>;
  findByEmail(email: Email, tx?: TransactionContext): Promise<User | null>;
  updateCurrency(
    userId: string,
    currency: Currency,
    updatedAt: Date,
    tx?: TransactionContext,
  ): Promise<User>;
  deleteById(id: string, tx?: TransactionContext): Promise<void>;
}
