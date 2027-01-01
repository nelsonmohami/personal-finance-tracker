# Tasks

## 1. Shared `Pots` Category, Database Migration & ESLint Boundaries

- [x] 1.1 Add `"Pots"` to `TRANSACTION_CATEGORIES` in `src/shared/domain/value-objects/transaction-category.ts`, update `src/shared/tests/domain/transaction-category.test.ts` and `src/infrastructure/seed/starter-dataset.test.ts` as needed, and verify unit tests pass.
- [x] 1.2 Update `CANONICAL_CATEGORIES_SQL` in `src/infrastructure/db/schema/finance.ts` to include `'Pots'`, generate and apply the Drizzle migration (`drizzle/0003_*.sql`), update `eslint.config.mjs` to allow `pots` application → `transactions` domain and `transactions` application → `pots` domain, and verify with `database-infrastructure.integration.test.ts` and `npm run lint`.

## 2. Automatic Pot Transaction Recording & Pot-to-Pot Transfers (`pots`)

- [x] 2.1 Update `DepositToPotUseCase` and `WithdrawFromPotUseCase` (and wire `transactionRepository` in `src/infrastructure/container.ts`) to atomically save a `"Pots"` transaction inside `UnitOfWork`; verify with unit tests in `src/features/pots/tests/application/pot-transfers.use-case.test.ts`.
- [x] 2.2 Implement `TransferBetweenPotsUseCase` (`src/features/pots/application/use-cases/transfer-between-pots.use-case.ts`), register in `container.ts`, and verify atomic pot-to-pot transfer, unchanged `AccountBalance`, `"Pots"` transaction recording, and validation/insufficient-funds errors in `src/features/pots/tests/application/pot-transfers.use-case.test.ts`.
- [x] 2.3 Add `transferBetweenPotsSchema`, `transferBetweenPotsAction` (revalidating `/pots`, `/transactions`, `/`), `PotTransferDialog`, and a **Transfer** action on `PotCard` / `PotsView` (shown when user has `>= 2` pots); verify with `npm run lint` and `npm run build`.

## 3. Statement / Bank Sync for `Pots` Category with Yes/No Confirmation & Deduplication (`transactions`)

- [x] 3.1 Add pure-domain pot matching helper (`matchStatementRowToPot`) in `src/features/transactions/domain/services/transaction-categorizer.ts` and verify keyword/pot-name matching with unit tests in `src/features/transactions/tests/domain/statement-import.service.test.ts`.
- [x] 3.2 Extend `ImportStatementRowInput`, `import-statement.schema.ts`, and `ImportTransactionsUseCase` (wiring `potRepository` in `container.ts`) to enforce `potSyncConfirmed === true` for `"Pots"` rows, update the matched pot atomically inside `UnitOfWork`, and skip duplicates matching either `external_id` or existing `"Pots"` transactions by `(dateYmd, amountCents, occurrenceCount)`; verify with unit tests in `src/features/transactions/tests/application/import-transactions.use-case.test.ts`.
- [x] 3.3 Update `/transactions` (`page.tsx`), `ImportStatementButton`, and `ImportStatementDialog` to pass the user's pots into the statement review step, detect candidate `"Pots"` rows, display quick **Yes / No** legitimacy confirmation buttons + target pot selector, prevent importing unconfirmed `"Pots"` rows, and revalidate `/pots` after import.

## 4. End-to-End Verification

- [x] 4.1 Run full `npm run lint`, `npm run test`, and `npm run build` and verify zero ESLint errors, all unit and PostgreSQL integration tests passing, and a clean production build.
