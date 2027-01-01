# Design

## Context

See `proposal.md` for motivation and scope. Currently:
- `src/infrastructure/seed/starter-dataset.ts` hardcodes all starter transactions to June–August 2024 (`STARTER_REFERENCE_DATE = 2024-08-19T14:23:11.000Z`).
- `BudgetSpendingService.summarize()` matches transactions by `(getUTCFullYear(), getUTCMonth())` of `referenceDate` — assuming a calendar month starting on day `1`.
- `ListTransactionsUseCase` and `DrizzleTransactionRepository.findPaginated()` support `search`, `category`, `sort`, and `page`, but have no date-range (`fromDate` / `toDateExclusive`) filtering.
- `users` in `src/infrastructure/db/schema/auth.ts` stores `currency` but has no `financial_month_start_day` column.

## Goals / Non-Goals

**Goals:**
- Generate deterministic 3-month starter transactions relative to `Clock.now()` so seeded data always spans `[now - ~2 months, now]`.
- Introduce a pure, immutable `FinancialMonth` value object in `src/shared/domain/` supporting start days `1..28` so all bounded contexts share identical period-boundary math.
- Expose a consistent, accessible, URL-synced `MonthSelector` (`?month=YYYY-MM`) across `/`, `/transactions`, `/budgets`, and `/recurring-bills`.
- Keep all domain layers pure TypeScript (`eslint-plugin-boundaries` compliant) and preserve backward compatibility for existing tests and seeded/demo data.

**Non-Goals:**
- Storing historical budget limit snapshots per month (previous months evaluate past transactions against current budget limits).
- Timezone-specific per-user DST offsets (all financial month boundaries are evaluated consistently in UTC, matching existing `Transaction` and `BudgetSpendingService` UTC conventions).
- Supporting start days `29`, `30`, or `31` (clamped to `1..28` so every calendar month including February has an unambiguous start day).

## Decisions

### 1. `FinancialMonth` Period Keying & Boundary Semantics
- **Decision:** Key every financial month by `YYYY-MM` representing the **start month** when `startDay === 1` (e.g., `2027-01` → `Jan 1 .. Feb 1`), and when `startDay > 1`, key by the **closing/label month** (e.g., for `startDay = 25`, `2027-01` covers `25 Dec 2026 00:00:00Z` to `25 Jan 2027 00:00:00Z`).
- **Rationale:** South African payday-cycle budgets starting on the 25th of December are universally referred to as the "January" budget period (`25 Dec – 24 Jan`). Using `[startDate, endDateExclusive)` half-open UTC intervals guarantees zero overlap and zero missed boundary timestamps.
- **Alternative Considered:** Keying by the starting calendar month (`2026-12` for `25 Dec – 24 Jan`). Rejected because on January 10 users expect the current month key to be `2027-01`, not `2026-12`.

### 2. Dynamic 3-Month Starter Seeding
- **Decision:** Replace static `STARTER_TRANSACTIONS` dates with `buildStarterTransactions(now: Date)` in `src/infrastructure/seed/starter-dataset.ts`, taking `Clock` in `DrizzleUserSeeder`. Each template transaction specifies a `monthOffset` (`0`, `-1`, `-2`) and relative day/time offset anchored to `now`:
  - Non-recurring and already-paid recurring transactions in `monthOffset = 0` are placed on or before `now` (never in the future).
  - Recurring bills meant to showcase **Due Soon** (`+2`, `+4` days from `now`'s day) and **Upcoming** (`+8`, `+9` days from `now`'s day) are placed in `monthOffset = -1` and `monthOffset = -2` on those day-of-month offsets (clamped to valid days `1..28` so February works cleanly).
- **Rationale:** Guarantees that regardless of which day of the month a user signs up or resets demo data, the seeded dataset spans 3 months ending at `now`, contains zero future-dated transactions, and displays Paid, Due Soon, and Upcoming bills accurately.
- **Alternative Considered:** Simply shifting every 2024 date by `now - 2024-08-19`. Rejected because shifting a fixed delta can push `dueDay` values across month boundaries unevenly or produce future-dated entries on month-end dates.

### 3. Persisting `financial_month_start_day` on `users`
- **Decision:** Add `financial_month_start_day integer NOT NULL DEFAULT 1` with `CHECK (financial_month_start_day BETWEEN 1 AND 28)` to `users`, exposed through `User.financialMonthStartDay`, `UserRepository.updateFinancialMonthStartDay()`, and `SessionUser` / `GetUserProfileUseCase`.
- **Rationale:** Mirrors `users.currency` cleanly — no extra join table required, works inside existing `BetterAuthAdapter` / `UserMapper` patterns, and is automatically available to all Server Components via `requireSession()` or `GetUserProfileUseCase`.

### 4. Historical vs. Current Month Semantics Across Features
- **Transactions (`/transactions`)**: Defaults to `?month=<currentMonthKey>`. `TransactionRepository.findPaginated()` accepts optional `dateRange?: { start: Date; endExclusive: Date }`. Passing `?month=all` omits `dateRange` so users can still search across all time.
- **Budgets (`/budgets`)**: `BudgetSpendingService.summarize()` accepts a `FinancialMonth` (or `{ startDate, endDateExclusive }`) instead of raw `(year, month)`, filtering negative transactions by `tx.date >= startDate && tx.date < endDateExclusive`.
- **Recurring Bills (`/recurring-bills`)**:
  - When viewing the **current** financial month, `RecurringBillStatusPolicy.evaluate()` runs as today against the active reference date (deduplicating across history to show Paid / Due Soon / Upcoming).
  - When viewing a **previous** (completed) financial month, `ListRecurringBillsUseCase` filters recurring transactions that actually occurred inside `[startDate, endDateExclusive)` and marks them as Paid (with their actual historical amounts and summary totals for that month).
- **Overview (`/`)**:
  - When viewing the **current** financial month, displays `AccountBalance` (`current`, `income`, `expenses`) alongside current-month Budgets, Recurring Bills, and latest Transactions.
  - When viewing a **previous** financial month, keeps the live `Current Balance` card, computes **Income** and **Expenses** directly from transactions within that historical financial month (clearly labeled with the selected month), and scopes Budgets, Recurring Bills, and Transactions widgets to that month.

## Risks / Trade-offs

- **Existing seeded accounts with 2024 dates** → If a developer already seeded a local database before this change, their old 2024 transactions will still be viewable by stepping back or toggling "All time" on `/transactions`, and re-seeding / resetting produces dynamic 3-month data.
- **Demo account stale dates over time** → `DrizzleUserSeeder.seedStarterData` is idempotent on `existingBalance`; if the demo account was seeded months ago, its dates remain from when it was seeded unless reset. Documenting this is acceptable for v1.
- **Custom start day + recurring bill due-day ordering** → When `startDay > 1` (e.g., `25`), due days `25..31` fall earlier in the financial month than `1..24`. `RecurringBillStatusPolicy` should evaluate relative day offset within the financial month when `startDay > 1` so bills on the 26th are classified as Paid when today is the 10th of the next month!

## Migration Plan

1. Add `financialMonthStartDay` column and check constraint to `src/infrastructure/db/schema/auth.ts`.
2. Run `npm run db:generate` to create the Drizzle SQL migration under `drizzle/`.
3. Run `npm run db:migrate` locally (and CI staging workflow applies it automatically on merge to `staging`).
4. Rollback: drop `financial_month_start_day` column from `users` if needed (non-destructive, additive column with default `1`).
