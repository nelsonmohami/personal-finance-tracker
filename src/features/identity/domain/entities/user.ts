import { Currency, ValidationError } from "@/shared/domain";
import type { Email } from "../value-objects/email";

export interface UserProps {
  readonly id: string;
  readonly name: string;
  readonly email: Email;
  readonly currency?: Currency;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

function assertNonEmptyText(
  value: string,
  field: "id" | "name",
  message: string,
): string {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (trimmed.length === 0) {
    throw new ValidationError(message, { [field]: message });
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

export class User {
  private readonly _id: string;
  private readonly _name: string;
  private readonly _email: Email;
  private _currency: Currency;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  private constructor(props: UserProps) {
    this._id = assertNonEmptyText(props.id, "id", "User id is required.");
    this._name = assertNonEmptyText(
      props.name,
      "name",
      "Name is required.",
    );
    this._email = props.email;
    this._currency = props.currency ?? Currency.default();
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

  get currency(): Currency {
    return this._currency;
  }

  get createdAt(): Date {
    return new Date(this._createdAt.getTime());
  }

  get updatedAt(): Date {
    return new Date(this._updatedAt.getTime());
  }

  changeCurrency(currency: Currency, now: Date = new Date()): void {
    const nextUpdatedAt = assertValidDate(now, "updatedAt");
    this._currency = currency;
    this._updatedAt = nextUpdatedAt;
  }
}
