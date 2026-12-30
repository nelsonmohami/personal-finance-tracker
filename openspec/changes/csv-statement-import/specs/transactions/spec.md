## ADDED Requirements

### Requirement: Bank Statement CSV Parsing and Column Mapping
The system SHALL parse RFC-4180 CSV bank statements client-side, auto-detect common column headers (`Date`, `Description`/`Narrative`/`Merchant`, signed `Amount` or separate `Debit`/`Credit`, and optional running `Balance`), and allow the user to adjust column mappings before importing.

#### Scenario: Parsing quoted CSV fields and common date/amount formats
- **WHEN** a user uploads a `.csv` statement containing quoted descriptions with commas, signed amounts (e.g., `-125.50`, `R 1,250.00`, `(45.00)`), or separate Debit/Credit columns, and dates in `YYYY-MM-DD`, `YYYY/MM/DD`, or `DD/MM/YYYY` format
- **THEN** the parser extracts normalized rows with exact integer minor units (`amountCents`) and valid ISO dates without floating-point drift, reporting any unparseable rows clearly.

#### Scenario: Rejecting oversized or empty CSV uploads
- **WHEN** a user uploads an empty CSV, an unsupported file type, a CSV exceeding 5 MB, or a statement exceeding 1,000 rows
- **THEN** the UI rejects the upload with an inline validation error before attempting to import.

### Requirement: Bank Statement PDF Text Extraction and Parsing
The system SHALL extract text server-side from digitally generated `.pdf` bank statements (including password-protected statements using an optional in-memory password that is never stored), parse South African and international transaction lines into normalized rows, and route them directly to the Review & Import step.

#### Scenario: Extracting transactions from a digitally generated SA bank PDF
- **WHEN** an authenticated user uploads a digitally generated `.pdf` bank statement containing transaction lines with dates (`DD/MM/YYYY`, `YYYY-MM-DD`, `DD MMM YYYY`, or `DD MMM` with statement year in header), descriptions, amounts (signed, `Cr`/`Dr` suffixed, or debit/credit columns), and optional trailing running balance
- **THEN** the system extracts the transaction rows with exact integer minor units (`amountCents`), skips headers, footers, page numbers, and opening/closing summary lines, auto-categorizes each row, and presents them in the editable Review & Import table.

#### Scenario: Unlocking a password-protected bank statement PDF
- **WHEN** a user uploads an encrypted `.pdf` bank statement without a password
- **THEN** the system detects that the PDF is password-protected and prompts the user to enter the PDF password inline.
- **WHEN** the user supplies the correct password and retries
- **THEN** the system extracts and parses the statement in memory without persisting the password.
- **WHEN** the user supplies an incorrect password
- **THEN** the system displays an inline incorrect-password error and allows retrying.

#### Scenario: Rejecting scanned/image-only or oversized PDFs
- **WHEN** a user uploads a PDF exceeding 10 MB, a scanned/image-only PDF with no extractable transaction text, or a PDF yielding more than 1,000 transaction rows
- **THEN** the system rejects the upload with a clear inline message explaining that only digitally generated bank statement PDFs up to 10 MB and 1,000 rows are supported.

### Requirement: Automatic Transaction Categorization
The system SHALL automatically suggest one of the 10 canonical `TransactionCategory` values for each parsed CSV or PDF row using deterministic merchant keyword matching (defaulting to `General`) and SHALL allow the user to override any row's category or recurring flag in the review step.

#### Scenario: Matching known merchant keywords
- **WHEN** a parsed statement row has a description matching a known merchant keyword (e.g., `"CHECKERS HYPER"` → `Groceries`, `"UBER TRIP"` → `Transportation`, `"NETFLIX.COM"` → `Entertainment`, `"ESKOM PREPAID"` → `Bills`)
- **THEN** the review table pre-selects the matched canonical category and allows the user to change it before confirming import.

#### Scenario: Falling back to General for unrecognized merchants
- **WHEN** a parsed statement row description does not match any keyword rule
- **THEN** the review table pre-selects `General`.

### Requirement: Duplicate-Safe Batch Import and Balance Reconciliation
The system SHALL compute a format-agnostic deterministic per-row import fingerprint (`stmt:<hash>`), skip rows whose `externalId` already exists for the authenticated user, persist all new rows atomically inside `UnitOfWork` with `source` set to `'csv_import'` or `'pdf_import'`, and apply the user's selected balance reconciliation mode.

#### Scenario: Re-importing an overlapping monthly bank statement (same or different format)
- **WHEN** an authenticated user imports a PDF or CSV statement that partially overlaps with previously imported transactions
- **THEN** rows whose `externalId` already exists for that user are skipped, only new rows are persisted with their corresponding `source` (`'pdf_import'` or `'csv_import'`), and the confirmation summary reports both `importedCount` and `skippedCount`.

#### Scenario: Preserving identical transactions occurring on the same date within one statement
- **WHEN** a single statement contains two separate rows with the same date, description, and amount (e.g., two identical coffee purchases on the same day)
- **THEN** each row receives a distinct occurrence index in its fingerprint so both rows are imported, while re-uploading the same statement skips both.

#### Scenario: Reconciling balance during import
- **WHEN** the user confirms an import with balance mode `"none"`
- **THEN** `accountBalances` remains unchanged.
- **WHEN** the user confirms an import with balance mode `"apply_delta"`
- **THEN** `accountBalances` atomically updates `income`, `expenses`, and `current` (clamped at `>= 0` if historical net debits exceed current) using only the newly imported (non-duplicate) transactions.
- **WHEN** the user confirms an import with balance mode `"set_statement_balance"` and a valid latest statement balance
- **THEN** `accountBalances.current` is atomically set to the statement's latest balance (non-negative) while `income` and `expenses` increment by the newly imported rows.
