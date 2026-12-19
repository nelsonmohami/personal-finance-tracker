import { DomainError, type TransactionCategoryValue } from "@/shared/domain";

export class DuplicateBudgetCategoryError extends DomainError {
  readonly code = "DUPLICATE_BUDGET_CATEGORY";
  readonly category: TransactionCategoryValue;

  constructor(category: TransactionCategoryValue) {
    super(`A budget for the "${category}" category already exists.`, {
      category,
    });
    this.category = category;
  }
}
