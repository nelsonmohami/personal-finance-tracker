# Proposal

## Why

While Change 1 (`manual-transactions-and-balance`) makes the app usable via manual entry, typing dozens of monthly bank transactions by hand is tedious. South African banks (FNB, Capitec, Standard Bank, Nedbank, Absa, TymeBank) almost always export statements as **PDF** (often password-protected) alongside CSV. Adding a guided **Statement Import** workflow supporting both `.pdf` and `.csv` statements — with auto-categorization, duplicate-safe batch import, and configurable balance reconciliation — delivers most of the value of bank integration with zero third-party API cost or OAuth complexity, while future-proofing the schema for v2 bank sync.

## What Changes

- **Schema & Persistence (`database`)**:
  - Add `source` (`'manual' | 'csv_import' | 'pdf_import' | 'bank_sync'`, default `'manual'`) and nullable `external_id` (`text`) columns to `transactions` in `src/infrastructure/db/schema/finance.ts`, plus a partial unique index on `(user_id, external_id) WHERE external_id IS NOT NULL` to prevent duplicate imports.
  - Generate a Drizzle SQL migration under `drizzle/`.
- **CSV & PDF Statement Parsing, Auto-Categorization & Deduped Batch Import (`transactions`)**:
  - Add pure domain services under `src/features/transactions/domain/services/`:
    - RFC-4180-compatible CSV parser (handling quoted fields, commas inside quotes, CRLF/LF, and header detection).
    - Pure-domain PDF statement line parser for digitally generated South African and international bank PDFs (handling `DD/MM/YYYY`, `DD MMM YYYY`, `DD MMM` with inferred statement year, `Cr`/`Dr` indicators, signed amounts, trailing running balances, and header/footer/page-number filtering).
    - Auto-categorizer mapping merchant/description keywords (including South African & international merchants such as Checkers, Woolworths, Pick n Pay, Uber, Engen, Eskom, Netflix, Spotify, etc.) to the 10 canonical `TransactionCategory` values with `General` fallback.
    - Format-agnostic deterministic import fingerprint / `externalId` generator (`stmt:<SHA-256>` of `date + normalizedName + amountCents + occurrenceIndex`) so identical-day/identical-amount rows in the same statement are preserved while re-uploading overlapping statements (even across PDF and CSV) skips duplicates cleanly.
  - Add a `PdfTextExtractorPort` in `transactions/application` and an `UnpdfTextExtractor` adapter in `transactions/infrastructure` (using `unpdf`, supporting optional in-memory passwords for encrypted SA bank PDFs without storing them).
  - Extend `Transaction` domain entity with `source` (`TransactionSource`, default `'manual'`) and `externalId` (`string | null`, default `null`), and extend `TransactionRepository` (`DrizzleTransactionRepository` & `InMemoryTransactionRepository`) with `findExistingExternalIds(userId, externalIds, tx?)` and `saveMany(transactions, tx?)`.
  - Add `ImportTransactionsUseCase` that validates rows, skips existing `externalId`s, persists new transactions with `source = 'csv_import' | 'pdf_import'` inside `UnitOfWork`, and supports three balance reconciliation modes:
    1. **Keep current balance unchanged** (default for historical statement imports).
    2. **Apply net imported delta** to `current`, `income`, and `expenses` (clamping `current` at `>= 0`).
    3. **Set current balance from latest statement balance** (when a running `Balance` is extracted or mapped).
  - Add `parsePdfStatementAction` and `importTransactionsAction` Server Actions and a multi-step **Import Statement** modal (`ImportStatementDialog` + `ImportStatementButton`) in the `/transactions` `PageHeader`:
    - Step 1: Drag-and-drop / file picker accepting `.pdf` and `.csv` statements (with optional password prompt for encrypted PDFs, plus file size & row count guardrails).
    - Step 2 (CSV only): Column mapping (`Date`, `Description`, `Amount` or separate `Debit`/`Credit`, optional `Balance`) with smart auto-detection of common bank header names and live preview.
    - Step 3 (CSV & PDF): Review & edit table (inline description/amount/category override, recurring toggle, row include/exclude checkbox, balance reconciliation option) + summary toast showing imported count and skipped duplicates.

### Out of Scope

- OCR for scanned/image-only PDF statements (digitally generated bank PDFs and CSVs only in Change 2).
- OFX or QIF bank statement formats.
- Direct Open Banking / Stitch / Plaid / Mono API syncing (deferred to v2; `source = 'bank_sync'` and `external_id` prepare the schema).
- Saved per-bank custom column mapping templates in the database (auto-detection covers common bank formats without extra tables).

## Capabilities

### New Capabilities
- `database`: `transactions.source` (`manual`, `csv_import`, `pdf_import`, `bank_sync`) and `transactions.external_id` columns with partial unique index for idempotent statement imports and future bank sync.
- `transactions`: Bank statement PDF and CSV upload, PDF text extraction (including password-protected statements), CSV column mapping, keyword auto-categorization, duplicate-safe batch import, and configurable balance reconciliation.

### Modified Capabilities
<!-- Main openspec/specs/ has not yet been synced from prior changes; the capabilities above represent the behavioral additions for this change. -->

## Impact

- **Database & Migrations**: `src/infrastructure/db/schema/finance.ts`, `drizzle/` (new migration).
- **Dependencies**: `unpdf` (serverless-safe pure ESM PDF text extractor).
- **Transactions feature**: `src/features/transactions/{domain,application,infrastructure,presentation,tests}/**`.
- **App Router & Composition**: `src/infrastructure/container.ts`, `src/app/(dashboard)/transactions/page.tsx`.
- **Prerequisites**: Builds on `manual-transactions-and-balance` (`AccountBalance.update()`, `TransactionRepository.save()`, `PageHeader` actions).
