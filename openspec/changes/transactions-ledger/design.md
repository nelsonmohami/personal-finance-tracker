# Design

## Context

See `proposal.md` for motivation and scope. `transactions` builds on:
- `shared-domain-kernel` (`Money`, `Currency`, `TransactionCategory`, `ValidationError`)
- `database-infrastructure` (`transactions` table in `src/infrastructure/db/schema/finance.ts` with indexes `(user_id, date DESC)`, `(user_id, category, date DESC)`, `(user_id, recurring)`, `resolveDbClient`, and `src/infrastructure/container.ts`)
- `identity-auth` (`SessionServicePort.requireSession()` returning `{ userId, name, email, currency }`)

Repository constraints shaping this design:
- `eslint.config.mjs` enforces `eslint-plugin-boundaries`:
  - `src/features/transactions/domain` may only import `shared-domain` and own `feature-domain`.
  - `src/features/transactions/application` may only import `shared-domain`, `shared-application`, and own `feature-domain`/`feature-application`.
  - `src/features/transactions/presentation` may only import `shared-domain`, `shared-presentation`, `container`, and own `feature-domain`/`feature-application`/`feature-presentation`.
  - `src/app/(dashboard)/transactions/page.tsx` (`app`) may import `container`, `shared-domain`, `shared-presentation`, `feature-application`, and `feature-presentation`, never `feature-infrastructure`.
- `next.config.ts` enables `cacheComponents: true`, so reading `searchParams` and `sessionService.requireSession()` must occur inside a `<Suspense>` boundary rather than blocking the page's static shell (`PageHeader`).
- `public/assets/images/` currently contains brand logos only (no `/assets/images/avatars/*.jpg` files yet), so transaction row avatars must fall back cleanly to styled vendor initials when an image asset is unavailable.

## Goals / Non-Goals

**Goals:**
- Deliver `Pagination` in `shared/domain` and `Transaction` / `TransactionSort` / `TransactionRepository` in `transactions/domain` in pure TypeScript.
- Enforce `PAGE_SIZE = 10` and automatic out-of-range page clamping inside `ListTransactionsUseCase` with plain serializable DTOs for Server → Client handoff.
- Push search (vendor `name` and formatted monetary amount), category filtering, deterministic sorting, and `LIMIT`/`OFFSET` pagination down to PostgreSQL in `DrizzleTransactionRepository`, mirrored identically by `InMemoryTransactionRepository`.
- Expose `findRecurringByUserId` and `findLatestTransactionDate` on `TransactionRepository` so `recurring-bills` and `budgets` can reuse the port without new DB dependencies.
- Build a keyboard-accessible, responsive `/transactions` view styled with Figma tokens (`src/app/globals.css`) and URL-synced query parameters.

**Non-Goals:**
- Creating, editing, or deleting transactions from the UI.
- Implementing recurring bill deduplication (`recurring-bills`), budget spending math (`budgets`), or the Overview Transactions widget (`overview`).

## Decisions

### 1. Module Layout Matching `ARCHITECTURE.md` & `eslint.config.mjs`
```text
src/shared/domain/value-objects/pagination.ts
src/shared/tests/domain/pagination.test.ts
src/shared/presentation/components/layout/
└── navigation-progress-bar.tsx
src/shared/presentation/components/ui/
├── input.tsx
├── select.tsx
└── transaction-avatar.tsx

src/features/transactions/
├── domain/
│   ├── entities/transaction.ts
│   ├── value-objects/transaction-sort.ts
│   ├── repositories/transaction.repository.ts
│   └── index.ts
├── application/
│   ├── dtos/transaction-list.dto.ts
│   ├── use-cases/list-transactions.use-case.ts
│   └── index.ts
├── infrastructure/
│   ├── mappers/transaction.mapper.ts
│   ├── drizzle-transaction.repository.ts
│   └── index.ts
├── presentation/
│   ├── schemas/transaction-query.schema.ts
│   └── components/
│       ├── transactions-filter-bar.tsx
│       ├── transactions-table.tsx
│       ├── transactions-pagination.tsx
│       └── transactions-ledger-view.tsx
└── tests/
    ├── fakes/
    │   ├── transaction.builder.ts
    │   ├── in-memory-transaction.repository.ts
    │   └── index.ts
    ├── domain/{transaction,transaction-sort}.test.ts
    ├── application/list-transactions.use-case.test.ts
    └── infrastructure/drizzle-transaction.repository.test.ts
```
- **Rationale**: Matches `ARCHITECTURE.md` Section 5 and places shared UI primitives (`Input`, Radix-backed `Select`, `TransactionAvatar`) in `shared/presentation/components/ui/` so `recurring-bills`, `budgets`, `pots`, and `overview` reuse them cleanly within `eslint-plugin-boundaries`.

