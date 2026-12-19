import {
  Money,
  TransactionCategory,
  type TransactionCategoryValue,
} from "@/shared/domain";
import { Transaction } from "@/features/transactions/domain";

export interface TransactionBuilderOverrides {
  readonly id?: string;
  readonly userId?: string;
  readonly avatar?: string;
  readonly name?: string;
  readonly category?: TransactionCategoryValue;
  readonly date?: Date | string;
  readonly amountCents?: number;
  readonly recurring?: boolean;
  readonly createdAt?: Date | string;
}

let sequence = 1;

export function resetTransactionBuilderSequence(): void {
  sequence = 1;
}

export function buildTransaction(
  overrides: TransactionBuilderOverrides = {},
): Transaction {
  const index = sequence;
  sequence += 1;

  const date =
    overrides.date instanceof Date
      ? overrides.date
      : new Date(overrides.date ?? "2024-08-19T14:23:11.000Z");

  const createdAt =
    overrides.createdAt instanceof Date
      ? overrides.createdAt
      : new Date(overrides.createdAt ?? date.getTime());

  return Transaction.create({
    id: overrides.id ?? `tx-${index}`,
    userId: overrides.userId ?? "user-1",
    avatar: overrides.avatar ?? "/assets/images/avatars/emma-richardson.jpg",
    name: overrides.name ?? `Vendor ${index}`,
    category: TransactionCategory.create(overrides.category ?? "General"),
    date,
    amount: Money.fromCents(overrides.amountCents ?? -2500),
    recurring: overrides.recurring ?? false,
    createdAt,
  });
}
