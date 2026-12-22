import {
  Money,
  TransactionCategory,
  ValidationError,
} from "@/shared/domain";

export const TRANSACTION_SOURCES = [
  "manual",
  "csv_import",
  "pdf_import",
  "bank_sync",
] as const;

export type TransactionSource = (typeof TRANSACTION_SOURCES)[number];

export interface TransactionProps {
  readonly id: string;
  readonly userId: string;
  readonly avatar: string;
  readonly name: string;
  readonly category: TransactionCategory;
  readonly date: Date;
  readonly amount: Money;
  readonly recurring: boolean;
  readonly source?: TransactionSource;
  readonly externalId?: string | null;
  readonly createdAt: Date;
}

function assertNonEmptyText(
  value: string,
  field: "id" | "userId" | "name",
): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new ValidationError(
      `Transaction ${field} must not be empty.`,
      { [field]: `${field} is required.` },
      { field },
    );
  }
  return trimmed;
}

function assertValidDate(value: Date, field: "date" | "createdAt"): Date {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    throw new ValidationError(
      `Invalid transaction ${field} timestamp.`,
      { [field]: `Must be a valid date.` },
      { field },
    );
  }
  return new Date(value.getTime());
}

export class Transaction {
  readonly id: string;
  readonly userId: string;
  readonly avatar: string;
  readonly name: string;
  readonly category: TransactionCategory;
  private readonly _date: Date;
  readonly amount: Money;
  readonly recurring: boolean;
  readonly source: TransactionSource;
  readonly externalId: string | null;
  private readonly _createdAt: Date;

  private constructor(props: TransactionProps) {
    this.id = assertNonEmptyText(props.id, "id");
    this.userId = assertNonEmptyText(props.userId, "userId");
    this.avatar = props.avatar.trim();
    this.name = assertNonEmptyText(props.name, "name");
    this.category = props.category;
    this._date = assertValidDate(props.date, "date");
    this.amount = props.amount;
    this.recurring = Boolean(props.recurring);
    this.source = props.source ?? "manual";
    const trimmedExternalId = props.externalId?.trim() ?? "";
    this.externalId = trimmedExternalId.length > 0 ? trimmedExternalId : null;
    this._createdAt = assertValidDate(props.createdAt, "createdAt");
    Object.freeze(this);
  }

  static create(props: TransactionProps): Transaction {
    return new Transaction(props);
  }

  static reconstitute(props: TransactionProps): Transaction {
    return new Transaction(props);
  }

  get date(): Date {
    return new Date(this._date.getTime());
  }

  get createdAt(): Date {
    return new Date(this._createdAt.getTime());
  }

  isCredit(): boolean {
    return this.amount.isPositive();
  }

  isDebit(): boolean {
    return this.amount.isNegative();
  }
}
