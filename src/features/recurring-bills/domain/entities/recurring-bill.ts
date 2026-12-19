import {
  Money,
  TransactionCategory,
  ValidationError,
} from "@/shared/domain";
import type { BillStatus } from "../value-objects/bill-status";

export interface RecurringBillProps {
  readonly id: string;
  readonly name: string;
  readonly avatar: string;
  readonly category: TransactionCategory;
  readonly amount: Money;
  readonly dueDay: number;
  readonly status: BillStatus;
  readonly latestTransactionDate: Date;
}

export function formatOrdinalDay(day: number): string {
  if (!Number.isSafeInteger(day) || day < 1 || day > 31) {
    throw new ValidationError(
      `Invalid recurring bill due day: ${String(day)}. Expected an integer between 1 and 31.`,
      { dueDay: "Due day must be between 1 and 31." },
      { received: day },
    );
  }

  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) {
    return `${day}th`;
  }

  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

function assertNonEmptyText(value: string, field: "id" | "name"): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new ValidationError(
      `RecurringBill ${field} must not be empty.`,
      { [field]: `${field} is required.` },
      { field },
    );
  }
  return trimmed;
}

function assertValidDate(date: Date): Date {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new ValidationError(
      "Invalid recurring bill latestTransactionDate.",
      { latestTransactionDate: "Must be a valid Date." },
    );
  }
  return new Date(date.getTime());
}

export class RecurringBill {
  readonly id: string;
  readonly name: string;
  readonly avatar: string;
  readonly category: TransactionCategory;
  readonly amount: Money;
  readonly dueDay: number;
  readonly dueDateLabel: string;
  readonly status: BillStatus;
  private readonly _latestTransactionDate: Date;

  private constructor(props: RecurringBillProps) {
    this.id = assertNonEmptyText(props.id, "id");
    this.name = assertNonEmptyText(props.name, "name");
    this.avatar = props.avatar.trim();
    this.category = props.category;

    if (props.amount.isNegative()) {
      throw new ValidationError(
        "RecurringBill amount must be a non-negative magnitude.",
        { amount: "Bill amount must be non-negative." },
        { receivedCents: props.amount.cents },
      );
    }
    this.amount = props.amount;

    this.dueDateLabel = `Monthly - ${formatOrdinalDay(props.dueDay)}`;
    this.dueDay = props.dueDay;
    this.status = props.status;
    this._latestTransactionDate = assertValidDate(props.latestTransactionDate);
    Object.freeze(this);
  }

  static create(props: RecurringBillProps): RecurringBill {
    return new RecurringBill(props);
  }

  get latestTransactionDate(): Date {
    return new Date(this._latestTransactionDate.getTime());
  }
}
