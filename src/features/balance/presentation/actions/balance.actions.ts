"use server";

import { revalidatePath } from "next/cache";
import { NotFoundError, ValidationError } from "@/shared/domain";
import { getContainer } from "@/infrastructure/container";
import {
  updateBalanceFormSchema,
  type UpdateBalanceFormValues,
} from "../schemas/balance.schema";

export interface BalanceActionResult {
  readonly ok: boolean;
  readonly error?: string;
  readonly fieldErrors?: Readonly<Record<string, string>>;
}

function mapBalanceError(error: unknown): BalanceActionResult {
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
      error: "Account balance record could not be found.",
    };
  }

  return {
    ok: false,
    error: "Something went wrong. Please try again.",
  };
}

export async function updateAccountBalanceAction(
  values: UpdateBalanceFormValues,
): Promise<BalanceActionResult> {
  const parsed = updateBalanceFormSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return { ok: false, fieldErrors };
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();

  try {
    await container.updateAccountBalanceUseCase.execute({
      userId: session.userId,
      currentDecimal: parsed.data.current,
      incomeDecimal: parsed.data.income,
      expensesDecimal: parsed.data.expenses,
    });
    revalidatePath("/");
    revalidatePath("/pots");
    return { ok: true };
  } catch (error) {
    return mapBalanceError(error);
  }
}

