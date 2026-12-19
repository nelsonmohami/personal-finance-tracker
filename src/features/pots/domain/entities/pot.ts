import {
  Money,
  ThemeColor,
  ValidationError,
} from "@/shared/domain";
import { InsufficientPotFundsError } from "../errors/insufficient-pot-funds.error";

export interface PotProps {
  readonly id: string;
  readonly userId: string;
  readonly name: string;
  readonly target: Money;
  readonly total: Money;
  readonly theme: ThemeColor;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface CreatePotProps {
  readonly id: string;
  readonly userId: string;
  readonly name: string;
  readonly target: Money;
  readonly theme: ThemeColor;
  readonly now: Date;
}

export interface UpdatePotDetailsProps {
  readonly name: string;
  readonly target: Money;
  readonly theme: ThemeColor;
  readonly now: Date;
}

export interface PotProgressPreview {
  readonly mode: "deposit" | "withdraw";
  readonly projectedTotal: Money;
  readonly projectedPercentage: number;
  readonly basePercentage: number;
  readonly deltaPercentage: number;
}

export const POT_MAX_NAME_LENGTH = 30;

function assertNonEmptyId(value: string, field: "id" | "userId"): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new ValidationError(
      `Pot ${field} must not be empty.`,
      { [field]: `${field} is required.` },
      { field },
    );
  }
  return trimmed;
}

function assertValidName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    throw new ValidationError(
      "Pot name is required.",
      { name: "Pot name is required." },
      { received: name },
    );
  }
  if (trimmed.length > POT_MAX_NAME_LENGTH) {
    throw new ValidationError(
      `Pot name must be at most ${POT_MAX_NAME_LENGTH} characters.`,
      { name: `Pot name must be ${POT_MAX_NAME_LENGTH} characters or fewer.` },
      { receivedLength: trimmed.length, maxLength: POT_MAX_NAME_LENGTH },
    );
  }
  return trimmed;
}

function assertPositiveTarget(target: Money): Money {
  if (!target.isPositive()) {
    throw new ValidationError(
      "Pot target must be strictly greater than zero.",
      { target: "Target must be greater than zero." },
      { receivedCents: target.cents },
    );
  }
  return target;
}

function assertNonNegativeTotal(total: Money): Money {
  if (total.isNegative()) {
    throw new ValidationError(
      "Pot total cannot be negative.",
      { total: "Pot total cannot be negative." },
      { receivedCents: total.cents },
    );
  }
  return total;
}

function assertPositiveAmount(
  amount: Money,
  operation: "deposit" | "withdraw",
): void {
  if (!amount.isPositive()) {
    throw new ValidationError(
      `Pot ${operation} amount must be strictly greater than zero.`,
      { amount: "Amount must be greater than zero." },
      { receivedCents: amount.cents },
    );
  }
}

function assertValidDate(date: Date, field: string): Date {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new ValidationError(`Invalid pot ${field} timestamp.`, {
      [field]: "Must be a valid date.",
    });
  }
  return new Date(date.getTime());
}

export class Pot {
  static readonly MAX_NAME_LENGTH = POT_MAX_NAME_LENGTH;

  private readonly _id: string;
  private readonly _userId: string;
  private _name: string;
  private _target: Money;
  private _total: Money;
  private _theme: ThemeColor;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  private constructor(props: PotProps) {
    this._id = assertNonEmptyId(props.id, "id");
    this._userId = assertNonEmptyId(props.userId, "userId");
    this._name = assertValidName(props.name);
    this._target = assertPositiveTarget(props.target);
    this._total = assertNonNegativeTotal(props.total);
    this._theme = props.theme;
    this._createdAt = assertValidDate(props.createdAt, "createdAt");
    this._updatedAt = assertValidDate(props.updatedAt, "updatedAt");
  }

  static create(props: CreatePotProps): Pot {
    return new Pot({
      id: props.id,
      userId: props.userId,
      name: props.name,
      target: props.target,
      total: Money.zero(),
      theme: props.theme,
      createdAt: props.now,
      updatedAt: props.now,
    });
  }

  static reconstitute(props: PotProps): Pot {
    return new Pot(props);
  }

  get id(): string {
    return this._id;
  }

  get userId(): string {
    return this._userId;
  }

  get name(): string {
    return this._name;
  }

  get target(): Money {
    return this._target;
  }

  get total(): Money {
    return this._total;
  }

  get theme(): ThemeColor {
    return this._theme;
  }

  get createdAt(): Date {
    return new Date(this._createdAt.getTime());
  }

  get updatedAt(): Date {
    return new Date(this._updatedAt.getTime());
  }

  savedPercentage(): number {
    return Math.min(100, this._total.percentageOf(this._target));
  }

  updateDetails(props: UpdatePotDetailsProps): void {
    const nextName = assertValidName(props.name);
    const nextTarget = assertPositiveTarget(props.target);
    const nextUpdatedAt = assertValidDate(props.now, "updatedAt");

    this._name = nextName;
    this._target = nextTarget;
    this._theme = props.theme;
    this._updatedAt = nextUpdatedAt;
  }

  deposit(amount: Money, now: Date = new Date()): void {
    assertPositiveAmount(amount, "deposit");
    const nextUpdatedAt = assertValidDate(now, "updatedAt");

    this._total = this._total.add(amount);
    this._updatedAt = nextUpdatedAt;
  }

  withdraw(amount: Money, now: Date = new Date()): void {
    assertPositiveAmount(amount, "withdraw");
    const nextUpdatedAt = assertValidDate(now, "updatedAt");

    if (amount.greaterThan(this._total)) {
      throw new InsufficientPotFundsError(this._total.cents, amount.cents);
    }

    this._total = this._total.subtract(amount);
    this._updatedAt = nextUpdatedAt;
  }

  previewProgress(
    mode: "deposit" | "withdraw",
    amount: Money,
  ): PotProgressPreview {
    const currentPercent = this.savedPercentage();

    if (amount.isNegative() || amount.isZero()) {
      return {
        mode,
        projectedTotal: this._total,
        projectedPercentage: currentPercent,
        basePercentage: currentPercent,
        deltaPercentage: 0,
      };
    }

    if (mode === "deposit") {
      const projectedTotal = this._total.add(amount);
      const projectedPercentage = Math.min(
        100,
        projectedTotal.percentageOf(this._target),
      );
      return {
        mode,
        projectedTotal,
        projectedPercentage,
        basePercentage: currentPercent,
        deltaPercentage: Math.max(0, projectedPercentage - currentPercent),
      };
    }

    const clampedWithdraw = amount.greaterThan(this._total)
      ? this._total
      : amount;
    const projectedTotal = this._total.subtract(clampedWithdraw);
    const projectedPercentage = Math.min(
      100,
      projectedTotal.percentageOf(this._target),
    );
    return {
      mode,
      projectedTotal,
      projectedPercentage,
      basePercentage: projectedPercentage,
      deltaPercentage: Math.max(0, currentPercent - projectedPercentage),
    };
  }
}
