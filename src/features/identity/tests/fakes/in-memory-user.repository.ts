import type { Currency, TransactionContext } from "@/shared/domain";
import { NotFoundError } from "@/shared/domain";
import {
  Email,
  User,
  type UpdateUserProfileData,
  type UserRepository,
} from "@/features/identity/domain";

function cloneUser(user: User): User {
  return User.reconstitute({
    id: user.id,
    name: user.name,
    email: Email.create(user.email.value),
    image: user.image,
    currency: user.currency,
    financialMonthStartDay: user.financialMonthStartDay,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  });
}

export class InMemoryUserRepository implements UserRepository {
  private readonly usersById = new Map<string, User>();
  private readonly credentialPasswordByUserId = new Map<string, boolean>();

  seed(user: User, options?: { readonly hasCredentialPassword?: boolean }): void {
    this.usersById.set(user.id, cloneUser(user));
    if (options?.hasCredentialPassword !== undefined) {
      this.credentialPasswordByUserId.set(
        user.id,
        options.hasCredentialPassword,
      );
    }
  }

  setHasCredentialPassword(userId: string, hasPassword: boolean): void {
    this.credentialPasswordByUserId.set(userId, hasPassword);
  }

  clear(): void {
    this.usersById.clear();
    this.credentialPasswordByUserId.clear();
  }

  count(): number {
    return this.usersById.size;
  }

  async findById(
    id: string,
    _tx?: TransactionContext,
  ): Promise<User | null> {
    void _tx;
    const found = this.usersById.get(id);
    return found ? cloneUser(found) : null;
  }

  async findByEmail(
    email: Email,
    _tx?: TransactionContext,
  ): Promise<User | null> {
    void _tx;
    for (const user of this.usersById.values()) {
      if (user.email.equals(email)) {
        return cloneUser(user);
      }
    }
    return null;
  }

  async updateCurrency(
    userId: string,
    currency: Currency,
    updatedAt: Date,
    _tx?: TransactionContext,
  ): Promise<User> {
    void _tx;
    const found = this.usersById.get(userId);
    if (!found) {
      throw new NotFoundError("User not found.", { userId });
    }
    found.changeCurrency(currency, updatedAt);
    return cloneUser(found);
  }

  async updateFinancialMonthStartDay(
    userId: string,
    financialMonthStartDay: number,
    updatedAt: Date,
    _tx?: TransactionContext,
  ): Promise<User> {
    void _tx;
    const found = this.usersById.get(userId);
    if (!found) {
      throw new NotFoundError("User not found.", { userId });
    }
    found.changeFinancialMonthStartDay(financialMonthStartDay, updatedAt);
    return cloneUser(found);
  }

  async updateProfile(
    userId: string,
    data: UpdateUserProfileData,
    updatedAt: Date,
    _tx?: TransactionContext,
  ): Promise<User> {
    void _tx;
    const found = this.usersById.get(userId);
    if (!found) {
      throw new NotFoundError("User not found.", { userId });
    }
    found.rename(data.name, updatedAt);
    found.changeImage(data.image, updatedAt);
    return cloneUser(found);
  }

  async hasCredentialPassword(
    userId: string,
    _tx?: TransactionContext,
  ): Promise<boolean> {
    void _tx;
    return this.credentialPasswordByUserId.get(userId) ?? true;
  }

  async deleteById(id: string, _tx?: TransactionContext): Promise<void> {
    void _tx;
    this.usersById.delete(id);
    this.credentialPasswordByUserId.delete(id);
  }
}
