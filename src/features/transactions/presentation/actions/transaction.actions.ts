"use server";

import { revalidatePath } from "next/cache";
import {
  Currency,
  DomainError,
  Money,
  NotFoundError,
  ValidationError,
} from "@/shared/domain";
import { getContainer } from "@/infrastructure/container";
import {
  transactionFormSchema,
  type TransactionFormValues,
} from "../schemas/transaction.schema";

export interface TransactionActionResult {
  readonly ok: boolean;
  readonly error?: string;
  readonly fieldErrors?: Readonly<Record<string, string>>;
}

function mapTransactionError(
  error: unknown,
  currency: Currency,
): TransactionActionResult {
  if (error instanceof ValidationError) {
    return {
      ok: false,
      error: error.message,
      fieldErrors: error.fieldErrors,
    };
  }

  if (error instanceof DomainError && error.code === "INSUFFICIENT_FUNDS") {
    const availableCents =
      typeof error.details?.availableCents === "number"
        ? error.details.availableCents
        : 0;
    const available = Money.fromCents(availableCents).format(currency);
    return {
      ok: false,
      fieldErrors: {
        amount: `Exceeds available balance (${available}). Update your current balance first or add income.`,
      },
    };
  }

  if (error instanceof NotFoundError) {
    return {
      ok: false,
      error: "This transaction could not be found.",
    };
  }

  return {
    ok: false,
    error: "Something went wrong. Please try again.",
  };
}

function parseTransactionForm(values: TransactionFormValues):
  | { readonly ok: true; readonly data: TransactionFormValues }
  | { readonly ok: false; readonly result: TransactionActionResult } {
  const parsed = transactionFormSchema.safeParse(values);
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

function revalidateFinancePaths() {
  revalidatePath("/");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/recurring-bills");
}

export async function createTransactionAction(
  values: TransactionFormValues,
): Promise<TransactionActionResult> {
  const parsed = parseTransactionForm(values);
  if (!parsed.ok) {
    return parsed.result;
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();
  const currency = Currency.fromCode(session.currency);

  try {
    await container.createTransactionUseCase.execute({
      userId: session.userId,
      name: parsed.data.name,
      category: parsed.data.category,
      type: parsed.data.type,
      amountDecimal: parsed.data.amount,
      dateIso: parsed.data.date,
      recurring: parsed.data.recurring,
      currencyCode: session.currency,
    });
    revalidateFinancePaths();
    return { ok: true };
  } catch (error) {
    return mapTransactionError(error, currency);
  }
}

export async function updateTransactionAction(
  transactionId: string,
  values: TransactionFormValues,
): Promise<TransactionActionResult> {
  const parsed = parseTransactionForm(values);
  if (!parsed.ok) {
    return parsed.result;
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();
  const currency = Currency.fromCode(session.currency);

  try {
    await container.updateTransactionUseCase.execute({
      id: transactionId,
      userId: session.userId,
      name: parsed.data.name,
      category: parsed.data.category,
      type: parsed.data.type,
      amountDecimal: parsed.data.amount,
      dateIso: parsed.data.date,
      recurring: parsed.data.recurring,
      currencyCode: session.currency,
    });
    revalidateFinancePaths();
    return { ok: true };
  } catch (error) {
    return mapTransactionError(error, currency);
  }
}

export async function deleteTransactionAction(
  transactionId: string,
): Promise<TransactionActionResult> {
  const container = getContainer();
  const session = await container.sessionService.requireSession();
  const currency = Currency.fromCode(session.currency);

  try {
    await container.deleteTransactionUseCase.execute({
      id: transactionId,
      userId: session.userId,
    });
    revalidateFinancePaths();
    return { ok: true };
  } catch (error) {
    return mapTransactionError(error, currency);
  }
}
