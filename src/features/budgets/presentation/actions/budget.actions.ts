"use server";

import { revalidatePath } from "next/cache";
import { NotFoundError, ValidationError } from "@/shared/domain";
import { getContainer } from "@/infrastructure/container";
import { DuplicateBudgetCategoryError } from "@/features/budgets/domain";
import {
  budgetFormSchema,
  type BudgetFormValues,
} from "../schemas/budget.schema";

export interface BudgetActionResult {
  readonly ok: boolean;
  readonly error?: string;
  readonly fieldErrors?: Readonly<Record<string, string>>;
}

function mapBudgetError(error: unknown): BudgetActionResult {
  if (error instanceof DuplicateBudgetCategoryError) {
    return {
      ok: false,
      fieldErrors: {
        category: `A budget for "${error.category}" already exists.`,
      },
    };
  }

  if (error instanceof ValidationError) {
    return {
      ok: false,
      error: error.message,
      fieldErrors: error.fieldErrors,
    };
  }

  if (error instanceof NotFoundError) {
    return {
      ok: false,
      error: "This budget could not be found.",
    };
  }

  return {
    ok: false,
    error: "Something went wrong. Please try again.",
  };
}

function parseBudgetForm(values: BudgetFormValues):
  | { readonly ok: true; readonly data: BudgetFormValues }
  | { readonly ok: false; readonly result: BudgetActionResult } {
  const parsed = budgetFormSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return { ok: false, result: { ok: false, fieldErrors } };
  }
  return { ok: true, data: parsed.data };
}

export async function createBudgetAction(
  values: BudgetFormValues,
): Promise<BudgetActionResult> {
  const parsed = parseBudgetForm(values);
  if (!parsed.ok) {
    return parsed.result;
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();

  try {
    await container.createBudgetUseCase.execute({
      userId: session.userId,
      category: parsed.data.category,
      maximumDecimal: parsed.data.maximum,
      themeHex: parsed.data.theme,
      currencyCode: session.currency,
    });
    revalidatePath("/budgets");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return mapBudgetError(error);
  }
}

export async function updateBudgetAction(
  budgetId: string,
  values: BudgetFormValues,
): Promise<BudgetActionResult> {
  const parsed = parseBudgetForm(values);
  if (!parsed.ok) {
    return parsed.result;
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();

  try {
    await container.updateBudgetUseCase.execute({
      id: budgetId,
      userId: session.userId,
      category: parsed.data.category,
      maximumDecimal: parsed.data.maximum,
      themeHex: parsed.data.theme,
      currencyCode: session.currency,
    });
    revalidatePath("/budgets");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return mapBudgetError(error);
  }
}

export async function deleteBudgetAction(
  budgetId: string,
): Promise<BudgetActionResult> {
  const container = getContainer();
  const session = await container.sessionService.requireSession();

  try {
    await container.deleteBudgetUseCase.execute({
      id: budgetId,
      userId: session.userId,
    });
    revalidatePath("/budgets");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return mapBudgetError(error);
  }
}
