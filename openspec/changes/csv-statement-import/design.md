# Design

## Context

See `proposal.md` for motivation and scope.

This change builds on `manual-transactions-and-balance`:
- `transactions` table lives in `src/infrastructure/db/schema/finance.ts`, with Drizzle migrations in `drizzle/`.
- `TransactionRepository` (`DrizzleTransactionRepository` and `InMemoryTransactionRepository`) supports `findById`, `save`, and `delete`.
- `AccountBalance` enforces non-negative `current`, `income`, and `expenses` and participates in `UnitOfWork`.
- `eslint.config.mjs` already allows `transactions` application use cases to import `balance` domain (`AccountBalanceRepository`).

## Goals / Non-Goals

**Goals:**
- Support importing real bank statements in both **PDF** (digitally generated, including password-protected SA bank PDFs) and **CSV** formats across major South African banks (FNB, Capitec, Standard Bank, Nedbank, Absa, TymeBank) and international banks.
- Prevent duplicate rows on overlapping uploads — even across PDF and CSV exports of the same period — using format-agnostic deterministic `external_id` hashing and a PostgreSQL partial unique index.
- Keep `transactions/domain` 100% pure TypeScript with zero library, React, or Next.js imports; isolate PDF text extraction behind an application port and infrastructure adapter.
- Give users full visibility and control (editing extracted rows, overriding categories, toggling recurring, choosing balance reconciliation) before anything is persisted.

