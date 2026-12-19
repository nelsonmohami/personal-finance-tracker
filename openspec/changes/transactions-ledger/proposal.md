# Proposal

## Why

Authenticated users currently see a placeholder shell at `/transactions` even though their starter ledger is persisted in PostgreSQL on registration. Implementing the `transactions` bounded context delivers a searchable, category-filterable, sortable, and paginated transaction history synced with URL query parameters while establishing the shared `Transaction` entity and `TransactionRepository` read port required by `recurring-bills`, `budgets`, and `overview`.

## What Changes

- Add the `Pagination` value object in `src/shared/domain/value-objects/pagination.ts` (deferred from `shared-domain-kernel` per `ARCHITECTURE.md`) with 1-based page clamping, offset calculation, and navigation flags, plus unit tests in `src/shared/tests/domain/pagination.test.ts`.
- Implement the `transactions` domain layer (`src/features/transactions/domain/`) in pure TypeScript:
  - `Transaction` entity (`id`, `userId`, `avatar`, `name`, `category` as `TransactionCategory`, `date`, `amount` as signed `Money`, `recurring`, `createdAt`).
  - `TransactionSort` value object supporting `latest`, `oldest`, `atoz`, `ztoa`, `highest`, and `lowest`.
  - `TransactionRepository` port (`findPaginated`, `findRecurringByUserId`, `findLatestTransactionDate`) scoped strictly by `userId`.
- Implement the `transactions` application layer (`src/features/transactions/application/`):
  - `TransactionDto`, `TransactionListDto`, and `ListTransactionsUseCase` enforcing fixed `PAGE_SIZE = 10`, normalizing query inputs, and returning serializable paginated DTOs with currency-aware formatting metadata.
- Implement the `transactions` infrastructure layer (`src/features/transactions/infrastructure/`):
  - `TransactionMapper` and `DrizzleTransactionRepository` executing case-insensitive search (matching vendor `name` and formatted amount), category filtering, deterministic sorting with tie-breakers, and PostgreSQL `LIMIT`/`OFFSET` pagination, plus wiring `transactionRepository` and `listTransactionsUseCase` in `src/infrastructure/container.ts`.
- Implement `/transactions` UI and URL query state (`src/features/transactions/presentation/` and `src/app/(dashboard)/transactions/page.tsx`):
  - Zod query schema (`transaction-query.schema.ts`), URL-synced `TransactionsFilterBar` (search, sort, and category filter resetting `page` to `1` on update, tighter tablet/mobile spacing, and in-button active indicators on mobile when non-default sort or category filters are applied), responsive `TransactionsTable` (desktop table + mobile card rows using Figma tokens, signed `+`/`-` currency formatting, and initials fallback avatars), `TransactionsPagination` controls with smooth scroll-to-top on page navigation, informative empty state, and `<Suspense>`-wrapped Server Component rendering compatible with `cacheComponents: true`.
- Add a GitHub-style top navigation/action progress bar (`NavigationProgressBar` + `NavigationProgressProvider` under `src/shared/presentation/components/layout/`) mounted inside the dashboard `<main>` content area (never overlapping the desktop `Sidebar`) that displays on dynamic navigations and actions while skipping instant cached reads.
- Add colocated tests and test doubles under `src/features/transactions/tests/` (`fakes/in-memory-transaction.repository.ts`, `domain/`, `application/`, and `infrastructure/`).

### Out of Scope

- Manual transaction creation, editing, or deletion flows (`SPEC.md` Section 1.3).
- Recurring bill deduplication and status tracking (`recurring-bills`), monthly category spending math (`budgets`), and Overview Transactions widget composition (`overview`).

## Capabilities

### New Capabilities
- `transactions`: Paginated (`PAGE_SIZE = 10`), searchable, category-filterable, and sortable per-user transactions ledger with URL-synced query state, `Pagination` / `TransactionSort` invariants, and shared `TransactionRepository` read contracts.

### Modified Capabilities
<!-- None -->

## Impact

- **New code**: `src/shared/domain/value-objects/pagination.ts`, `src/shared/tests/domain/pagination.test.ts`, shared UI primitives under `src/shared/presentation/components/` (select, input, avatar fallback, and `layout/navigation-progress-bar.tsx` + provider), and `src/features/transactions/{domain,application,infrastructure,presentation,tests}/**`.
- **Modified code**: `src/shared/domain/value-objects/index.ts`, `src/infrastructure/container.ts`, `src/app/(dashboard)/layout.tsx`, and `src/app/(dashboard)/transactions/page.tsx`.
- **Prerequisites**: Depends on `shared-domain-kernel` (`Money`, `Currency`, `TransactionCategory`, `ValidationError`), `database-infrastructure` (`transactions` schema and composite indexes, `resolveDbClient`, `container.ts`), and `identity-auth` (`SessionServicePort.requireSession()` providing `userId` and `currency`).
- **Downstream consumers**: `recurring-bills` and `budgets` application use cases import `Transaction` and `TransactionRepository` from `@/features/transactions/domain`; `overview` consumes `TransactionRepository` / `ListTransactionsUseCase`; peer tests reuse `InMemoryTransactionRepository`.
