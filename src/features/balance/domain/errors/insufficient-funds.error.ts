import { DomainError } from "@/shared/domain";

export class InsufficientFundsError extends DomainError {
  readonly code = "INSUFFICIENT_FUNDS";
  readonly availableCents: number;
  readonly requestedCents: number;

  constructor(availableCents: number, requestedCents: number) {
    super(
      `Insufficient available balance: available ${availableCents} cents, requested ${requestedCents} cents.`,
      { availableCents, requestedCents },
    );
    this.availableCents = availableCents;
    this.requestedCents = requestedCents;
  }
}
