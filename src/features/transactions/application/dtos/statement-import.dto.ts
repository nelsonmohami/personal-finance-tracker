import type { TransactionCategoryValue } from "@/shared/domain";

export type ImportStatementSource = "csv_import" | "pdf_import";

export type ImportBalanceMode =
  | "none"
  | "apply_delta"
  | "set_statement_balance";

export interface StatementPreviewRowDto {
  readonly dateYmd: string;
  readonly description: string;
  readonly amountCents: number;
  readonly balanceCents: number | null;
  readonly category: TransactionCategoryValue;
  readonly recurring: boolean;
}

export interface ParsePdfStatementInput {
  readonly pdfBytes: Uint8Array;
  readonly password?: string;
}

export interface ParsePdfStatementResultDto {
  readonly rows: readonly StatementPreviewRowDto[];
  readonly latestBalanceCents: number | null;
  readonly totalPages: number;
  readonly skippedLinesCount: number;
}

export interface ImportTransactionRowInput {
  readonly dateYmd: string;
  readonly name: string;
  readonly category: string;
  readonly amountCents: number;
  readonly recurring: boolean;
  readonly potId?: string | null;
  readonly potSyncConfirmed?: boolean;
}

export interface ImportTransactionsInput {
  readonly userId: string;
  readonly source: ImportStatementSource;
  readonly rows: readonly ImportTransactionRowInput[];
  readonly balanceMode: ImportBalanceMode;
  readonly statementBalanceCents?: number | null;
}

export interface ImportTransactionsResultDto {
  readonly importedCount: number;
  readonly skippedCount: number;
}
