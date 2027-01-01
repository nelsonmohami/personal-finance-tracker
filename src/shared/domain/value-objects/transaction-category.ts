import { ValidationError } from "../errors/validation.error";

export const TRANSACTION_CATEGORIES = [
  "Entertainment",
  "Bills",
  "Groceries",
  "Dining Out",
  "Transportation",
  "Personal Care",
  "Education",
  "Lifestyle",
  "Shopping",
  "General",
  "Pots",
] as const;

export type TransactionCategoryValue = (typeof TRANSACTION_CATEGORIES)[number];

const CATEGORY_SET: ReadonlySet<string> = new Set(TRANSACTION_CATEGORIES);

export class TransactionCategory {
  readonly value: TransactionCategoryValue;

  private static readonly INSTANCES: ReadonlyMap<
    TransactionCategoryValue,
    TransactionCategory
  > = new Map(
    TRANSACTION_CATEGORIES.map((value) => [
      value,
      new TransactionCategory(value),
    ]),
  );

  private static readonly ALL_CATEGORIES: readonly TransactionCategory[] =
    Object.freeze(
      TRANSACTION_CATEGORIES.map(
        (value) => TransactionCategory.INSTANCES.get(value)!,
      ),
    );

  private constructor(value: TransactionCategoryValue) {
    this.value = value;
    Object.freeze(this);
  }

  static create(value: string): TransactionCategory {
    if (!TransactionCategory.isValid(value)) {
      throw new ValidationError(
        `Invalid transaction category: "${value}".`,
        { category: `Unsupported transaction category "${value}".` },
        { received: value, supportedCategories: TRANSACTION_CATEGORIES },
      );
    }

    return TransactionCategory.INSTANCES.get(value)!;
  }

  static isValid(value: string): value is TransactionCategoryValue {
    return CATEGORY_SET.has(value);
  }

  static all(): readonly TransactionCategory[] {
    return TransactionCategory.ALL_CATEGORIES;
  }

  equals(other: TransactionCategory): boolean {
    return this.value === other.value;
  }

  toString(): TransactionCategoryValue {
    return this.value;
  }
}
