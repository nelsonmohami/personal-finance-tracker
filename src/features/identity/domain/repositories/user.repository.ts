import type { Currency, TransactionContext } from "@/shared/domain";
import type { User } from "../entities/user";
import type { Email } from "../value-objects/email";

export interface UpdateUserProfileData {
  readonly name: string;
  readonly image: string | null;
}

export interface UserRepository {
  findById(id: string, tx?: TransactionContext): Promise<User | null>;
  findByEmail(email: Email, tx?: TransactionContext): Promise<User | null>;
  updateCurrency(
    userId: string,
    currency: Currency,
    updatedAt: Date,
    tx?: TransactionContext,
  ): Promise<User>;
  updateFinancialMonthStartDay(
    userId: string,
    financialMonthStartDay: number,
    updatedAt: Date,
    tx?: TransactionContext,
  ): Promise<User>;
  updateProfile(
    userId: string,
    data: UpdateUserProfileData,
    updatedAt: Date,
    tx?: TransactionContext,
  ): Promise<User>;
  hasCredentialPassword(
    userId: string,
    tx?: TransactionContext,
  ): Promise<boolean>;
  deleteById(id: string, tx?: TransactionContext): Promise<void>;
}
