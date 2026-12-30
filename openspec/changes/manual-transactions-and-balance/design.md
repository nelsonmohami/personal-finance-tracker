# Design

## Context

See `proposal.md` for motivation and scope.

Current architecture constraints relevant to this design:
- `account_balances` enforces `CHECK (current_cents >= 0)`, `CHECK (income_cents >= 0)`, and `CHECK (expenses_cents >= 0)` in `src/infrastructure/db/schema/finance.ts`.
- `transactions.avatar` is `NOT NULL`, and `TransactionAvatar` (`src/shared/presentation/components/ui/transaction-avatar.tsx`) already renders deterministic colored initials when `avatar` is `""`.
- `eslint.config.mjs` enforces strict Clean Architecture / DDD boundaries via `eslint-plugin-boundaries`: `feature-application` layers may only import another feature's `feature-domain` when explicitly whitelisted, and `feature-presentation` layers may not import another feature's domain directly.
- `ReferenceDatePolicy` derives the active month for Budgets and Recurring Bills from the user's latest transaction date, falling back to `Clock.now()` when a user has no transactions.

## Goals / Non-Goals

**Goals:**
- Allow users to set/reconcile their balance and create, edit, and delete transactions with atomic balance synchronization via `UnitOfWork`.
- Keep all monetary arithmetic in integer minor units via `Money` and preserve existing database check constraints without requiring a schema migration.
- Give new users a clean slate by default (with optional starting balance and opt-in sample data) and give existing non-demo users a one-click financial data reset on `/profile`.
- Maintain full desktop, tablet, and mobile responsiveness, inline validation, and keyboard accessibility matching existing `budgets`/`pots` modals.

**Non-Goals:**
- Deriving `income` and `expenses` solely from summing `transactions` (would break the seeded demo account's fixed starter figures and existing balance tests).
- Supporting negative/overdraft `current` balances.
- CSV statement import or bank API integration (Change 2 / v2).

## Decisions

### 1. Atomic Balance Updates via Domain Methods on `AccountBalance`
- **Decision:** Keep `current`, `income`, and `expenses` stored on `AccountBalance` and add `update()`, `applyTransaction()`, `revertTransaction()`, and `replaceTransaction()` methods directly on the entity. Transaction mutation use cases load both aggregates inside `UnitOfWork.execute()` and save them together.
- **Rationale:** Matches the existing `pots` (`DepositToPotUseCase` / `WithdrawFromPotUseCase` / `DeletePotUseCase`) pattern, preserves the demo account's starter balance figures, and keeps `account_balances` non-negative check constraints enforced in the domain before hitting Postgres.
- **Alternative Considered:** Computing `income` and `expenses` dynamically from `transactions` on every read. Rejected for Change 1 because starter balance figures do not equal the sum of starter transactions, and stored totals allow users to reconcile historical income/expenses directly via the Edit Balance dialog.

### 2. Clamping on `revertTransaction()` vs. Throwing on `applyTransaction()` / `replaceTransaction()`
- **Decision:** Creating an expense or editing a transaction such that `current` would drop below `0` throws `InsufficientFundsError` (mapped via `error instanceof DomainError && error.code === "INSUFFICIENT_FUNDS"` in `transaction.actions.ts`, matching `pot.actions.ts` without violating presentation boundaries). Deleting an existing transaction clamps `current`, `income`, and `expenses` at `0` via `Math.max(0, ...)`.
- **Rationale:** Prevents accidental overdrafts when recording new expenses, while ensuring users are never blocked from deleting an old/seeded income transaction after funds were moved into savings pots or spent.

### 3. Cross-Feature Boundary Contract for `transactions` → `balance`
- **Decision:** Extend the explicit cross-feature rule in `eslint.config.mjs` so `feature-application` for `["pots", "transactions"]` may import `feature-domain` from `balance` (`AccountBalanceRepository`). Presentation actions inspect `DomainError.code === "INSUFFICIENT_FUNDS"` instead of importing `InsufficientFundsError`.
- **Rationale:** Mirrors the existing `pots` contract and keeps `transactions` presentation decoupled from `balance` internals.

### 4. Date Parsing for Manual Transactions
- **Decision:** Accept `YYYY-MM-DD` strings from `<input type="date">` and normalize them to `${date}T12:00:00.000Z` (UTC noon) in `parseTransactionDate`, while also accepting full ISO-8601 timestamps.
- **Rationale:** `ListTransactionsUseCase` formats dates in `UTC`. Storing date-only inputs at UTC noon prevents off-by-one-day shifts across timezones.

### 5. Clean-Slate Onboarding & Data Reset via `UserSeederPort`
- **Decision:** Extend `UserSeederPort` (`DrizzleUserSeeder` + `FakeUserSeeder`) with `initializeEmptyAccount(userId, initialBalanceCents, tx?)` and `resetAccountData(userId, tx?)`. `RegisterUserUseCase` defaults `includeSampleData` to `false` (calling `initializeEmptyAccount`), while `LoginDemoUseCase` continues calling `seedStarterData`. A new `ResetAccountDataUseCase` in `identity` blocks the shared demo account and executes `resetAccountData` inside `UnitOfWork`.
- **Rationale:** Centralizes per-user multi-table provisioning and cleanup in `src/infrastructure/seed/user-seeder.ts` without leaking Drizzle table schemas into `identity` application use cases.

### 6. UI Entry Points
- **Balance Edit:** Add an `Edit` button on the Current Balance card in `BalanceSummaryCards` opening `EditBalanceDialog`.
- **Add Transaction:** Add a reusable `AddTransactionButton` (`+ Add Transaction`) in the `PageHeader` of both `/` (Overview) and `/transactions`, opening `TransactionFormDialog` in `"create"` mode.
- **Edit / Delete Transaction:** Add a row-level `DropdownMenu` (`...`) on desktop table rows and mobile list items in `TransactionsTable` opening `TransactionFormDialog` (`"edit"` mode) and `DeleteTransactionDialog`.
- **Reset Financial Data:** Add a `"Reset Financial Data"` action and confirmation dialog in the Danger Zone section of `/profile` (disabled for `demo@finance.app`).

## Risks / Trade-offs

- **[Existing `RegisterUserUseCase` tests expect starter seeding by default]** → Update `register-user.use-case.test.ts` to cover both clean-slate registration (default, with and without starting balance) and opt-in `includeSampleData: true`.
- **[Users with `0.00` balance trying to log an expense first]** → Surface a clear inline error on the Amount field (`Exceeds available balance (R0.00). Update your current balance first or add income.`) so the next step is obvious.
- **[Empty states across Overview, Budgets, Pots, Recurring Bills for clean-slate users]** → Existing views already handle empty arrays gracefully, and `ReferenceDatePolicy` falls back to `Clock.now()` when there are no transactions.
