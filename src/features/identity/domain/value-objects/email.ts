import { ValidationError } from "@/shared/domain";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class Email {
  readonly value: string;

  private constructor(value: string) {
    this.value = value;
    Object.freeze(this);
  }

  static create(raw: string): Email {
    if (typeof raw !== "string") {
      throw new ValidationError("Email is required.", {
        email: "Enter a valid email address.",
      });
    }

    const normalized = raw.trim().toLowerCase();
    if (normalized.length === 0 || !EMAIL_PATTERN.test(normalized)) {
      throw new ValidationError(
        `Invalid email address: "${raw}".`,
        { email: "Enter a valid email address." },
        { received: raw },
      );
    }

    return new Email(normalized);
  }

  equals(other: Email): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