**Non-Goals:**
- OCR for scanned/image-only PDF statements.
- Parsing OFX, QIF, or XLSX formats.
- Persisting custom user-defined categorization rules or bank templates.
- Multi-currency conversion during import (amounts are imported in the user's active display currency).

## Decisions

### 1. Schema Extension: `source` & `external_id` on `transactions`
- **Decision:** Add `source: text("source").notNull().default("manual")` with a `CHECK (source IN ('manual', 'csv_import', 'pdf_import', 'bank_sync'))` constraint and `externalId: text("external_id")` with a partial unique index `uniqueIndex("transactions_user_external_id_unique").on(table.userId, table.externalId).where(sql\`${table.externalId} IS NOT NULL\`)`.
- **Rationale:** Backward-compatible with all existing rows (`source` defaults to `'manual'`, `external_id` is `NULL`), distinguishes CSV vs. PDF provenance, enforces deduplication at the DB layer, and avoids another migration when v2 bank sync is added.

### 2. Pure Domain Parsers & Normalizers in `transactions/domain/services/`
- **Decision:** Implement `csv-parser.ts`, `csv-column-detector.ts`, `pdf-statement-parser.ts`, `transaction-categorizer.ts`, and `import-fingerprint.ts` as pure, zero-dependency domain services.
- **Rationale:** Keeps domain logic pure TypeScript and trivially unit-testable with realistic SA & international bank fixtures (FNB, Capitec, Standard Bank, Nedbank, Absa, TymeBank).
- **Date & Amount parsing details:**
  - Strip currency prefixes (`R`, `$`, `€`, `£`, `ZAR`), whitespace, and thousands separators (`,` or space); support accounting negatives `(125.50)`, trailing minus `125.50-`, and SA bank `Cr`/`Dr` suffixes (`1 250.00 Cr` → positive, `125.50 Dr` → negative); parse directly to integer cents via `Money.fromDecimal()`.
  - Support `YYYY-MM-DD`, `YYYY/MM/DD`, `DD/MM/YYYY`, `DD-MM-YYYY`, `DD MMM YYYY` (e.g., `19 Aug 2024`), and `DD MMM` (e.g., `19 Aug`, inferring the year from statement period headers or falling back to current year).
- **PDF line parsing details:**
  - `parsePdfStatementLines(rawText, fallbackYear)` splits extracted text into lines, detects statement year from period headers (e.g., `Statement Period: 01 Aug 2024 - 31 Aug 2024`), skips page headers/footers/summary lines (`Opening Balance`, `Closing Balance`, `Page X of Y`, `Statement`, `Account Number`), extracts date-anchored transaction rows with description, signed amount (or debit/credit), and optional trailing running balance, and attaches continuation lines to the preceding transaction's description when appropriate.

### 3. Server-Side PDF Text Extraction via `PdfTextExtractorPort` + `unpdf`
- **Decision:** Define `PdfTextExtractorPort` in `src/features/transactions/application/ports/pdf-text-extractor.port.ts` (returning extracted plain text or throwing typed errors for `PDF_PASSWORD_REQUIRED`, `PDF_INVALID_PASSWORD`, or `PDF_UNREADABLE`) and implement `UnpdfTextExtractor` in `src/features/transactions/infrastructure/unpdf-text-extractor.ts` using `unpdf`. Expose `parsePdfStatementAction(formData)` as a Server Action that reads the uploaded PDF buffer + optional password in memory, extracts text, runs `parsePdfStatementLines()` + `categorizeTransactionDescription()`, and returns editable preview rows to the client.
- **Rationale:** `unpdf` is pure ESM, serverless-safe, requires no native canvas/DOM bindings in Next.js 16 Turbopack, and supports encrypted PDFs with passwords. Running extraction server-side avoids shipping a heavy PDF worker bundle to the browser while never storing uploaded files or passwords.

### 4. Format-Agnostic Deterministic Deduplication (`stmt:<hash>`)
- **Decision:** Compute `externalId` as `"stmt:" + sha256(dateYmd + "|" + normalizedDescription + "|" + amountCents + "|" + occurrenceIndex)` where `occurrenceIndex` counts prior identical `(dateYmd, normalizedDescription, amountCents)` tuples within the same uploaded statement.
- **Rationale:** Preserves legitimate same-day identical purchases while deduplicating overlapping statement uploads — even if the user imports a month's statement as PDF and later re-imports an overlapping CSV.

### 5. Batch Persistence & Balance Reconciliation in `ImportTransactionsUseCase`
- **Decision:** Inside `UnitOfWork.execute()`:
  1. Query `transactionRepository.findExistingExternalIds(userId, candidateExternalIds, tx)`.
  2. Filter out duplicates; if `newTransactions.length === 0`, return `{ importedCount: 0, skippedCount }` without modifying `accountBalances`.
  3. Persist new transactions via `transactionRepository.saveMany(newTransactions, tx)` with `source: input.source` (`"csv_import"` or `"pdf_import"`).
  4. Apply balance mode (`"none"`, `"apply_delta"`, or `"set_statement_balance"`).

### 6. Unified Import Statement Dialog on `/transactions`
- **Decision:** Add `ImportStatementButton` (`Import Statement`, secondary outline button next to `+ Add Transaction` in `/transactions` `PageHeader`) opening `ImportStatementDialog`:
  - **Step 1 (Upload):** Drag-and-drop / file picker accepting `.pdf` (max 10 MB) and `.csv` (max 5 MB). If an encrypted PDF is detected, show an inline password input + "Unlock & Parse" button.
  - **Step 2 (Map Columns — CSV only):** Selectors for `Date`, `Description`, `Amount Mode` (`Single signed column` vs. `Separate Debit / Credit`), and optional `Running Balance`, pre-filled by `detectCsvColumns()`.
  - **Step 3 (Review & Import — CSV & PDF):** Scrollable preview table with per-row include checkbox, inline editable description/category/recurring toggle, detected statement balance (if present), balance reconciliation radio selector, and confirmation button.

## Risks / Trade-offs

- **[PDF layout differences across SA banks]** → Bank PDFs vary in column ordering and multi-line wrapping. Mitigated by supporting the major SA bank line patterns (`DD MMM`, `DD/MM/YYYY`, `Cr`/`Dr`, trailing balance) in unit-tested domain parsers AND routing every PDF upload through the editable Step 3 Review table so users can uncheck noise rows or adjust categories before saving.
- **[Scanned/image-only PDFs]** → `unpdf` only extracts embedded text layers. Mitigated by detecting empty/unparseable text and displaying a clear inline message recommending a digital PDF or CSV export from internet banking.
- **[Password-protected SA bank PDFs]** → Handled via in-memory password prompt on `PDF_PASSWORD_REQUIRED` / `PDF_INVALID_PASSWORD`; password is never logged or persisted.
- **[Large batch insert performance]** → Cap single import at 1,000 rows and use a single multi-row `INSERT ... ON CONFLICT DO NOTHING` in `DrizzleTransactionRepository.saveMany()`.
