# Design

## Context

See `proposal.md` for motivation and scope. `recurring-bills` builds on:
- `shared-domain-kernel` (`Money`, `Currency`, `ReferenceDatePolicy`, `TransactionCategory`, `ValidationError`)
- `database-infrastructure` (`Clock` port, `SystemClock`, `src/infrastructure/container.ts`)
- `identity-auth` (`SessionServicePort.requireSession()` returning `{ userId, name, email, currency }`)
- `transactions-ledger` (merged on this branch: `Transaction`, `TransactionRepository.findRecurringByUserId`, `TransactionRepository.findLatestTransactionDate`, `DrizzleTransactionRepository` wired as `container.transactionRepository`, `InMemoryTransactionRepository`, `buildTransaction`, shared `shadcn/ui` primitives `Table`, `Input`, `Select`, `Button`, `Skeleton`, `TransactionAvatar`, and `useNavigationProgress()`)

Repository constraints shaping this design:
- `ARCHITECTURE.md` Section 2 specifies that `recurring-bills` intentionally omits an `infrastructure/` folder and reads via `TransactionRepository` from `transactions`.
- `eslint.config.mjs` enforces `eslint-plugin-boundaries`:
  - `src/features/recurring-bills/domain` may import `shared-domain` and own `feature-domain` only (it cannot import `transactions/domain`).
  - `src/features/recurring-bills/application` is explicitly permitted to import `transactions/domain`.
  - `src/features/recurring-bills/presentation` may import `shared-domain`, `shared-presentation`, `container`, and own `feature-domain`/`feature-application`/`feature-presentation` (never `transactions/presentation` or `infrastructure`).
  - `src/app/(dashboard)/recurring-bills/page.tsx` (`app`) may import `container`, `shared-domain`, `shared-presentation`, `feature-application`, and `feature-presentation`.
- `next.config.ts` sets `cacheComponents: true`, so reading `searchParams` and `sessionService.requireSession()` must live inside a `<Suspense>` boundary below the static `PageHeader`.

## Goals / Non-Goals

**Goals:**
- Implement pure domain deduplication, UTC day-of-month extraction, ordinal formatting (`Monthly - 2nd`), and Paid / 5-day Due Soon / Upcoming classification in `recurring-bills/domain` without violating `eslint-plugin-boundaries`.
- Evaluate the active timeline using `ReferenceDatePolicy.resolve(latestOverallTransactionDate, clock.now())` so non-recurring newest transactions (such as `2024-08-19` in starter data) govern `referenceDay`.
- Compute full-ledger summary counts and integer-cent totals (Total Bills, Paid Bills, Total Upcoming including Due Soon, Due Soon) independently of table search queries.
- Provide URL-synced `search` and `sort` controls and responsive desktop/tablet/mobile UI styled with Figma design tokens.

**Non-Goals:**
- Creating a separate `recurring_bills` PostgreSQL table or `infrastructure/` folder.
- Implementing the Overview dashboard `BillsWidget` (`overview`).

## Decisions

### 1. Module Layout Matching `ARCHITECTURE.md` & `eslint-plugin-boundaries`
```text
src/features/recurring-bills/
├── domain/
│   ├── entities/recurring-bill.ts
│   ├── value-objects/
│   │   ├── bill-status.ts
│   │   └── recurring-bill-sort.ts
│   ├── services/recurring-bill-policy.ts
│   └── index.ts
├── application/
│   ├── dtos/recurring-bills.dto.ts
│   ├── use-cases/list-recurring-bills.use-case.ts
│   └── index.ts
├── presentation/
│   ├── schemas/recurring-bills-query.schema.ts
│   └── components/
│       ├── bills-summary.tsx
│       ├── bills-table.tsx
│       └── recurring-bills-view.tsx
└── tests/
    ├── domain/
    │   ├── bill-status.test.ts
    │   └── recurring-bill-policy.test.ts
    └── application/
        └── list-recurring-bills.use-case.test.ts
```
- **Rationale**: Exact match with `ARCHITECTURE.md` Section 5 (omitting `infrastructure/`) and `eslint.config.mjs`.

### 2. Boundary-Compliant Domain Input Snapshot
Because `eslint.config.mjs` disallows cross-feature imports inside `feature-domain`, `src/features/recurring-bills/domain/services/recurring-bill-policy.ts` defines a pure `RecurringTransactionInput` interface (`id`, `avatar`, `name`, `category`, `date`, `amount`, `recurring`, `createdAt`) typed strictly from `@/shared/domain`. `ListRecurringBillsUseCase` in `recurring-bills/application` (which is allowed to import `@/features/transactions/domain`) fetches `Transaction` instances via `TransactionRepository` and passes them directly to `RecurringBillStatusPolicy`.
- **Rationale**: Preserves strict domain decoupling while avoiding redundant mapper boilerplate.
- **Alternative considered**: Modifying `eslint.config.mjs` to allow `recurring-bills/domain` → `transactions/domain` — rejected to honor the existing architectural boundary policy.

### 3. Deduplication, Positive Magnitude, UTC Day-of-Month & Reference Date
- `RecurringBillStatusPolicy.evaluate(transactions, referenceDate)`:
  1. Filters transactions with `recurring === true`.
  2. Deduplicates by `tx.name` (trimmed vendor name key), keeping the occurrence with the newest `date.getTime()` (using `createdAt` then `id` as deterministic tie-breakers).
  3. Extracts `dueDay = latest.date.getUTCDate()` (`1..31`), formats `dueDateLabel` with English ordinal suffixes (`1st`, `2nd`, `3rd`, `11th`, `12th`, `13th`, `21st`, `22nd`, `23rd`, etc. → `Monthly - <ordinal>`), and stores `amount = latest.amount.abs()` (`Money`, non-negative positive magnitude).
