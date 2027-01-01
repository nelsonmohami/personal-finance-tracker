import { Currency } from "@/shared/domain";
import { users } from "@/infrastructure/db/schema";
import { Email, User } from "@/features/identity/domain";

export type UserRow = typeof users.$inferSelect;

export class UserMapper {
  static toDomain(row: UserRow): User {
    return User.reconstitute({
      id: row.id,
      name: row.name,
      email: Email.create(row.email),
      image: row.image ?? null,
      currency: Currency.fromCode(row.currency),
      financialMonthStartDay: row.financialMonthStartDay,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
