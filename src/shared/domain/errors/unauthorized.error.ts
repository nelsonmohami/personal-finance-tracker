import { DomainError, type DomainErrorDetails } from "./domain.error";

export class UnauthorizedError extends DomainError {
  readonly code: string = "UNAUTHORIZED";

  constructor(message = "Authentication required", details?: DomainErrorDetails) {
    super(message, details);
  }
}
