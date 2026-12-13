import { DomainError, type DomainErrorDetails } from "./domain.error";

export class ConflictError extends DomainError {
  readonly code: string = "CONFLICT";

  constructor(message = "Resource conflict", details?: DomainErrorDetails) {
    super(message, details);
  }
}
