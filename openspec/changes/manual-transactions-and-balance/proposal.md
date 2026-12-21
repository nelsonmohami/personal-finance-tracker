# Proposal

## Why

Currently, every newly registered user is seeded with static August 2024 sample data, and both `AccountBalance` and `Transaction` are read-only from the UI — users cannot set their real bank balance or record, edit, or delete their own income and expenses. Adding manual balance reconciliation, transaction CRUD, and clean-slate onboarding/reset makes v1 genuinely usable for real personal finances without requiring third-party bank API integration.

## What Changes

- **Manual Balance Management (`balance`)**:
  - Extend `AccountBalance` domain entity with `update()`, `applyTransaction()`, `revertTransaction()`, and `replaceTransaction()` invariants while preserving non-negative `current`, `income`, and `expenses` checks.
  - Add `UpdateAccountBalanceUseCase`, Zod validation schema, `updateAccountBalanceAction` Server Action, and an `EditBalanceDialog` triggered from the Current Balance card on `/`.
- **Manual Transaction CRUD (`transactions`)**:
  - Extend `TransactionRepository` (`DrizzleTransactionRepository` and `InMemoryTransactionRepository`) with `findById`, `save`, and `delete`.
  - Add `CreateTransactionUseCase`, `UpdateTransactionUseCase`, and `DeleteTransactionUseCase` that atomically persist transaction changes and apply/revert/replace balance deltas inside `UnitOfWork`.
  - Add Zod schemas, Server Actions (`createTransactionAction`, `updateTransactionAction`, `deleteTransactionAction`), `TransactionFormDialog` (Expense/Income toggle, Name, Amount, Category, Date, Recurring), `DeleteTransactionDialog`, a reusable `+ Add Transaction` header action on `/` and `/transactions`, and row-level Edit/Delete actions in `TransactionsTable`.
- **Clean-Slate Onboarding & Account Data Reset (`identity` & `user-profile-settings`)**:
  - Extend `UserSeederPort` (`DrizzleUserSeeder` and `FakeUserSeeder`) with `initializeEmptyAccount(userId, initialBalanceCents?)` and `resetAccountData(userId)`.
  - Update `RegisterUserUseCase` and `/signup` (`SignupForm`) so new accounts default to a clean slate (with an optional starting balance input) and an opt-in **"Start with sample data"** checkbox; keep the shared Demo Account (`demo@finance.app`) pre-seeded.
  - Add `ResetAccountDataUseCase`, `resetAccountDataAction`, and a **"Reset Financial Data"** confirmation dialog on `/profile` (disabled for the shared demo account) so existing users can clear starter/sample data and start fresh.
- **Explicit Boundary Contract**:
  - Update `eslint.config.mjs` to allow `transactions` application use cases to import `balance` domain ports (`AccountBalanceRepository`), mirroring `pots`.

### Out of Scope

- Bank statement CSV/OFX import and deduplication (planned as Change 2: `csv-statement-import`).
- Direct Open Banking / third-party bank API integrations (deferred to v2).
- Database schema migrations for `transactions.source` or `transactions.externalId` (deferred to Change 2 alongside CSV import).
- Overdraft / negative cash balances (`account_balances_current_non_negative` constraint remains enforced).

## Capabilities

### New Capabilities
- `balance`: Manual account balance reconciliation (`current`, `income`, `expenses`) and atomic transaction delta domain operations (`applyTransaction`, `revertTransaction`, `replaceTransaction`).
- `transactions`: Manual transaction creation, editing, and deletion with atomic balance synchronization across `/transactions`, `/`, `/budgets`, and `/recurring-bills`.
- `identity`: Clean-slate user registration with optional starting balance and opt-in sample data seeding.
- `user-profile-settings`: One-click financial data reset on `/profile` for non-demo accounts.

### Modified Capabilities
<!-- Main openspec/specs/ has not yet been synced from prior changes; the capabilities above represent the behavioral additions for this change. -->

## Impact

- **Balance feature**: `src/features/balance/{domain,application,presentation,tests}/**`
- **Transactions feature**: `src/features/transactions/{domain,application,infrastructure,presentation,tests}/**`
- **Identity & Seeding**: `src/shared/application/ports/user-seeder.port.ts`, `src/infrastructure/seed/user-seeder.ts`, `src/shared/tests/fakes/fake-user-seeder.ts`, `src/features/identity/{application,presentation,tests}/**`
- **App Router & Composition**: `src/infrastructure/container.ts`, `src/app/(dashboard)/page.tsx`, `src/app/(dashboard)/transactions/page.tsx`, `eslint.config.mjs`
- **No DB migration required**: Reuses existing `account_balances`, `transactions`, `budgets`, and `pots` tables; `TransactionAvatar` already falls back to deterministic initials when `avatar` is `""`.
