import { describe, expect, it } from "vitest";
import {
  ConflictError,
  DomainError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "@/shared/domain/errors";

describe("DomainError hierarchy", () => {
  it("preserves instanceof, name, message, and code for ValidationError", () => {
    const error = new ValidationError(
      "Invalid input",
      { currency: "Unsupported currency" },
      { received: "JPY" },
    );

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(ValidationError);
    expect(error.name).toBe("ValidationError");
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.message).toBe("Invalid input");
    expect(error.fieldErrors).toEqual({ currency: "Unsupported currency" });
    expect(error.details).toEqual({ received: "JPY" });
    expect(Object.isFrozen(error.fieldErrors)).toBe(true);
    expect(Object.isFrozen(error.details)).toBe(true);
  });

  it("defensively copies fieldErrors and details so caller mutation does not affect the error", () => {
    const fieldErrors: Record<string, string> = { amount: "Must be non-negative" };
    const details: Record<string, unknown> = { input: "-5" };
    const error = new ValidationError("Invalid amount", fieldErrors, details);

    fieldErrors.amount = "Mutated";
    details.input = "Mutated";

    expect(error.fieldErrors).toEqual({ amount: "Must be non-negative" });
    expect(error.details).toEqual({ input: "-5" });
  });

  it("preserves instanceof, name, and canonical code for NotFoundError", () => {
    const error = new NotFoundError("Budget not found", { id: "budget-1" });

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(NotFoundError);
    expect(error.name).toBe("NotFoundError");
    expect(error.code).toBe("NOT_FOUND");
    expect(error.message).toBe("Budget not found");
    expect(error.details).toEqual({ id: "budget-1" });
  });

  it("preserves instanceof, name, and canonical code for ConflictError", () => {
    const error = new ConflictError("Email already registered");

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(ConflictError);
    expect(error.name).toBe("ConflictError");
    expect(error.code).toBe("CONFLICT");
    expect(error.message).toBe("Email already registered");
  });

  it("preserves instanceof, name, and canonical code for UnauthorizedError", () => {
    const error = new UnauthorizedError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(UnauthorizedError);
    expect(error.name).toBe("UnauthorizedError");
    expect(error.code).toBe("UNAUTHORIZED");
    expect(error.message).toBe("Authentication required");
  });

  it("supports downstream feature-specific subclasses extending DomainError and ConflictError", () => {
    class DuplicateBudgetCategoryError extends ConflictError {
      override readonly code = "DUPLICATE_BUDGET_CATEGORY";

      constructor(category: string) {
        super(`Budget already exists for category "${category}"`, { category });
      }
    }

    class InsufficientFundsError extends DomainError {
      readonly code = "INSUFFICIENT_FUNDS";

      constructor(availableCents: number) {
        super("Insufficient funds", { availableCents });
      }
    }

    const dup = new DuplicateBudgetCategoryError("Dining Out");
    expect(dup).toBeInstanceOf(Error);
    expect(dup).toBeInstanceOf(DomainError);
    expect(dup).toBeInstanceOf(ConflictError);
    expect(dup).toBeInstanceOf(DuplicateBudgetCategoryError);
    expect(dup.name).toBe("DuplicateBudgetCategoryError");
    expect(dup.code).toBe("DUPLICATE_BUDGET_CATEGORY");
    expect(dup.details).toEqual({ category: "Dining Out" });

    const funds = new InsufficientFundsError(5000);
    expect(funds).toBeInstanceOf(Error);
    expect(funds).toBeInstanceOf(DomainError);
    expect(funds).toBeInstanceOf(InsufficientFundsError);
    expect(funds.name).toBe("InsufficientFundsError");
    expect(funds.code).toBe("INSUFFICIENT_FUNDS");
    expect(funds.details).toEqual({ availableCents: 5000 });
  });
});
