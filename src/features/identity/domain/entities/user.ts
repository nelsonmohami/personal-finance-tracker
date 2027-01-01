import {
  Currency,
  DEFAULT_FINANCIAL_MONTH_START_DAY,
  ValidationError,
  assertValidFinancialMonthStartDay,
} from "@/shared/domain";
import type { Email } from "../value-objects/email";

export const USER_MAX_NAME_LENGTH = 60;

export interface UserProps {
  readonly id: string;
  readonly name: string;
  readonly email: Email;
  readonly image?: string | null;
  readonly currency?: Currency;
  readonly financialMonthStartDay?: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

function assertNonEmptyId(value: string): string {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (trimmed.length === 0) {
    throw new ValidationError("User id is required.", {
      id: "User id is required.",
    });
  }
  return trimmed;
}

function assertValidName(value: string): string {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (trimmed.length === 0) {
    throw new ValidationError("Name is required.", {
      name: "Name is required.",
    });
  }
  if (trimmed.length > USER_MAX_NAME_LENGTH) {
    throw new ValidationError(
      `Name must be at most ${USER_MAX_NAME_LENGTH} characters.`,
      { name: `Name must be ${USER_MAX_NAME_LENGTH} characters or fewer.` },
      { receivedLength: trimmed.length, maxLength: USER_MAX_NAME_LENGTH },
    );
  }
  return trimmed;
}

function normalizeImage(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function assertValidDate(date: Date, field: string): Date {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new ValidationError(`Invalid ${field} timestamp.`, {
      [field]: "Must be a valid date.",
    });
  }
  return new Date(date.getTime());
}

export class User {
  static readonly MAX_NAME_LENGTH = USER_MAX_NAME_LENGTH;

  private readonly _id: string;
  private _name: string;
  private readonly _email: Email;
  private _image: string | null;
  private _currency: Currency;
  private _financialMonthStartDay: number;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  private constructor(props: UserProps) {
    this._id = assertNonEmptyId(props.id);
    this._name = assertValidName(props.name);
    this._email = props.email;
    this._image = normalizeImage(props.image);
    this._currency = props.currency ?? Currency.default();
    this._financialMonthStartDay = assertValidFinancialMonthStartDay(
      props.financialMonthStartDay ?? DEFAULT_FINANCIAL_MONTH_START_DAY,
    );
    this._createdAt = assertValidDate(props.createdAt, "createdAt");
    this._updatedAt = assertValidDate(props.updatedAt, "updatedAt");
  }

  static create(props: UserProps): User {
    return new User(props);
  }

  static reconstitute(props: UserProps): User {
    return new User(props);
  }

  get id(): string {
    return this._id;
  }

  get name(): string {
    return this._name;
  }

  get email(): Email {
    return this._email;
  }

  get image(): string | null {
    return this._image;
  }

  get currency(): Currency {
    return this._currency;
  }

  get financialMonthStartDay(): number {
    return this._financialMonthStartDay;
  }

  get createdAt(): Date {
    return new Date(this._createdAt.getTime());
  }

  get updatedAt(): Date {
    return new Date(this._updatedAt.getTime());
  }

  rename(name: string, now: Date = new Date()): void {
    const nextName = assertValidName(name);
    const nextUpdatedAt = assertValidDate(now, "updatedAt");
    this._name = nextName;
    this._updatedAt = nextUpdatedAt;
  }

  changeImage(image: string | null, now: Date = new Date()): void {
    const nextUpdatedAt = assertValidDate(now, "updatedAt");
    this._image = normalizeImage(image);
    this._updatedAt = nextUpdatedAt;
  }

  changeCurrency(currency: Currency, now: Date = new Date()): void {
    const nextUpdatedAt = assertValidDate(now, "updatedAt");
    this._currency = currency;
    this._updatedAt = nextUpdatedAt;
  }

  changeFinancialMonthStartDay(
    startDay: number,
    now: Date = new Date(),
  ): void {
    const validStartDay = assertValidFinancialMonthStartDay(startDay);
    const nextUpdatedAt = assertValidDate(now, "updatedAt");
    this._financialMonthStartDay = validStartDay;
    this._updatedAt = nextUpdatedAt;
  }
}
