import {
  Money,
  ThemeColor,
  TransactionCategory,
  ValidationError,
} from "@/shared/domain";

export interface BudgetProps {
  readonly id: string;
  readonly userId: string;
  readonly category: TransactionCategory;
  readonly maximum: Money;
  readonly theme: ThemeColor;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface CreateBudgetProps {
  readonly id: string;
  readonly userId: string;
  readonly category: TransactionCategory;
  readonly maximum: Money;
  readonly theme: ThemeColor;
  readonly now: Date;
}

export interface UpdateBudgetDetailsProps {
  readonly category: TransactionCategory;
  readonly maximum: Money;
  readonly theme: ThemeColor;
  readonly now: Date;
}

function assertNonEmptyId(value: string, field: "id" | "userId"): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new ValidationError(
      `Budget ${field} must not be empty.`,
      { [field]: `${field} is required.` },
      { field },
    );
  }
  return trimmed;
}

function assertPositiveMaximum(maximum: Money): Money {
  if (!maximum.isPositive()) {
    throw new ValidationError(
      "Budget maximum must be strictly greater than zero.",
      { maximum: "Maximum spend must be greater than zero." },
      { receivedCents: maximum.cents },
    );
  }
  return maximum;
}

function assertValidDate(date: Date, field: string): Date {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new ValidationError(`Invalid budget ${field} timestamp.`, {
      [field]: "Must be a valid date.",
    });
  }
  return new Date(date.getTime());
}

export class Budget {
  private readonly _id: string;
  private readonly _userId: string;
  private _category: TransactionCategory;
  private _maximum: Money;
  private _theme: ThemeColor;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  private constructor(props: BudgetProps) {
    this._id = assertNonEmptyId(props.id, "id");
    this._userId = assertNonEmptyId(props.userId, "userId");
    this._category = props.category;
    this._maximum = assertPositiveMaximum(props.maximum);
    this._theme = props.theme;
    this._createdAt = assertValidDate(props.createdAt, "createdAt");
    this._updatedAt = assertValidDate(props.updatedAt, "updatedAt");
  }

  static create(props: CreateBudgetProps): Budget {
    return new Budget({
      id: props.id,
      userId: props.userId,
      category: props.category,
      maximum: props.maximum,
      theme: props.theme,
      createdAt: props.now,
      updatedAt: props.now,
    });
  }

  static reconstitute(props: BudgetProps): Budget {
    return new Budget(props);
  }

  get id(): string {
    return this._id;
  }

  get userId(): string {
    return this._userId;
  }

  get category(): TransactionCategory {
    return this._category;
  }

  get maximum(): Money {
    return this._maximum;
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

  updateDetails(props: UpdateBudgetDetailsProps): void {
    const nextMaximum = assertPositiveMaximum(props.maximum);
    const nextUpdatedAt = assertValidDate(props.now, "updatedAt");

    this._category = props.category;
    this._maximum = nextMaximum;
    this._theme = props.theme;
    this._updatedAt = nextUpdatedAt;
  }
}
