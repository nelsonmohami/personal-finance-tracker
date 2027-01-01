# Design

## Context

See `proposal.md` for motivation and scope. Currently:
- `TRANSACTION_CATEGORIES` contains 10 categories; PostgreSQL `CHECK` constraints mirror that list in `src/infrastructure/db/schema/finance.ts`.
- `DepositToPotUseCase` and `WithdrawFromPotUseCase` update `Pot` and `AccountBalance` inside `UnitOfWork` without writing to `TransactionRepository`.
- `ImportTransactionsUseCase` deduplicates statement rows by `externalId` (`stmt:<SHA-256>`) and updates `AccountBalance` per `balanceMode`, with no awareness of `PotRepository`.
- `eslint.config.mjs` allows `pots` application → `balance` domain, and `transactions` application → `balance` domain.

## Goals / Non-Goals

**Goals:**
- Provide an automatic, atomic ledger audit trail for every pot deposit, withdrawal, and pot-to-pot transfer.
- Keep `"Pots"` statement sync strictly scoped to linked bank/statement imports (`csv_import`, `pdf_import`, `bank_sync`), gated by explicit quick **Yes / No** confirmation both in the UI and server-side.
- Prevent double-counting when a user records a pot transfer in-app and later imports their bank statement (or re-imports an overlapping statement).

**Non-Goals:**
- Reversing pot balances when a user manually deletes a `"Pots"` transaction from `/transactions` (pot balance mutations are owned by `/pots` and confirmed statement sync).
- Automatic background Open Banking polling (v2).

## Decisions

### 1. Ledger Representation of Pot Movements
- **Deposit (Balance → Pot)**: `category = "Pots"`, `name = "Transfer to <pot.name>"`, `amountCents = -amount.cents`, `source = "manual"`.
- **Withdrawal (Pot → Balance)**: `category = "Pots"`, `name = "Withdrawal from <pot.name>"`, `amountCents = +amount.cents`, `source = "manual"`.
- **Pot-to-Pot Transfer (Pot A → Pot B)**: `category = "Pots"`, `name = "Pot Transfer: <source.name> → <dest.name>"`, `amountCents = -amount.cents`, `source = "manual"`. Single clean ledger entry (avoids cluttering the ledger with two rows); `AccountBalance` is unchanged.
- **Backward Compatibility**: Inject `transactionRepository?: TransactionRepository` into `DepositToPotUseCase` and `WithdrawFromPotUseCase` (required in `container.ts`, optional in constructor so existing unit tests without a tx repo continue to pass while new tests verify ledger recording).

### 2. Statement Pot Matching & Quick Yes/No Confirmation
- **Detection**: Pass the user's existing pots (`{ id, name }[]`) into `/transactions` → `ImportStatementButton` → `ImportStatementDialog`. Add a pure domain helper `matchStatementRowToPot(description, pots)` in `src/features/transactions/domain/services/transaction-categorizer.ts` that checks whether the normalized description contains a pot's name (when name length >= 3) or savings-pot transfer keywords (`"savings pot"`, `"transfer to pot"`, `"pot transfer"`).
- **UI Confirmation**: Any row in the Statement Import Review step whose category is `"Pots"` displays an inline confirmation bar with:
  - Target pot dropdown (pre-selected if matched by name)
  - Quick **`Yes`** (legitimate — sync & add) and **`No`** (skip) buttons.
  - Rows with `category === "Pots"` start in `potSyncStatus: "pending"` (unconfirmed); the `"Import"` button is disabled or prompts the user if any included `"Pots"` row is still `"pending"`, and clicking `"No"` automatically unchecks/excludes that row.
- **Server-Side Enforcement**: `ImportStatementRowInput` gains optional `potId?: string` and `potSyncConfirmed?: boolean`. In `ImportTransactionsUseCase`:
  - If `row.category === "Pots"`, require `row.potSyncConfirmed === true` (throw `ValidationError` otherwise).
  - If `row.potId` is provided and confirmed, load the pot scoped by `userId` inside `UnitOfWork`: negative `amountCents` (outflow to pot) calls `pot.deposit(amount.abs(), now)`, positive `amountCents` (inflow from pot) calls `pot.withdraw(min(amount, pot.total), now)` (only when `pot.total > 0`), and persists the pot atomically with the imported transaction.

### 3. Duplicate Prevention Against Already-Added Pot Transactions
- In `ImportTransactionsUseCase`, in addition to `findExistingExternalIds(userId, candidateExternalIds, tx)`, if any candidate row has `category === "Pots"`, query existing `"Pots"` transactions for that user (`findByUserIdAndCategories(userId, [TransactionCategory.create("Pots")], tx)`) and build a set of `${dateYmd}|${amountCents}` keys.
- Any `"Pots"` candidate matching an existing `externalId` OR an existing `${dateYmd}|${amountCents}` key is skipped (incrementing `skippedCount`) and does NOT mutate the pot total.

### 4. ESLint Boundary Rules
- Update `eslint.config.mjs`:
  - Allow `feature-application` (`pots`) → `feature-domain` (`transactions`).
  - Allow `feature-application` (`transactions`) → `feature-domain` (`pots`).

## Risks / Trade-offs

- **Two legitimate identical-amount pot transfers on the same day** → Comparing `${dateYmd}|${amountCents}` against existing `"Pots"` transactions protects against double-syncing manual + statement entries on the same day; if a user intentionally made two identical-amount deposits on the same day, counting existing occurrences vs. candidate occurrences allows the 2nd transfer through if only 1 exists. Using occurrence counts (`existingCount` vs `candidateOccurrenceIndex`) handles this cleanly!
- **Budget dropdowns & `Pots` category** → Since `"Pots"` is a canonical `TransactionCategory`, users can filter `/transactions?category=Pots` and optionally even track a `"Pots"` savings target; existing starter datasets remain valid.

## Migration Plan

1. Update `CANONICAL_CATEGORIES_SQL` in `src/infrastructure/db/schema/finance.ts` to include `'Pots'`.
2. Run `npm run db:generate` to create migration `drizzle/0003_*.sql` updating the check constraints.
3. Run `npm run db:migrate` locally and verify in `database-infrastructure.integration.test.ts`.
