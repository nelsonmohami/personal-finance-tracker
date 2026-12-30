# Tasks

## 1. Database Schema & Migration

- [x] 1.1 Add `source` (`'manual' | 'csv_import' | 'pdf_import' | 'bank_sync'`, default `'manual'`) and nullable `external_id` with a partial unique index `(user_id, external_id) WHERE external_id IS NOT NULL` to `transactions` in `src/infrastructure/db/schema/finance.ts`, generate the Drizzle migration under `drizzle/`, and verify `npm run lint` passes.

## 2. CSV & PDF Parsing, Auto-Categorization & Fingerprint Services

- [x] 2.1 Implement pure domain services in `src/features/transactions/domain/services/` (`csv-parser.ts`, `csv-column-detector.ts`, `pdf-statement-parser.ts`, `transaction-categorizer.ts`, `import-fingerprint.ts`) supporting RFC-4180 CSVs, SA/international PDF statement line parsing (`DD/MM/YYYY`, `DD MMM`, `Cr`/`Dr`, trailing running balance, header/footer skipping), keyword categorization, and format-agnostic `stmt:` occurrence-indexed fingerprints, and verify unit tests in `src/features/transactions/tests/domain/statement-import.service.test.ts` pass.
- [x] 2.2 Install `unpdf`, define `PdfTextExtractorPort` in `src/features/transactions/application/ports/pdf-text-extractor.port.ts`, implement `UnpdfTextExtractor` in `src/features/transactions/infrastructure/unpdf-text-extractor.ts` (supporting optional passwords and typed error handling for encrypted/unreadable PDFs), and verify `npm run lint` passes with zero boundary violations.
- [x] 2.3 Extend `Transaction` entity (`src/features/transactions/domain/entities/transaction.ts`) and `TransactionMapper` with `source` and `externalId` (defaulting to `'manual'` and `null`), extend `TransactionRepository` (`DrizzleTransactionRepository` and `InMemoryTransactionRepository`) with `findExistingExternalIds` and `saveMany`, and verify existing + new domain tests pass.

## 3. Batch Import & PDF Parse Application Use Cases

- [x] 3.1 Implement `ParsePdfStatementUseCase` and `ImportTransactionsUseCase` (`src/features/transactions/application/use-cases/`) with DTOs, cross-format deduplication, `source: 'csv_import' | 'pdf_import'`, and all three balance reconciliation modes (`none`, `apply_delta`, `set_statement_balance`), wire into `src/infrastructure/container.ts`, and verify unit tests in `src/features/transactions/tests/application/import-transactions.use-case.test.ts` cover PDF parsing, password-protected errors, deduplication, same-day identical rows, balance modes, and `UnitOfWork` atomicity.

## 4. Import Statement UI & Server Actions

- [x] 4.1 Implement `import-statement.schema.ts`, `parsePdfStatementAction`, and `importTransactionsAction` in `src/features/transactions/presentation/actions/transaction.actions.ts` with route revalidation (`/`, `/transactions`, `/budgets`, `/recurring-bills`) and verify TypeScript compilation passes.
- [x] 4.2 Implement `ImportStatementDialog` (Upload `.pdf`/`.csv` with encrypted PDF password prompt → CSV Column Mapping step → shared Review & Import table with inline category/recurring overrides and balance reconciliation selector) and `ImportStatementButton`, mount next to `AddTransactionButton` in `src/app/(dashboard)/transactions/page.tsx`, and verify `npm run lint` passes with zero errors or warnings.

## 5. End-to-End Verification

- [x] 5.1 Run full unit test suite, `npm run lint`, and `npm run build`, confirming zero errors across all features, boundary rules, and routes.
