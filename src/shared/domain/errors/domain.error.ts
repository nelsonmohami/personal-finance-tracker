export type DomainErrorDetails = Readonly<Record<string, unknown>>;

export abstract class DomainError extends Error {
  abstract readonly code: string;
  readonly details?: DomainErrorDetails;

  protected constructor(message: string, details?: DomainErrorDetails) {
    super(message);
    this.name = new.target.name;
    this.details = details ? Object.freeze({ ...details }) : undefined;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
