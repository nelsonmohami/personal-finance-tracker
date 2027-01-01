"use client";

import { useRef, useState, useTransition } from "react";
import { FileSpreadsheet, FileText, Lock, Upload } from "lucide-react";
import {
  Currency,
  Money,
  TRANSACTION_CATEGORIES,
  type CurrencyCode,
  type TransactionCategoryValue,
} from "@/shared/domain";
import { useNavigationProgress } from "@/shared/presentation/components/layout/navigation-progress-bar";
import { Button } from "@/shared/presentation/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/presentation/components/ui/dialog";
import { Input } from "@/shared/presentation/components/ui/input";
import { toast } from "@/shared/presentation/components/ui/sonner";
import { cn } from "@/shared/presentation/lib/utils";
import {
  categorizeTransactionDescription,
  detectCsvHeaderAndColumns,
  matchStatementRowToPot,
  parseCsv,
  parseStatementAmountCents,
  parseStatementDate,
  sanitizeStatementDescription,
  type CsvAmountMode,
  type PotMatchCandidate,
} from "@/features/transactions/domain";
import {
  MAX_STATEMENT_IMPORT_ROWS,
  type ImportBalanceMode,
  type ImportStatementSource,
} from "@/features/transactions/application";
import {
  importTransactionsAction,
  parsePdfStatementAction,
} from "../actions/transaction.actions";

const MAX_CSV_BYTES = 5 * 1024 * 1024;
const MAX_PDF_BYTES = 10 * 1024 * 1024;

type WizardStep = "upload" | "map_csv" | "review";

type PotSyncStatus = "none" | "pending" | "confirmed" | "declined";

interface EditableReviewRow {
  readonly key: string;
  readonly included: boolean;
  readonly dateYmd: string;
  readonly description: string;
  readonly amountCents: number;
  readonly category: TransactionCategoryValue;
  readonly recurring: boolean;
  readonly potId: string | null;
  readonly potSyncStatus: PotSyncStatus;
}

export interface ImportStatementDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly currencyCode: CurrencyCode;
  readonly pots?: readonly PotMatchCandidate[];
}

function buildCsvReviewRows(params: {
  rawRows: readonly (readonly string[])[];
  headerRowIndex: number;
  dateColumn: number;
  descriptionColumn: number;
  amountMode: CsvAmountMode;
  amountColumn: number | null;
  debitColumn: number | null;
  creditColumn: number | null;
  balanceColumn: number | null;
  pots: readonly PotMatchCandidate[];
}): {
  rows: EditableReviewRow[];
  latestBalanceCents: number | null;
  unparseableCount: number;
} {
  const dataRows = params.rawRows.slice(params.headerRowIndex + 1);
  const rows: EditableReviewRow[] = [];
  let latestBalanceCents: number | null = null;
  let unparseableCount = 0;

  for (let i = 0; i < dataRows.length; i += 1) {
    const row = dataRows[i]!;
    const rawDate = row[params.dateColumn] ?? "";
    const cleanName = sanitizeStatementDescription(
      row[params.descriptionColumn] ?? "",
    );

    const dateYmd = parseStatementDate(rawDate);
    if (!dateYmd || cleanName.length === 0) {
      unparseableCount += 1;
      continue;
    }

    let amountCents: number | null = null;
    if (params.amountMode === "single") {
      if (params.amountColumn !== null) {
        amountCents = parseStatementAmountCents(row[params.amountColumn] ?? "");
      }
    } else {
      const debitRaw =
        params.debitColumn !== null ? (row[params.debitColumn] ?? "") : "";
      const creditRaw =
        params.creditColumn !== null ? (row[params.creditColumn] ?? "") : "";
      const debitCents = parseStatementAmountCents(debitRaw);
      const creditCents = parseStatementAmountCents(creditRaw);
      if (debitCents !== null && debitCents !== 0) {
        amountCents = -Math.abs(debitCents);
      } else if (creditCents !== null && creditCents !== 0) {
        amountCents = Math.abs(creditCents);
      }
    }

    if (amountCents === null || amountCents === 0) {
      unparseableCount += 1;
      continue;
    }

    if (params.balanceColumn !== null) {
      const bal = parseStatementAmountCents(row[params.balanceColumn] ?? "");
      if (bal !== null && bal >= 0) {
        latestBalanceCents = bal;
      }
    }

    const potMatch = matchStatementRowToPot(cleanName, params.pots);
    const category: TransactionCategoryValue = potMatch.isPotCandidate
      ? "Pots"
      : categorizeTransactionDescription(cleanName);

    rows.push({
      key: `csv-${i}`,
      included: true,
      dateYmd,
      description: cleanName,
      amountCents,
      category,
      recurring: false,
      potId: potMatch.matchedPotId,
      potSyncStatus: category === "Pots" ? "pending" : "none",
    });
  }

  return { rows, latestBalanceCents, unparseableCount };
}