### 2. `Pagination` & `TransactionSort` Domain Semantics
- `Pagination` (`src/shared/domain/value-objects/pagination.ts`) validates `pageSize >= 1` and `totalItems >= 0` as safe integers (throwing `ValidationError` otherwise), computes `totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize)`, clamps `currentPage` into `[1, Math.max(1, totalPages)]`, exposes `offset = (currentPage - 1) * pageSize`, `hasPrevious`, `hasNext`, and computes visible page button descriptors (including ellipsis truncation when total pages exceed compact mobile/desktop thresholds).
- `TransactionSort` (`src/features/transactions/domain/value-objects/transaction-sort.ts`) defines the 6 canonical values (`latest`, `oldest`, `atoz`, `ztoa`, `highest`, `lowest`) with UI labels and strict `TransactionSort.from(value)` validation.
  - `highest` and `lowest` order by signed `amountCents` (`DESC` and `ASC`), matching `SPEC.md` Section 3.4 ("Monetary amount descending/ascending").
  - Both Drizzle and InMemory queries append deterministic tie-breakers (`date DESC, id ASC`) after the primary sort key so rows with equal timestamps, names, or amounts never shift unpredictably across pages.

### 3. `TransactionRepository` Port & Clamped Query Execution
`TransactionRepository` exposes:
- `findPaginated(query: TransactionListQuery, tx?: TransactionContext): Promise<TransactionPageResult>`
- `findRecurringByUserId(userId: string, tx?: TransactionContext): Promise<readonly Transaction[]>`
- `findLatestTransactionDate(userId: string, tx?: TransactionContext): Promise<Date | null>`

Inside `DrizzleTransactionRepository.findPaginated(...)`:
1. Build shared `WHERE` predicates scoped to `eq(transactions.userId, query.userId)`, optional `eq(transactions.category, query.category.value)`, and optional `search`.
2. Execute a `COUNT(*)` query first to get `totalItems`, instantiate `Pagination.create({ page: query.page, pageSize: query.pageSize, totalItems })`, and if `totalItems === 0` return `{ items: [], totalItems: 0, pagination }` immediately without a second query.
3. Otherwise fetch the clamped page slice with `ORDER BY ...`, `LIMIT pagination.pageSize`, and `OFFSET pagination.offset`.
- **Rationale**: Clamping after `COUNT(*)` guarantees `?page=99` resolves cleanly to the final page in one round-trip/use-case call rather than returning an empty overflow page.
- **Alternative considered**: Fetching `LIMIT/OFFSET` first and re-querying only if empty — rejected because total page count is always needed to render numbered pagination buttons.

