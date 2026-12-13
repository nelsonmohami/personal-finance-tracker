import { DomainError, type DomainErrorDetails } from "./domain.error";

export type FieldErrors = Readonly<Record<string, string>>;

export class ValidationError extends DomainError {
  readonly code: string = "VALIDATION_ERROR";
  readonly fieldErrors?: FieldErrors;

  constructor(
    message: string,
    fieldErrors?: FieldErrors,
    details?: DomainErrorDetails,
  ) {
    super(message, details);
    this.fieldErrors = fieldErrors ? Object.freeze({ ...fieldErrors }) : undefined;
  }
}
