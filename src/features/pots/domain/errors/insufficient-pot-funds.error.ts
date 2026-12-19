import { DomainError } from "@/shared/domain";

export class InsufficientPotFundsError extends DomainError {
  readonly code = "INSUFFICIENT_POT_FUNDS";
  readonly availableCents: number;
  readonly requestedCents: number;

  constructor(availableCents: number, requestedCents: number) {
    super(
      `Insufficient pot funds: available ${availableCents} cents, requested ${requestedCents} cents.`,
      { availableCents, requestedCents },
    );
    this.availableCents = availableCents;
    this.requestedCents = requestedCents;
  }
}
