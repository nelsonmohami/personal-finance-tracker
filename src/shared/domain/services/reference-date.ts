import { ValidationError } from "../errors/validation.error";

function assertValidDate(value: Date, field: string, label: string): void {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    throw new ValidationError(
      `Invalid ${label}: expected a valid Date instance.`,
      { [field]: `Must be a valid Date.` },
      { field },
    );
  }
}

export const ReferenceDatePolicy = Object.freeze({
  resolve(
    latestTransactionDate: Date | null | undefined,
    now: Date,
  ): Date {
    assertValidDate(now, "now", "fallback timestamp");

    if (latestTransactionDate !== null && latestTransactionDate !== undefined) {
      assertValidDate(
        latestTransactionDate,
        "latestTransactionDate",
        "latest transaction date",
      );
      return new Date(latestTransactionDate.getTime());
    }

    return new Date(now.getTime());
  },
});