### 4. Search Across Vendor Name & Currency-Formatted Amounts
When `search` is non-empty (trimmed), SQL wildcards (`\`, `%`, `_`) are escaped and matched case-insensitively (`ILIKE`) against:
- `transactions.name`
- Currency-formatted signed amount (e.g., `+R75.50`, `-R55.50`, `+R3,814.25`) and ungrouped decimal amount (`75.50`, `-55.50`, `3814.25`) computed in PostgreSQL using integer `amount_cents / 100` and `abs(amount_cents) % 100` (zero floating-point arithmetic) with the user's active `Currency.symbol`.
- **Rationale**: Satisfies `SPEC.md` Section 3.4 ("Case-insensitive substring match against transaction vendor `name` (and formatted amount)") accurately across `ZAR`, `USD`, `EUR`, and `GBP` without leaking floating-point rounding differences.
- **Alternative considered**: Client-side or full-table-in-memory filtering — rejected because it breaks database-level pagination and ignores `transactions` composite indexes.

### 5. URL-Synced State, `cacheComponents: true`, & Responsive UI
- `src/app/(dashboard)/transactions/page.tsx` renders `<PageHeader title="Transactions" />` immediately and wraps `<TransactionsContent searchParams={props.searchParams} />` in `<Suspense>` with a card skeleton fallback so Next.js 16 `cacheComponents: true` keeps the page header in the static shell.
- `TransactionsContent` reads `sessionService.requireSession()` for `userId` and `currency`, safely parses URL params with `transactionQuerySchema` (invalid `sort`, unknown `category`, or non-numeric `page` coerce to safe defaults `"latest"`, `"All Transactions"`, `1` instead of throwing an error boundary), and calls `ListTransactionsUseCase.execute(...)`.
- `TransactionsFilterBar` (search input with leading search icon and clear affordance, sort `Select`, category `Select`) and `TransactionsPagination` synchronize state to URL query parameters via `useRouter().replace` / `Link`:
  - Updating `search`, `category`, or `sort` deletes `page` (resetting to `1`).
  - Default values (`sort=latest`, `category=All Transactions`, `page=1`, empty `search`) are omitted from the query string for clean deep links (e.g., `/transactions?category=Dining%20Out`).
  - `TransactionsPagination` passes `scroll={false}` to `<Link>` controls and triggers `window.scrollTo({ top: 0, behavior: "smooth" })` on click so pagination transitions smoothly return to the top of the ledger without abrupt scroll jumps.
- Responsive spacing and mobile in-button active indicators:
  - Tighten outer and card padding on tablet (`md:px-space-300 lg:px-space-500` on dashboard `<main>`, `p-space-200 md:p-space-300 lg:p-space-400` on `TransactionsLedgerView`, and compact `md` gaps/widths in `TransactionsFilterBar`) so search, Sort, and Category controls fit comfortably without squeezing on `768px` tablet viewports.
  - On mobile (`< md`), when `sort !== "latest"` or `category !== "All Transactions"`, display an active visual indicator (a `--green` indicator dot and active border/emphasis) **inside** the Sort or Category trigger button alongside an updated `aria-label` naming the active value.
- Responsive rows use Figma design tokens (`--white` card, `--grey-900` primary text, `--grey-500` muted text, `--grey-100` row dividers, `--green` for positive `+` amounts, `--beige-500` input borders, `focus-visible:ring-2`):
  - Desktop/tablet (`md`+): 4-column table (`Recipient / Sender`, `Category`, `Transaction Date`, `Amount`).
  - Mobile (`< md`): Stacked compact row cards (`TransactionAvatar` + name + category left, signed amount + date right).
  - `TransactionAvatar` attempts to render `avatar` and falls back cleanly on `onError` (or empty src) to a tinted initials badge so missing image files never render broken image icons.

### 6. Content-Scoped Top Progress Bar (GitHub-Style)
- Implement `NavigationProgressProvider`, `useNavigationProgress()`, and `NavigationProgressBar` in `src/shared/presentation/components/layout/navigation-progress-bar.tsx`, mounted inside the `<main>` content column in `src/app/(dashboard)/layout.tsx` (sticky/top-0 inside the flex-1 content area rather than `fixed inset-x-0` at the viewport root) so on desktop (`lg`+) it aligns flush to the right of `Sidebar` and never overlaps it.
- Trigger `startProgress()` on internal `<Link>` clicks, URL-driven filter/sort/pagination updates, and action transitions, settling automatically when `usePathname()` / `useSearchParams()` updates or when an action finishes.
- **Cache-hit suppression**: Delay visual reveal by ~100ms (`setTimeout`); if navigation or data settles before the delay (instant cached/prefetched reads), cancel the timer so the bar never flashes.
- **Rationale**: Provides clear GitHub-style loading feedback for real network/DB transitions without visually covering the dark sidebar or flickering on cached navigations.
- **Alternative considered**: Viewport-wide `fixed top-0 inset-x-0` bar (like default `nprogress`) — rejected because it overlaps the desktop `Sidebar`.

## Risks / Trade-offs

- **Two queries (`COUNT` + `SELECT`) per page load** → Indexed by `transactions(user_id, date DESC)` and `transactions(user_id, category, date DESC)`; simple, accurate, and fast for personal ledger cardinalities.
- **Debounced search input vs URL back/forward navigation** → Syncing controlled input state with `searchParams` props via explicit user-change handlers and resetting `page` only on user edits prevents URL feedback loops when navigating browser history.
- **Client/Server boundary serialization** → `ListTransactionsUseCase` returns plain primitive DTO fields (`id`, `name`, `avatar`, `category`, `dateIso`, `amountCents`, `formattedAmount`, `isPositive`, `recurring`, `pagination` fields, `currencyCode`) rather than `Money` or `Date` class instances so RSC → Client props serialize cleanly.
