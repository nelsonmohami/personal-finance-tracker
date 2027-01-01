# Proposal

## Why

Currently, moving money into or out of a savings pot updates `AccountBalance` and `Pot` totals without leaving any audit trail in the Transactions ledger, and users cannot transfer funds directly between two pots. Furthermore, when users import bank statements (`.pdf` or `.csv`) containing savings-pot transfers, there is no `Pots` category or confirmation workflow to safely sync legitimate bank-recorded pot transfers without double-counting transactions that were already added.

## What Changes

- **Canonical `Pots` Category (`shared`, `database`)**:
  - Add `"Pots"` to `TRANSACTION_CATEGORIES` (`TransactionCategory` value object) and update the PostgreSQL `CHECK` constraints in `src/infrastructure/db/schema/finance.ts` with a Drizzle migration.
- **Automatic Transaction Recording for Pot Movements (`pots`, `transactions`)**:
  - Update `DepositToPotUseCase` (Balance → Pot) and `WithdrawFromPotUseCase` (Pot → Balance) to atomically record a `Transaction` (`category = "Pots"`, `source = "manual"`) inside the same `UnitOfWork` transaction.
  - Add `TransferBetweenPotsUseCase` (Pot A → Pot B) that atomically withdraws from the source pot, deposits into the destination pot (leaving `AccountBalance` unchanged), and records a `Pots` transfer transaction in the ledger.
  - Add `transferBetweenPotsAction`, Zod schema, and a `PotTransferDialog` triggered from `PotCard` on `/pots` (when the user owns at least 2 pots) with live balance previews for both pots.
- **Statement / Bank Sync for `Pots` Category with Quick Yes/No Confirmation & Deduplication (`transactions`, `pots`)**:
  - Restrict automatic `Pots` sync matching strictly to linked bank/statement imports (`csv_import`, `pdf_import`, and future `bank_sync`), never triggering pot balance sync on manual transaction forms.
  - In the Statement Import review step (`ImportStatementDialog`), detect candidate pot transfers (matching user pot names or savings-transfer keywords), pre-select category `"Pots"` and target pot, and require explicit user confirmation via quick **Yes / No** buttons before any `Pots` row can be added.
  - Enforce server-side in `ImportTransactionsUseCase` that `category === "Pots"` rows require `potSyncConfirmed === true`, atomically sync the confirmed pot's total inside `UnitOfWork`, and skip any row already present by `external_id` OR matching an already-recorded `Pots` transaction on the same date and amount so duplicates are never double-synced.
- **Explicit Boundary Contract**:
  - Update `eslint.config.mjs` to allow `pots` application use cases to import `transactions` domain ports (`Transaction`, `TransactionRepository`) and `transactions` application use cases to import `pots` domain ports (`PotRepository`).

### Out of Scope

- Direct Open Banking API connections (deferred to v2; this workflow already supports `source = 'bank_sync'` when added).
- User engagement reminders, notifications, and onboarding guide (tracked in Change #3: `user-engagement-and-notifications`).
- Google OAuth authentication (tracked in Change #4: `google-auth`).

## Capabilities

### New Capabilities
- `shared`: `"Pots"` canonical transaction category in `TransactionCategory`.
- `database`: Updated PostgreSQL category `CHECK` constraints permitting `"Pots"` on `transactions` and `budgets`.
- `pots`: Automatic ledger transaction recording on pot deposit/withdrawal, atomic pot-to-pot transfer (`Pot A → Pot B`) with UI dialog, and ledger recording.
- `transactions`: Bank/statement-only `Pots` category sync with quick Yes/No legitimacy confirmation, pot balance update on confirmed import, and duplicate prevention against both previously imported and manually recorded pot transactions.

### Modified Capabilities
<!-- Main openspec/specs/ has not yet been synced from prior changes; delta specs below capture all behavioral additions/updates for this change. -->

## Impact

- **Shared & Database**: `src/shared/domain/value-objects/transaction-category.ts`, `src/infrastructure/db/schema/finance.ts`, `drizzle/` (new migration).
- **ESLint Boundaries**: `eslint.config.mjs`.
- **Pots Feature**: `src/features/pots/{application,presentation,tests}/**`, `src/app/(dashboard)/pots/page.tsx`.
- **Transactions Feature**: `src/features/transactions/{domain,application,infrastructure,presentation,tests}/**`, `src/app/(dashboard)/transactions/page.tsx`.
- **Composition Root**: `src/infrastructure/container.ts`.
