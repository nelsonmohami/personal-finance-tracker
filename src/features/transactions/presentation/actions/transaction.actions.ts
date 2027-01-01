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
  PdfExtractionError,
  type ParsePdfStatementResultDto,
  type PdfExtractionErrorCode,
} from "@/features/transactions/application";
import {
  importStatementPayloadSchema,
  type ImportStatementPayloadValues,
} from "../schemas/import-statement.schema";
import {
  transactionFormSchema,
  type TransactionFormValues,
} from "../schemas/transaction.schema";

const MAX_PDF_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface ParsePdfActionResult {
  readonly ok: boolean;
  readonly data?: ParsePdfStatementResultDto;
  readonly error?: string;
  readonly errorCode?: PdfExtractionErrorCode;
}

export interface ImportStatementActionResult {
  readonly ok: boolean;
  readonly importedCount?: number;
  readonly skippedCount?: number;
  readonly error?: string;
}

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

export async function parsePdfStatementAction(
  formData: FormData,
): Promise<ParsePdfActionResult> {
  const container = getContainer();
  await container.sessionService.requireSession();

  const file = formData.get("file");
  const passwordRaw = formData.get("password");
  const password =
    typeof passwordRaw === "string" && passwordRaw.trim().length > 0
      ? passwordRaw
      : undefined;

  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Select a non-empty PDF statement file." };
  }

  if (file.size > MAX_PDF_FILE_BYTES) {
    return { ok: false, error: "PDF file must be 10 MB or smaller." };
  }

  if (
    !file.name.toLowerCase().endsWith(".pdf") &&
    file.type !== "application/pdf"
  ) {
    return { ok: false, error: "Please upload a valid .pdf bank statement." };
  }

  try {
    const buffer = await file.arrayBuffer();
    const data = await container.parsePdfStatementUseCase.execute({
      pdfBytes: new Uint8Array(buffer),
      password,
    });
    return { ok: true, data };
  } catch (error) {
    if (error instanceof PdfExtractionError) {
      return {
        ok: false,
        error: error.message,
        errorCode: error.pdfCode,
      };
    }
    if (error instanceof ValidationError) {
      return { ok: false, error: error.message };
    }
    return {
      ok: false,
      error: "Could not parse this PDF statement. Please try again or export a CSV.",
    };
  }
}

export async function importTransactionsAction(
  payload: ImportStatementPayloadValues,
): Promise<ImportStatementActionResult> {
  const parsed = importStatementPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Invalid import data. Please review your transactions.",
    };
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();

  try {
    const result = await container.importTransactionsUseCase.execute({
      userId: session.userId,
      source: parsed.data.source,
      balanceMode: parsed.data.balanceMode,
      statementBalanceCents: parsed.data.statementBalanceCents ?? null,
      rows: parsed.data.rows,
    });
    revalidateFinancePaths();
    revalidatePath("/pots");
    return {
      ok: true,
      importedCount: result.importedCount,
      skippedCount: result.skippedCount,
    };
  } catch (error) {
    if (error instanceof ValidationError || error instanceof NotFoundError) {
      return { ok: false, error: error.message };
    }
    return {
      ok: false,
      error: "Failed to import transactions. Please try again.",
    };
  }
}
