import { Money, ValidationError } from "@/shared/domain";
import { InsufficientFundsError } from "../errors/insufficient-funds.error";

export interface AccountBalanceProps {
  readonly id: string;
  readonly userId: string;
  readonly current: Money;
  readonly income: Money;
  readonly expenses: Money;
  readonly updatedAt: Date;
}

function assertNonEmptyIdentifier(value: string, field: "id" | "userId"): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new ValidationError(
      `AccountBalance ${field} must not be empty.`,
      { [field]: `${field} is required.` },
    );
  }
  return trimmed;
}

function assertValidDate(date: Date, field: string): Date {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new ValidationError(`Invalid ${field} timestamp.`, {
      [field]: "Must be a valid date.",
    });
  }
  return new Date(date.getTime());
}

function assertNonNegativeMoney(
  money: Money,
  field: "current" | "income" | "expenses",
): Money {
  if (money.isNegative()) {
    throw new ValidationError(
      `AccountBalance ${field} cannot be negative.`,
      { [field]: `${field} must be non-negative.` },
      { receivedCents: money.cents },
    );
  }
  return money;
}

function assertPositiveTransferAmount(amount: Money, operation: "debit" | "credit"): void {
  if (!amount.isPositive()) {
    throw new ValidationError(
      `AccountBalance ${operation} amount must be strictly greater than zero.`,
      { amount: "Amount must be greater than zero." },
      { receivedCents: amount.cents },
    );
  }
}

export class AccountBalance {
  private readonly _id: string;
  private readonly _userId: string;
  private _current: Money;
  private readonly _income: Money;
  private readonly _expenses: Money;
  private _updatedAt: Date;

  private constructor(props: AccountBalanceProps) {
    this._id = assertNonEmptyIdentifier(props.id, "id");
    this._userId = assertNonEmptyIdentifier(props.userId, "userId");
    this._current = assertNonNegativeMoney(props.current, "current");
    this._income = assertNonNegativeMoney(props.income, "income");
    this._expenses = assertNonNegativeMoney(props.expenses, "expenses");
    this._updatedAt = assertValidDate(props.updatedAt, "updatedAt");
  }

  static create(props: AccountBalanceProps): AccountBalance {
    return new AccountBalance(props);
  }

  static reconstitute(props: AccountBalanceProps): AccountBalance {
    return new AccountBalance(props);
  }

  get id(): string {
    return this._id;
  }

  get userId(): string {
    return this._userId;
  }

  get current(): Money {
    return this._current;
  }

  get income(): Money {
    return this._income;
  }

  get expenses(): Money {
    return this._expenses;
  }

  get updatedAt(): Date {
    return new Date(this._updatedAt.getTime());
  }

  debit(amount: Money, now: Date = new Date()): void {
    assertPositiveTransferAmount(amount, "debit");
    const nextUpdatedAt = assertValidDate(now, "updatedAt");

    if (amount.greaterThan(this._current)) {
      throw new InsufficientFundsError(this._current.cents, amount.cents);
    }

    this._current = this._current.subtract(amount);
    this._updatedAt = nextUpdatedAt;
  }

  credit(amount: Money, now: Date = new Date()): void {
    assertPositiveTransferAmount(amount, "credit");
    const nextUpdatedAt = assertValidDate(now, "updatedAt");

    this._current = this._current.add(amount);
    this._updatedAt = nextUpdatedAt;
  }
}