- `ListRecurringBillsUseCase` fetches `findRecurringByUserId(userId)` and `findLatestTransactionDate(userId)` in parallel via `Promise.all`, then resolves `referenceDate = ReferenceDatePolicy.resolve(latestTransactionDate, clock.now())`.
- **Rationale**:
  - Starter and PostgreSQL timestamps are stored in UTC (`2024-08-19T14:23:11.000Z`), so `getUTCDate()` ensures identical due-day and reference-day results across server timezones.
  - Using `latestTransactionDate` across all user transactions (not only recurring ones) yields `2024-08-19` (`referenceDay = 19`) in starter data rather than `2024-08-15`, matching `SPEC.md` Sections 2.4 & 3.7.
  - Taking `latest.amount.abs()` aligns negative expense ledger rows (e.g., `-10000`) with positive bill displays (`R100.00`, `R384.98`) and `highest`/`lowest` sorting.

### 4. `BillStatus` Classification & Full-Ledger Summary Aggregation
- `BillStatus` models `"paid" | "due-soon" | "upcoming"`:
  - `dueDay <= referenceDay` → `"paid"`
  - `dueDay > referenceDay && dueDay <= referenceDay + 5` → `"due-soon"`
  - `dueDay > referenceDay + 5` → `"upcoming"`
  - Helper `countsTowardUpcoming()` returns `true` for both `"due-soon"` and `"upcoming"` (`dueDay > referenceDay`).
- `ListRecurringBillsUseCase` aggregates `summary` (`totalBillsCents`, `totalBillsCount`, `paidCount`, `paidTotalCents`, `upcomingCount`, `upcomingTotalCents`, `dueSoonCount`, `dueSoonTotalCents`) across **all** deduplicated recurring bills before applying `search` filtering and `sort` ordering to the `bills` table rows, returning plain serializable DTOs formatted in the user's active `Currency`.
- **Rationale**: Ensures searching the table for a vendor name never alters the user's Total Bills or Paid/Upcoming/Due Soon financial summary totals.

### 5. `RecurringBillSort`, URL-Synced Query State, & Responsive Layout
- `RecurringBillSort` (`latest`, `oldest`, `atoz`, `ztoa`, `highest`, `lowest`) maps `latest` to `dueDay` ascending (`1..31`) and `oldest` to `dueDay` descending (`31..1`) per `SPEC.md` Section 3.7, `atoz`/`ztoa` to case-insensitive vendor `name`, and `highest`/`lowest` to `amountCents` descending/ascending (with `dueDay ASC, name ASC, id ASC` tie-breakers).
- `src/app/(dashboard)/recurring-bills/page.tsx` renders static `<PageHeader title="Recurring Bills" />` and wraps `<RecurringBillsContent searchParams={props.searchParams} />` inside `<Suspense>` with a `shadcn/ui` `Skeleton` fallback. `recurringBillsQuerySchema` safely coerces malformed `sort` values back to `"latest"`.
- Presentation components compose `shadcn/ui` `Table`, `Input`, `Select`, `Button`, `Skeleton`, and `TransactionAvatar`, and trigger `useNavigationProgress().start()` on URL-synced search/sort changes whenever the target URL differs from current.
- Search and sort controls match `/transactions` ergonomics: widened search input (`type="text" inputMode="search"`, trailing `Search`/`X` swap, `pr-10`), compact `45px × 45px` mobile Sort icon button (hiding the trailing chevron on `< md`) with an in-button `--green` active dot and `--grey-900` fill when `sort !== "latest"`, and `p-space-200 md:p-space-300 lg:p-space-400` card padding.
- Layout adapts cleanly across viewports using Figma tokens:
  - Desktop (`lg`+): 2-column grid (`337px` summary column + fluid table card). Left column stacks the dark `--grey-900` `Total Bills` card (receipt icon + `R384.98`) above the white `Summary` card (`Paid Bills`, `Total Upcoming`, and `--red` `Due Soon`).
  - Tablet (`md`): Side-by-side summary cards above the full-width table card.
  - Mobile (`< md`): Single-column stacked summary cards and compact bill rows (`TransactionAvatar`, vendor name, `Monthly - <ordinal>` + status icon, and right-aligned formatted amount highlighted in `--red` for `due-soon`).

## Risks / Trade-offs

- **Cross-feature dependency on `transactions-ledger`** → Resolved on this branch via the merge of `feat/transactions-ledger`, making `TransactionRepository`, `container.transactionRepository`, `InMemoryTransactionRepository`, `buildTransaction`, and shared `shadcn/ui` primitives directly available.
- **Same-month day boundary vs cross-month wrap-around** → `SPEC.md` Section 3.7 specifies pure day-of-month comparison (`dueDay <= referenceDay`, `referenceDay < dueDay <= referenceDay + 5`); if future requirements introduce month-boundary wrap-around (e.g., day 29 looking ahead to day 2), it can be isolated inside `RecurringBillStatusPolicy` without changing DTOs or UI.
- **Repeated vendor names differing only by case or whitespace** → Normalizing the deduplication key with `name.trim().toLowerCase()` while preserving the latest occurrence's display `name` avoids duplicate vendor rows from inconsistent casing.