function ImportStatementWizard({
  currencyCode,
  pots,
  onClose,
}: {
  readonly currencyCode: CurrencyCode;
  readonly pots: readonly PotMatchCandidate[];
  readonly onClose: () => void;
}) {
  const currency = Currency.fromCode(currencyCode);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<WizardStep>("upload");
  const [source, setSource] = useState<ImportStatementSource>("pdf_import");
  const [fileName, setFileName] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  // PDF password state (held in memory only, never persisted)
  const [pendingPdfFile, setPendingPdfFile] = useState<File | null>(null);
  const [needsPdfPassword, setNeedsPdfPassword] = useState(false);
  const [pdfPassword, setPdfPassword] = useState("");

  // CSV mapping state
  const [rawCsvRows, setRawCsvRows] = useState<string[][]>([]);
  const [headerRowIndex, setHeaderRowIndex] = useState(0);
  const [dateCol, setDateCol] = useState<number>(0);
  const [descCol, setDescCol] = useState<number>(1);
  const [amountMode, setAmountMode] = useState<CsvAmountMode>("single");
  const [amountCol, setAmountCol] = useState<number>(2);
  const [debitCol, setDebitCol] = useState<number>(2);
  const [creditCol, setCreditCol] = useState<number>(3);
  const [balanceCol, setBalanceCol] = useState<number | null>(null);

  // Review step state
  const [reviewRows, setReviewRows] = useState<EditableReviewRow[]>([]);
  const [latestBalanceCents, setLatestBalanceCents] = useState<number | null>(
    null,
  );
  const [unparseableCount, setUnparseableCount] = useState(0);
  const [balanceMode, setBalanceMode] = useState<ImportBalanceMode>("none");

  const [isPending, startTransition] = useTransition();
  const { start, done } = useNavigationProgress();

  function parsePdfFile(file: File, password?: string) {
    setError(null);
    start();
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.set("file", file);
        if (password && password.trim().length > 0) {
          formData.set("password", password);
        }

        const result = await parsePdfStatementAction(formData);
        if (!result.ok || !result.data) {
          if (
            result.errorCode === "PDF_PASSWORD_REQUIRED" ||
            result.errorCode === "PDF_INVALID_PASSWORD"
          ) {
            setPendingPdfFile(file);
            setNeedsPdfPassword(true);
            setError(
              result.error ??
                "This PDF is password-protected. Enter the password to unlock it.",
            );
            return;
          }
          setError(result.error ?? "Could not parse PDF statement.");
          return;
        }

        setPendingPdfFile(null);
        setNeedsPdfPassword(false);
        setPdfPassword("");
        setSource("pdf_import");
        setReviewRows(
          result.data.rows.map((row, idx) => {
            const potMatch = matchStatementRowToPot(row.description, pots);
            const category: TransactionCategoryValue = potMatch.isPotCandidate
              ? "Pots"
              : row.category;
            return {
              key: `pdf-${idx}`,
              included: true,
              dateYmd: row.dateYmd,
              description: row.description,
              amountCents: row.amountCents,
              category,
              recurring: row.recurring,
              potId: potMatch.matchedPotId,
              potSyncStatus: category === "Pots" ? "pending" : "none",
            };
          }),
        );
        setLatestBalanceCents(result.data.latestBalanceCents);
        setUnparseableCount(0);
        setBalanceMode("none");
        setStep("review");
      } catch {
        setError("Failed to upload and parse PDF statement. Please try again.");
      } finally {
        done();
      }
    });
  }

  async function handleFileSelected(file: File | null | undefined) {
    if (!file) {
      return;
    }
    setError(null);
    setNeedsPdfPassword(false);
    setPendingPdfFile(null);
    setPdfPassword("");
    setFileName(file.name);

    const lowerName = file.name.toLowerCase();
    const isPdf = lowerName.endsWith(".pdf") || file.type === "application/pdf";
    const isCsv =
      lowerName.endsWith(".csv") ||
      file.type === "text/csv" ||
      file.type === "application/vnd.ms-excel";

    if (!isPdf && !isCsv) {
      setError("Unsupported file type. Upload a .pdf or .csv bank statement.");
      return;
    }

    if (isPdf) {
      if (file.size === 0) {
        setError("Selected PDF file is empty.");
        return;
      }
      if (file.size > MAX_PDF_BYTES) {
        setError("PDF file must be 10 MB or smaller.");
        return;
      }
      parsePdfFile(file);
      return;
    }

    // CSV branch (client-side parse)
    if (file.size === 0) {
      setError("Selected CSV file is empty.");
      return;
    }
    if (file.size > MAX_CSV_BYTES) {
      setError("CSV file must be 5 MB or smaller.");
      return;
    }

    try {
      const text = await file.text();
      const parsed = parseCsv(text);
      if (parsed.length < 2) {
        setError("CSV must contain a header row and at least one transaction.");
        return;
      }
      if (parsed.length - 1 > MAX_STATEMENT_IMPORT_ROWS) {
        setError(
          `CSV contains ${parsed.length - 1} rows, exceeding the ${MAX_STATEMENT_IMPORT_ROWS}-row limit.`,
        );
        return;
      }

      const detected = detectCsvHeaderAndColumns(parsed);
      setSource("csv_import");
      setRawCsvRows(parsed);
      setHeaderRowIndex(detected.headerRowIndex);
      setDateCol(detected.dateColumn ?? 0);
      setDescCol(detected.descriptionColumn ?? 1);
      setAmountMode(detected.amountMode);
      setAmountCol(detected.amountColumn ?? 2);
      setDebitCol(detected.debitColumn ?? 2);
      setCreditCol(detected.creditColumn ?? 3);
      setBalanceCol(detected.balanceColumn);
      setStep("map_csv");
    } catch {
      setError("Could not read this CSV file.");
    }
  }

  function handleProceedFromCsvMap() {
    setError(null);
    const result = buildCsvReviewRows({
      rawRows: rawCsvRows,
      headerRowIndex,
      dateColumn: dateCol,
      descriptionColumn: descCol,
      amountMode,
      amountColumn: amountMode === "single" ? amountCol : null,
      debitColumn: amountMode === "debit_credit" ? debitCol : null,
      creditColumn: amountMode === "debit_credit" ? creditCol : null,
      balanceColumn: balanceCol,
      pots,
    });

    if (result.rows.length === 0) {
      setError(
        "No valid transactions could be parsed with these column mappings. Check your Date and Amount columns.",
      );
      return;
    }

    setReviewRows(result.rows);
    setLatestBalanceCents(result.latestBalanceCents);
    setUnparseableCount(result.unparseableCount);
    setBalanceMode("none");
    setStep("review");
  }

  function handleConfirmImport() {
    const selected = reviewRows.filter((row) => row.included);
    if (selected.length === 0) {
      setError("Select at least one transaction to import.");
      return;
    }

    const unconfirmedPots = selected.filter(
      (row) => row.category === "Pots" && row.potSyncStatus !== "confirmed",
    );
    if (unconfirmedPots.length > 0) {
      setError(
        `Please confirm (Yes) or decline (No) ${unconfirmedPots.length} Pots transaction${unconfirmedPots.length === 1 ? "" : "s"} before importing.`,
      );
      return;
    }

    setError(null);
    start();
    startTransition(async () => {
      try {
        const result = await importTransactionsAction({
          source,
          balanceMode,
          statementBalanceCents:
            balanceMode === "set_statement_balance" ? latestBalanceCents : null,
          rows: selected.map((row) => ({
            dateYmd: row.dateYmd,
            name: row.description,
            category: row.category,
            amountCents: row.amountCents,
            recurring: row.recurring,
            potId: row.category === "Pots" ? row.potId : null,
            potSyncConfirmed:
              row.category === "Pots"
                ? row.potSyncStatus === "confirmed"
                : undefined,
          })),
        });

        if (!result.ok) {
          const message = result.error ?? "Failed to import transactions.";
          setError(message);
          toast.error(message);
          return;
        }

        const imported = result.importedCount ?? 0;
        const skipped = result.skippedCount ?? 0;
        if (imported === 0 && skipped > 0) {
          toast.success(
            `All ${skipped} transaction${skipped === 1 ? "" : "s"} were already imported (0 duplicates added).`,
          );
        } else if (skipped > 0) {
          toast.success(
            `Imported ${imported} transaction${imported === 1 ? "" : "s"} (${skipped} duplicate${skipped === 1 ? "" : "s"} skipped).`,
          );
        } else {
          toast.success(
            `Imported ${imported} transaction${imported === 1 ? "" : "s"}.`,
          );
        }
        onClose();
      } catch {
        const fallback = "Something went wrong while importing. Please try again.";
        setError(fallback);
        toast.error(fallback);
      } finally {
        done();
      }
    });
  }

  const headers = rawCsvRows[headerRowIndex] ?? [];
  const selectedCount = reviewRows.filter((row) => row.included).length;
  const pendingPotConfirmations = reviewRows.filter(
    (row) =>
      row.included &&
      row.category === "Pots" &&
      row.potSyncStatus !== "confirmed",
  ).length;

  return (
    <div className="flex flex-col gap-space-250">
      {/* Step 1: Upload */}
      {step === "upload" ? (
        <div className="flex flex-col gap-space-200">
          <div
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              void handleFileSelected(event.dataTransfer.files?.[0]);
            }}
            className="flex flex-col items-center justify-center gap-space-150 rounded-xl border-2 border-dashed border-beige-500 bg-beige-100/50 px-space-300 py-space-400 text-center"
          >
            <div className="flex items-center gap-space-150 text-grey-900">
              <FileText className="size-7 text-green" aria-hidden="true" />
              <FileSpreadsheet className="size-7 text-grey-900" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-space-50">
              <p className="text-preset-4-bold text-grey-900">
                Drop your bank statement here, or browse
              </p>
              <p className="text-preset-5 text-grey-500">
                Supports digitally generated <strong>.pdf</strong> (up to 10 MB)
                and <strong>.csv</strong> (up to 5 MB) statements from SA &amp;
                international banks.
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.csv,application/pdf,text/csv"
              className="sr-only"
              onChange={(event) => {
                void handleFileSelected(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={isPending}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-[44px] items-center justify-center gap-space-100 rounded-lg bg-grey-900 px-space-250 text-preset-4-bold text-white transition-colors hover:bg-grey-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2 disabled:opacity-60"
            >
              <Upload className="size-4" aria-hidden="true" />
              <span>{isPending ? "Reading Statement..." : "Choose File"}</span>
            </button>
          </div>

          {needsPdfPassword && pendingPdfFile ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                parsePdfFile(pendingPdfFile, pdfPassword);
              }}
              className="flex flex-col gap-space-150 rounded-lg border border-beige-500/60 bg-beige-100/60 p-space-200"
            >
              <div className="flex items-center gap-space-100 text-preset-4-bold text-grey-900">
                <Lock className="size-4 text-grey-500" aria-hidden="true" />
                <span>Unlock {pendingPdfFile.name}</span>
              </div>
              <p className="text-preset-5 text-grey-500">
                Enter your statement password (often your ID or account number).
                It is used only in memory to read the PDF and is never saved.
              </p>
              <div className="flex flex-col gap-space-150 sm:flex-row">
                <Input
                  type="password"
                  value={pdfPassword}
                  onChange={(event) => setPdfPassword(event.target.value)}
                  placeholder="PDF statement password"
                  disabled={isPending}
                  aria-label="PDF statement password"
                />
                <Button
                  type="submit"
                  disabled={isPending || pdfPassword.trim().length === 0}
                  className="h-[45px] w-full shrink-0 rounded-lg bg-grey-900 px-space-250 text-preset-4-bold text-white hover:bg-grey-500 sm:w-auto"
                >
                  {isPending ? "Unlocking..." : "Unlock"}
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      ) : null}

      {/* Step 2: CSV Column Mapping */}
      {step === "map_csv" ? (
        <div className="flex flex-col gap-space-200">
          <div className="flex items-center justify-between text-preset-5 text-grey-500">
            <span>
              File: <strong className="text-grey-900">{fileName}</strong>
            </span>
            <span>{rawCsvRows.length - headerRowIndex - 1} data rows</span>
          </div>

          <div className="grid grid-cols-1 gap-space-150 sm:grid-cols-2">
            <div className="flex flex-col gap-space-50">
              <label
                htmlFor="csv-date-col"
                className="text-preset-5-bold text-grey-500"
              >
                Date Column
              </label>
              <select
                id="csv-date-col"
                value={dateCol}
                onChange={(event) => setDateCol(Number(event.target.value))}
                className="h-[45px] rounded-lg border border-beige-500 bg-white px-space-150 text-preset-4 text-grey-900"
              >
                {headers.map((header, idx) => (
                  <option key={idx} value={idx}>
                    {header || `Column ${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-space-50">
              <label
                htmlFor="csv-desc-col"
                className="text-preset-5-bold text-grey-500"
              >
                Description Column
              </label>
              <select
                id="csv-desc-col"
                value={descCol}
                onChange={(event) => setDescCol(Number(event.target.value))}
                className="h-[45px] rounded-lg border border-beige-500 bg-white px-space-150 text-preset-4 text-grey-900"
              >
                {headers.map((header, idx) => (
                  <option key={idx} value={idx}>
                    {header || `Column ${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-space-50">
              <label
                htmlFor="csv-amount-mode"
                className="text-preset-5-bold text-grey-500"
              >
                Amount Format
              </label>
              <select
                id="csv-amount-mode"
                value={amountMode}
                onChange={(event) =>
                  setAmountMode(event.target.value as CsvAmountMode)
                }
                className="h-[45px] rounded-lg border border-beige-500 bg-white px-space-150 text-preset-4 text-grey-900"
              >
                <option value="single">Single signed Amount column</option>
                <option value="debit_credit">Separate Debit &amp; Credit columns</option>
              </select>
            </div>

            {amountMode === "single" ? (
              <div className="flex flex-col gap-space-50">
                <label
                  htmlFor="csv-amount-col"
                  className="text-preset-5-bold text-grey-500"
                >
                  Amount Column
                </label>
                <select
                  id="csv-amount-col"
                  value={amountCol}
                  onChange={(event) => setAmountCol(Number(event.target.value))}
                  className="h-[45px] rounded-lg border border-beige-500 bg-white px-space-150 text-preset-4 text-grey-900"
                >
                  {headers.map((header, idx) => (
                    <option key={idx} value={idx}>
                      {header || `Column ${idx + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-space-50">
                  <label
                    htmlFor="csv-debit-col"
                    className="text-preset-5-bold text-grey-500"
                  >
                    Debit (Money Out) Column
                  </label>
                  <select
                    id="csv-debit-col"
                    value={debitCol}
                    onChange={(event) => setDebitCol(Number(event.target.value))}
                    className="h-[45px] rounded-lg border border-beige-500 bg-white px-space-150 text-preset-4 text-grey-900"
                  >
                    {headers.map((header, idx) => (
                      <option key={idx} value={idx}>
                        {header || `Column ${idx + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-space-50">
                  <label
                    htmlFor="csv-credit-col"
                    className="text-preset-5-bold text-grey-500"
                  >
                    Credit (Money In) Column
                  </label>
                  <select
                    id="csv-credit-col"
                    value={creditCol}
                    onChange={(event) =>
                      setCreditCol(Number(event.target.value))
                    }
                    className="h-[45px] rounded-lg border border-beige-500 bg-white px-space-150 text-preset-4 text-grey-900"
                  >
                    {headers.map((header, idx) => (
                      <option key={idx} value={idx}>
                        {header || `Column ${idx + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div className="flex flex-col gap-space-50">
              <label
                htmlFor="csv-balance-col"
                className="text-preset-5-bold text-grey-500"
              >
                Running Balance Column (optional)
              </label>
              <select
                id="csv-balance-col"
                value={balanceCol === null ? "" : String(balanceCol)}
                onChange={(event) =>
                  setBalanceCol(
                    event.target.value === ""
                      ? null
                      : Number(event.target.value),
                  )
                }
                className="h-[45px] rounded-lg border border-beige-500 bg-white px-space-150 text-preset-4 text-grey-900"
              >
                <option value="">None</option>
                {headers.map((header, idx) => (
                  <option key={idx} value={idx}>
                    {header || `Column ${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-space-150 pt-space-100 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setError(null);
                setStep("upload");
              }}
              className="h-[48px] w-full rounded-lg border-beige-500 bg-white px-space-250 text-preset-4-bold text-grey-900 hover:bg-beige-100 sm:w-auto"
            >
              Back
            </Button>
            <Button
              type="button"
              onClick={handleProceedFromCsvMap}
              className="h-[48px] w-full rounded-lg bg-grey-900 px-space-300 text-preset-4-bold text-white hover:bg-grey-500 sm:w-auto"
            >
              Preview Transactions
            </Button>
          </div>
        </div>
      ) : null}

      {/* Step 3: Review & Import */}
      {step === "review" ? (
        <div className="flex flex-col gap-space-200">
          <div className="flex flex-wrap items-center justify-between gap-space-100 text-preset-5 text-grey-500">
            <span>
              <strong className="text-grey-900">{selectedCount}</strong> of{" "}
              {reviewRows.length} transactions selected from{" "}
              <strong className="text-grey-900">{fileName}</strong>
            </span>
            {unparseableCount > 0 ? (
              <span>
                {unparseableCount} non-transaction row
                {unparseableCount === 1 ? "" : "s"} skipped
              </span>
            ) : null}
          </div>

          {/* Mobile Card List (no horizontal scrolling) */}
          <div className="flex max-h-[320px] flex-col gap-space-150 overflow-y-auto md:hidden">
            <div className="flex items-center justify-between rounded-lg bg-beige-100 px-space-150 py-space-100 text-preset-5-bold text-grey-500">
              <label className="inline-flex cursor-pointer items-center gap-space-100">
                <input
                  type="checkbox"
                  aria-label="Select all transactions"
                  checked={
                    reviewRows.length > 0 &&
                    selectedCount === reviewRows.length
                  }
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setReviewRows((prev) =>
                      prev.map((row) => ({ ...row, included: checked })),
                    );
                  }}
                  className="size-4 accent-grey-900"
                />
                <span>Select all</span>
              </label>
              <span>{selectedCount} selected</span>
            </div>

            {reviewRows.map((row) => (
              <div
                key={row.key}
                className={cn(
                  "flex flex-col gap-space-150 rounded-lg border border-grey-100 p-space-150 transition-colors",
                  row.included ? "bg-white" : "bg-beige-100/40 opacity-60",
                )}
              >
                <div className="flex items-center justify-between gap-space-100">
                  <label className="inline-flex items-center gap-space-100 text-preset-5 text-grey-500 tabular-nums">
                    <input
                      type="checkbox"
                      aria-label={`Include ${row.description}`}
                      checked={row.included}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setReviewRows((prev) =>
                          prev.map((item) =>
                            item.key === row.key
                              ? { ...item, included: checked }
                              : item,
                          ),
                        );
                      }}
                      className="size-4 accent-grey-900"
                    />
                    <span>{row.dateYmd}</span>
                  </label>
                  <span
                    className={cn(
                      "text-preset-4-bold tabular-nums",
                      row.amountCents > 0 ? "text-green" : "text-grey-900",
                    )}
                  >
                    {Money.fromCents(row.amountCents).format(currency, {
                      showSign: true,
                    })}
                  </span>
                </div>

                <Input
                  type="text"
                  value={row.description}
                  maxLength={80}
                  aria-label={`Description for ${row.dateYmd}`}
                  onChange={(event) => {
                    const value = event.target.value;
                    setReviewRows((prev) =>
                      prev.map((item) =>
                        item.key === row.key
                          ? { ...item, description: value }
                          : item,
                      ),
                    );
                  }}
                  className="h-9 text-preset-5-bold"
                />

                <select
                  value={row.category}
                  aria-label={`Category for ${row.description}`}
                  onChange={(event) => {
                    const value = event.target
                      .value as TransactionCategoryValue;
                    setReviewRows((prev) =>
                      prev.map((item) =>
                        item.key === row.key
                          ? {
                              ...item,
                              category: value,
                              potSyncStatus:
                                value === "Pots" ? "pending" : "none",
                              potId:
                                value === "Pots"
                                  ? (item.potId ?? pots[0]?.id ?? null)
                                  : null,
                            }
                          : item,
                      ),
                    );
                  }}
                  className="h-9 w-full rounded-lg border border-beige-500 bg-white px-space-150 text-preset-5 text-grey-900"
                >
                  {TRANSACTION_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>

                {row.category === "Pots" ? (
                  <div className="flex flex-col gap-space-100 rounded-lg bg-beige-100 p-space-150 text-preset-5">
                    {pots.length > 0 ? (
                      <select
                        value={row.potId ?? ""}
                        aria-label={`Target pot for ${row.description}`}
                        onChange={(event) => {
                          const nextPotId = event.target.value || null;
                          setReviewRows((prev) =>
                            prev.map((item) =>
                              item.key === row.key
                                ? { ...item, potId: nextPotId }
                                : item,
                            ),
                          );
                        }}
                        className="h-9 w-full rounded-lg border border-beige-500 bg-white px-space-150 text-preset-5 text-grey-900"
                      >
                        <option value="">No pot link</option>
                        {pots.map((pot) => (
                          <option key={pot.id} value={pot.id}>
                            {pot.name}
                          </option>
                        ))}
                      </select>
                    ) : null}
                    <div className="flex items-center justify-between gap-space-100">
                      <span className="text-preset-5-bold text-grey-900">
                        Legitimate pot transfer?
                      </span>
                      <div className="flex items-center gap-space-100">
                        <Button
                          type="button"
                          size="xs"
                          variant={
                            row.potSyncStatus === "confirmed"
                              ? "default"
                              : "outline"
                          }
                          onClick={() =>
                            setReviewRows((prev) =>
                              prev.map((item) =>
                                item.key === row.key
                                  ? {
                                      ...item,
                                      included: true,
                                      potSyncStatus: "confirmed",
                                    }
                                  : item,
                              ),
                            )
                          }
                          aria-pressed={row.potSyncStatus === "confirmed"}
                          className={cn(
                            row.potSyncStatus === "confirmed"
                              ? "bg-green text-white hover:bg-green/90"
                              : "border-green/50 bg-white text-green hover:bg-green/10",
                          )}
                        >
                          Yes
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant={
                            row.potSyncStatus === "declined"
                              ? "destructive"
                              : "outline"
                          }
                          onClick={() =>
                            setReviewRows((prev) =>
                              prev.map((item) =>
                                item.key === row.key
                                  ? {
                                      ...item,
                                      included: false,
                                      potSyncStatus: "declined",
                                    }
                                  : item,
                              ),
                            )
                          }
                          aria-pressed={row.potSyncStatus === "declined"}
                          className={cn(
                            row.potSyncStatus === "declined"
                              ? "bg-red text-white hover:bg-red/90"
                              : "border-red/40 bg-white text-red hover:bg-red/10",
                          )}
                        >
                          No
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          {/* Desktop/Tablet Table */}
          <div className="hidden max-h-[280px] overflow-auto rounded-lg border border-grey-100 md:block">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 z-10 bg-beige-100 text-preset-5-bold text-grey-500">
                <tr>
                  <th className="w-9 px-space-100 py-space-100">
                    <input
                      type="checkbox"
                      aria-label="Select all transactions"
                      checked={
                        reviewRows.length > 0 &&
                        selectedCount === reviewRows.length
                      }
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setReviewRows((prev) =>
                          prev.map((row) => ({ ...row, included: checked })),
                        );
                      }}
                      className="size-4 accent-grey-900"
                    />
                  </th>
                  <th className="px-space-100 py-space-100">Date</th>
                  <th className="px-space-100 py-space-100">Description</th>
                  <th className="px-space-100 py-space-100">Category</th>
                  <th className="px-space-100 py-space-100 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-grey-100 text-preset-5">
                {reviewRows.map((row) => (
                  <tr
                    key={row.key}
                    className={cn(
                      "transition-colors",
                      row.included ? "bg-white" : "bg-beige-100/40 opacity-55",
                    )}
                  >
                    <td className="px-space-100 py-space-100">
                      <input
                        type="checkbox"
                        aria-label={`Include ${row.description}`}
                        checked={row.included}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setReviewRows((prev) =>
                            prev.map((item) =>
                              item.key === row.key
                                ? { ...item, included: checked }
                                : item,
                            ),
                          );
                        }}
                        className="size-4 accent-grey-900"
                      />
                    </td>
                    <td className="whitespace-nowrap px-space-100 py-space-100 text-grey-500 tabular-nums">
                      {row.dateYmd}
                    </td>
                    <td className="max-w-[200px] px-space-100 py-space-100">
                      <input
                        type="text"
                        value={row.description}
                        maxLength={80}
                        aria-label={`Description for ${row.dateYmd}`}
                        onChange={(event) => {
                          const value = event.target.value;
                          setReviewRows((prev) =>
                            prev.map((item) =>
                              item.key === row.key
                                ? { ...item, description: value }
                                : item,
                            ),
                          );
                        }}
                        className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-preset-5-bold text-grey-900 hover:border-beige-500 focus:border-grey-900 focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="px-space-100 py-space-100">
                      <div className="flex flex-col gap-1">
                        <select
                          value={row.category}
                          aria-label={`Category for ${row.description}`}
                          onChange={(event) => {
                            const value = event.target
                              .value as TransactionCategoryValue;
                            setReviewRows((prev) =>
                              prev.map((item) =>
                                item.key === row.key
                                  ? {
                                      ...item,
                                      category: value,
                                      potSyncStatus:
                                        value === "Pots" ? "pending" : "none",
                                      potId:
                                        value === "Pots"
                                          ? (item.potId ?? pots[0]?.id ?? null)
                                          : null,
                                    }
                                  : item,
                              ),
                            );
                          }}
                          className="rounded border border-beige-500 bg-white px-1.5 py-1 text-preset-5 text-grey-900"
                        >
                          {TRANSACTION_CATEGORIES.map((category) => (
                            <option key={category} value={category}>
                              {category}
                            </option>
                          ))}
                        </select>

                        {row.category === "Pots" ? (
                          <div className="flex flex-wrap items-center gap-1 rounded bg-beige-100 px-1.5 py-1 text-[11px]">
                            {pots.length > 0 ? (
                              <select
                                value={row.potId ?? ""}
                                aria-label={`Target pot for ${row.description}`}
                                onChange={(event) => {
                                  const nextPotId = event.target.value || null;
                                  setReviewRows((prev) =>
                                    prev.map((item) =>
                                      item.key === row.key
                                        ? { ...item, potId: nextPotId }
                                        : item,
                                    ),
                                  );
                                }}
                                className="rounded border border-beige-500 bg-white px-1 py-0.5 text-[11px] text-grey-900"
                              >
                                <option value="">No pot link</option>
                                {pots.map((pot) => (
                                  <option key={pot.id} value={pot.id}>
                                    {pot.name}
                                  </option>
                                ))}
                              </select>
                            ) : null}
                            <span className="font-semibold text-grey-900">
                              Legitimate?
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setReviewRows((prev) =>
                                  prev.map((item) =>
                                    item.key === row.key
                                      ? {
                                          ...item,
                                          included: true,
                                          potSyncStatus: "confirmed",
                                        }
                                      : item,
                                  ),
                                )
                              }
                              aria-pressed={row.potSyncStatus === "confirmed"}
                              className={cn(
                                "rounded px-1.5 py-0.5 font-bold transition-colors",
                                row.potSyncStatus === "confirmed"
                                  ? "bg-green text-white"
                                  : "border border-green/50 bg-white text-green hover:bg-green/10",
                              )}
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setReviewRows((prev) =>
                                  prev.map((item) =>
                                    item.key === row.key
                                      ? {
                                          ...item,
                                          included: false,
                                          potSyncStatus: "declined",
                                        }
                                      : item,
                                  ),
                                )
                              }
                              aria-pressed={row.potSyncStatus === "declined"}
                              className={cn(
                                "rounded px-1.5 py-0.5 font-bold transition-colors",
                                row.potSyncStatus === "declined"
                                  ? "bg-red text-white"
                                  : "border border-red/40 bg-white text-red hover:bg-red/10",
                              )}
                            >
                              No
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </td>
                    <td
                      className={cn(
                        "whitespace-nowrap px-space-100 py-space-100 text-right text-preset-5-bold tabular-nums",
                        row.amountCents > 0 ? "text-green" : "text-grey-900",
                      )}
                    >
                      {Money.fromCents(row.amountCents).format(currency, {
                        showSign: true,
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Balance Reconciliation Selector */}
          <fieldset className="flex flex-col gap-space-100 rounded-lg border border-grey-100 bg-beige-100/50 p-space-150">
            <legend className="px-1 text-preset-5-bold text-grey-500">
              Account Balance Handling
            </legend>
            <label className="flex cursor-pointer items-center gap-space-100 text-preset-5 text-grey-900">
              <input
                type="radio"
                name="balanceMode"
                checked={balanceMode === "none"}
                onChange={() => setBalanceMode("none")}
                className="accent-grey-900"
              />
              <span>Keep my current balance unchanged (historical import)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-space-100 text-preset-5 text-grey-900">
              <input
                type="radio"
                name="balanceMode"
                checked={balanceMode === "apply_delta"}
                onChange={() => setBalanceMode("apply_delta")}
                className="accent-grey-900"
              />
              <span>Apply net imported transactions to my current balance</span>
            </label>
            {latestBalanceCents !== null ? (
              <label className="flex cursor-pointer items-center gap-space-100 text-preset-5 text-grey-900">
                <input
                  type="radio"
                  name="balanceMode"
                  checked={balanceMode === "set_statement_balance"}
                  onChange={() => setBalanceMode("set_statement_balance")}
                  className="accent-grey-900"
                />
                <span>
                  Set current balance to latest statement balance (
                  <strong>
                    {Money.fromCents(latestBalanceCents).format(currency)}
                  </strong>
                  )
                </span>
              </label>
            ) : null}
          </fieldset>

          <div className="flex flex-col-reverse gap-space-150 pt-space-50 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => {
                setError(null);
                setStep(source === "csv_import" ? "map_csv" : "upload");
              }}
              className="h-[48px] w-full rounded-lg border-beige-500 bg-white px-space-250 text-preset-4-bold text-grey-900 hover:bg-beige-100 sm:w-auto"
            >
              Back
            </Button>
            <Button
              type="button"
              disabled={
                isPending || selectedCount === 0 || pendingPotConfirmations > 0
              }
              onClick={handleConfirmImport}
              className="h-[48px] w-full rounded-lg bg-grey-900 px-space-300 text-preset-4-bold text-white hover:bg-grey-500 sm:w-auto"
            >
              {isPending
                ? "Importing..."
                : pendingPotConfirmations > 0
                  ? `Confirm ${pendingPotConfirmations} Pot Row${pendingPotConfirmations === 1 ? "" : "s"}`
                  : `Import ${selectedCount} Transaction${selectedCount === 1 ? "" : "s"}`}
            </Button>
          </div>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-preset-5 text-red">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function ImportStatementDialog({
  open,
  onOpenChange,
  currencyCode,
  pots = [],
}: ImportStatementDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100vw-2rem)] overflow-y-auto rounded-xl bg-white p-space-250 sm:max-w-[720px] md:p-space-400">
        <DialogHeader className="gap-space-150 text-left">
          <DialogTitle className="text-preset-1 text-grey-900">
            Import Bank Statement
          </DialogTitle>
          <DialogDescription className="text-preset-4 text-grey-500">
            Upload a PDF or CSV bank statement to import transactions in bulk.
            Duplicate entries from overlapping statements are skipped
            automatically.
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <ImportStatementWizard
            currencyCode={currencyCode}
            pots={pots}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
