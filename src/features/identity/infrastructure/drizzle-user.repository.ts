import { and, eq, isNotNull } from "drizzle-orm";
import {
  Currency,
  NotFoundError,
  type TransactionContext,
} from "@/shared/domain";
import type { Database } from "@/infrastructure/db/client";
import { accounts, users } from "@/infrastructure/db/schema";
import { resolveDbClient } from "@/infrastructure/db/unit-of-work";
import type {
  Email,
  UpdateUserProfileData,
  User,
  UserRepository,
} from "@/features/identity/domain";
import { UserMapper } from "./mappers/user.mapper";

export class DrizzleUserRepository implements UserRepository {
  constructor(private readonly db: Database) {}

  async findById(
    id: string,
    tx?: TransactionContext,
  ): Promise<User | null> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    const row = rows[0];
    return row ? UserMapper.toDomain(row) : null;
  }

  async findByEmail(
    email: Email,
    tx?: TransactionContext,
  ): Promise<User | null> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .select()
      .from(users)
      .where(eq(users.email, email.value))
      .limit(1);

    const row = rows[0];
    return row ? UserMapper.toDomain(row) : null;
  }

  async updateCurrency(
    userId: string,
    currency: Currency,
    updatedAt: Date,
    tx?: TransactionContext,
  ): Promise<User> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .update(users)
      .set({
        currency: currency.code,
        updatedAt,
      })
      .where(eq(users.id, userId))
      .returning();

    const updated = rows[0];
    if (!updated) {
      throw new NotFoundError("User account not found.", { userId });
    }

    return UserMapper.toDomain(updated);
  }

  async updateFinancialMonthStartDay(
    userId: string,
    financialMonthStartDay: number,
    updatedAt: Date,
    tx?: TransactionContext,
  ): Promise<User> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .update(users)
      .set({
        financialMonthStartDay,
        updatedAt,
      })
      .where(eq(users.id, userId))
      .returning();

    const updated = rows[0];
    if (!updated) {
      throw new NotFoundError("User account not found.", { userId });
    }

    return UserMapper.toDomain(updated);
  }

  async updateProfile(
    userId: string,
    data: UpdateUserProfileData,
    updatedAt: Date,
    tx?: TransactionContext,
  ): Promise<User> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .update(users)
      .set({
        name: data.name,
        image: data.image,
        updatedAt,
      })
      .where(eq(users.id, userId))
      .returning();

    const updated = rows[0];
    if (!updated) {
      throw new NotFoundError("User account not found.", { userId });
    }

    return UserMapper.toDomain(updated);
  }

  async hasCredentialPassword(
    userId: string,
    tx?: TransactionContext,
  ): Promise<boolean> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .select({ id: accounts.id })
      .from(accounts)
      .where(
        and(
          eq(accounts.userId, userId),
          eq(accounts.providerId, "credential"),
          isNotNull(accounts.password),
        ),
      )
      .limit(1);

    return rows.length > 0;
  }

  async deleteById(id: string, tx?: TransactionContext): Promise<void> {
    const executor = resolveDbClient(this.db, tx);
    await executor.delete(users).where(eq(users.id, id));
  }
}
