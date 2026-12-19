# Proposal

## Why

Authenticated users currently see a placeholder shell at `/recurring-bills`, and the Overview dashboard needs aggregated Paid, Upcoming, and Due Soon bill totals. Implementing the `recurring-bills` bounded context derives a deduplicated monthly bill projection from each user's recurring transactions evaluated deterministically against `ReferenceDatePolicy`, delivering the searchable and sortable `/recurring-bills` experience without introducing a separate database table.

## What Changes

- Implement the `recurring-bills` domain layer (`src/features/recurring-bills/domain/`) in pure TypeScript (omitting `infrastructure/` per `ARCHITECTURE.md`):
  - `BillStatus` value object (`paid`, `due-soon`, `upcoming`) capturing row-level status and Total Upcoming summary membership.
  - `RecurringBillSort` value object supporting `latest` (`dueDay` ascending), `oldest` (`dueDay` descending), `atoz`, `ztoa`, `highest`, and `lowest`.
  - `RecurringBill` read model (`id`, `name`, `avatar`, `category`, `amount` as positive `Money`, `dueDay`, ordinal `dueDateLabel`, `status`, `latestTransactionDate`).
  - `RecurringBillStatusPolicy` (`src/features/recurring-bills/domain/services/recurring-bill-policy.ts`) deduplicating `recurring === true` transactions by vendor `name` using the latest occurrence and classifying `Paid` (`dueDay <= referenceDay`), `Due Soon` (`referenceDay < dueDay <= referenceDay + 5`), and `Upcoming` (`dueDay > referenceDay`) relative to `ReferenceDatePolicy`.
- Implement the `recurring-bills` application layer (`src/features/recurring-bills/application/`):
  - `RecurringBillDto`, `RecurringBillsSummaryDto`, `RecurringBillsListDto`, and `ListRecurringBillsUseCase` orchestrating `TransactionRepository` (`findRecurringByUserId`, `findLatestTransactionDate`) and `Clock` to compute full-ledger summary counts/totals alongside search-filtered, sorted bill rows.
  - Register `listRecurringBillsUseCase` in `src/infrastructure/container.ts`.
- Implement `/recurring-bills` UI and URL query state (`src/features/recurring-bills/presentation/` and `src/app/(dashboard)/recurring-bills/page.tsx`):
  - Zod query schema (`recurring-bills-query.schema.ts`), `BillsSummary` (`Total Bills` dark `--grey-900` card and `Summary` breakdown card for Paid Bills, Total Upcoming, and `--red` Due Soon), `BillsTable` (built with `shadcn/ui` `Table`, `Input`, `Select`, `Button`, and `TransactionAvatar`, URL-synced search & sort controls hooked into `useNavigationProgress()`, mobile in-button active sort indicator, status indicator icons, `Monthly - <ordinal>` labels, red Due Soon amounts, empty state, and responsive desktop/tablet/mobile layouts), and `<Suspense>`-wrapped Server Component integration with `Skeleton` fallback compatible with `cacheComponents: true`.
- Add colocated Vitest suites under `src/features/recurring-bills/tests/` (`domain/` for deduplication and 5-day Due Soon boundaries; `application/` for summary aggregation, search, sort orders, and user isolation via `InMemoryTransactionRepository` and `FixedClock`).

### Out of Scope

- Dedicated PostgreSQL tables or `infrastructure/` repositories (per `ARCHITECTURE.md`, `recurring-bills` reads via `TransactionRepository` from `transactions`).
- Overview dashboard `BillsWidget` UI composition (`overview`).

## Capabilities

### New Capabilities
- `recurring-bills`: Deduplicated monthly recurring bill projection, deterministic Paid / Due Soon (5-day window) / Upcoming classification relative to `ReferenceDatePolicy`, summary aggregation, and URL-synced search/sort ledger UI.

### Modified Capabilities
<!-- None -->

## Impact

- **New code**: `src/features/recurring-bills/{domain,application,presentation,tests}/**` (intentionally no `infrastructure/` directory).
- **Modified code**: `src/infrastructure/container.ts` and `src/app/(dashboard)/recurring-bills/page.tsx`.
- **Prerequisites**: Depends on `shared-domain-kernel` (`Money`, `Currency`, `ReferenceDatePolicy`, `TransactionCategory`, `ValidationError`), `database-infrastructure` (`Clock`, `container.ts`), `identity-auth` (`SessionServicePort.requireSession()`), and `transactions-ledger` (merged into this branch: `Transaction`, `TransactionRepository.findRecurringByUserId`, `TransactionRepository.findLatestTransactionDate`, `DrizzleTransactionRepository` wired as `container.transactionRepository`, `InMemoryTransactionRepository`, `buildTransaction`, shared `shadcn/ui` primitives `Table`/`Input`/`Select`/`Button`/`Skeleton`/`TransactionAvatar`, and `useNavigationProgress()`).
- **Downstream consumers**: `overview` calls `ListRecurringBillsUseCase` to compose the Recurring Bills dashboard summary widget.
