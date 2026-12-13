import { DomainError, type DomainErrorDetails } from "./domain.error";

export class NotFoundError extends DomainError {
  readonly code: string = "NOT_FOUND";

  constructor(message = "Resource not found", details?: DomainErrorDetails) {
    super(message, details);
  }
}
