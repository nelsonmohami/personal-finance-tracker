import { z } from "zod";
import { TRANSACTION_CATEGORIES } from "@/shared/domain";
import { MAX_STATEMENT_IMPORT_ROWS } from "@/features/transactions/application";

export const importStatementRowSchema = z.object({
  dateYmd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date."),
  name: z.string().trim().min(1, "Description is required.").max(80),
  category: z.enum(TRANSACTION_CATEGORIES),
  amountCents: z
    .number()
    .int()
    .refine((value) => value !== 0, "Amount must not be zero."),
  recurring: z.boolean(),
  potId: z.string().trim().min(1).nullable().optional(),
  potSyncConfirmed: z.boolean().optional(),
});

export const importStatementPayloadSchema = z.object({
  source: z.enum(["csv_import", "pdf_import"]),
  balanceMode: z.enum(["none", "apply_delta", "set_statement_balance"]),
  statementBalanceCents: z.number().int().min(0).nullable().optional(),
  rows: z
    .array(importStatementRowSchema)
    .min(1, "Select at least one transaction to import.")
    .max(
      MAX_STATEMENT_IMPORT_ROWS,
      `You can import at most ${MAX_STATEMENT_IMPORT_ROWS} transactions at once.`,
    ),
});

export type ImportStatementPayloadValues = z.infer<
  typeof importStatementPayloadSchema
>;
