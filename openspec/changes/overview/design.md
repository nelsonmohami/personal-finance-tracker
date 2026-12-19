# Design

## Context

See `proposal.md` for motivation and scope. All five underlying domains are already implemented and wired in `src/infrastructure/container.ts`:
- `balance`: `GetAccountBalanceUseCase` (`currentCents`, `incomeCents`, `expensesCents`)
- `pots`: `ListPotsUseCase` (`pots`, `totalSavedCents`, `formattedTotalSaved`)
- `transactions`: `ListTransactionsUseCase` (paginated, supports `sort: "latest"`, `page: 1`)
- `budgets`: `GetBudgetsSummaryUseCase` (`budgets`, `totalSpentCents`, `formattedTotalSpent`, `totalLimitCents`, `formattedTotalLimit`)
- `recurring-bills`: `ListRecurringBillsUseCase` (`summary.paid`, `summary.upcoming`, `summary.dueSoon`)

Repository constraints shaping this design:
- `eslint.config.mjs` explicitly permits `src/features/overview/application` to import peer `feature-domain` and `feature-application` modules, while `src/features/overview/presentation` may import only `shared-domain`, `shared-presentation`, `container`, and own `overview/*`.
- `src/app/(dashboard)/page.tsx` is allowed to import any `feature-presentation` module, so it can compose `BalanceSummaryCards` (`src/features/balance/presentation`) alongside `OverviewView` (`src/features/overview/presentation`).
- `next.config.ts` sets `cacheComponents: true`: `src/app/(dashboard)/page.tsx` renders `<Suspense fallback={<OverviewSkeleton />}>` around an async `<OverviewContent />` Server Component that reads the session and calls `container.getDashboardOverviewUseCase.execute(...)`.

## Goals / Non-Goals

**Goals:**
- Execute all five domain reads in parallel via `Promise.all` inside `GetDashboardOverviewUseCase` (zero waterfalls).
- Slice read models deterministically in the application layer (top 4 pots, latest 5 transactions, top 4 budget category rows while preserving full totals and full donut slices).
- Keep all UI widgets strictly aligned with Figma design tokens (`src/app/globals.css`), Recharts fixed-dimension donut rendering (`width={240} height={240}`), and full keyboard/landmark accessibility.

**Non-Goals:**
- Adding inline create/edit/delete modals on `/` (deep links route users to `/pots`, `/budgets`, `/transactions`, and `/recurring-bills`).
- Caching across users (each request is scoped to `session.userId`).

## Decisions

### 1. Module Layout Matching `ARCHITECTURE.md` & `eslint-plugin-boundaries`
```text
src/features/balance/presentation/
├── components/balance-summary-cards.tsx
└── index.ts

src/features/overview/
├── application/
│   ├── dtos/dashboard-overview.dto.ts
│   ├── use-cases/get-dashboard-overview.use-case.ts
│   └── index.ts
├── presentation/
│   ├── components/
│   │   ├── pots-widget.tsx
│   │   ├── transactions-widget.tsx
│   │   ├── budgets-widget.tsx
│   │   ├── bills-widget.tsx
│   │   └── overview-view.tsx
│   └── index.ts
└── tests/
    └── application/
        └── get-dashboard-overview.use-case.test.ts
```

### 2. Parallel Composition & Graceful Missing-Balance Handling
- `GetDashboardOverviewUseCase` accepts the five existing use cases in its constructor:
  - `getAccountBalanceUseCase.execute(userId).catch(() => null)` — if a brand-new user has no `account_balances` row yet, falls back to `Money.zero()` for `current`, `income`, and `expenses` rather than throwing `NotFoundError`.
  - `listPotsUseCase.execute({ userId, currencyCode })` — preserves `totalSavedCents` / `formattedTotalSaved` across *all* pots and slices `topPots = pots.slice(0, 4)`.
  - `listTransactionsUseCase.execute({ userId, sort: "latest", page: 1, currencyCode })` — slices `latestTransactions = items.slice(0, 5)`.
  - `getBudgetsSummaryUseCase.execute({ userId, currencyCode })` — preserves full `budgets` array for accurate donut chart ring proportions (`totalSpent` / `totalLimit`), and slices `topCategories = budgets.slice(0, 4)` for the 4-row legend beside the chart.
  - `listRecurringBillsUseCase.execute({ userId, currencyCode })` — maps `summary.paid`, `summary.upcoming`, and `summary.dueSoon` into the 3 bills summary rows.

### 3. Self-Contained `BudgetsWidget` Donut Chart
- Because `overview/presentation` cannot import `budgets/presentation` under `eslint-plugin-boundaries`, `BudgetsWidget` renders the same Recharts dual-ring donut (`PieChart width={240} height={240}`, outer ring `80..120`, inner translucent ring `64..80` at `fillOpacity={0.75}`, empty ring `#F2F2F2` when no budgets exist) directly from `DashboardOverviewDto["budgets"]`.

### 4. Responsive Grid Structure
- Top row: `BalanceSummaryCards` (`grid-cols-1 md:grid-cols-3 gap-space-150 md:gap-space-300`), with Current Balance in `bg-grey-900 text-white` and Income / Expenses in `bg-white text-grey-900`.
- Main widgets grid: `grid-cols-1 xl:grid-cols-[minmax(0,608fr)_minmax(0,428fr)] gap-space-300`:
  - Left column (`flex flex-col gap-space-300`): `PotsWidget`, `TransactionsWidget`.
  - Right column (`flex flex-col gap-space-300`): `BudgetsWidget`, `BillsWidget`.

## Risks / Trade-offs

- **Donut chart proportions vs. 4-item legend** → If a user has >4 budgets, rendering all budgets in the donut ring while showing the top 4 in the legend ensures the ring matches `formattedTotalSpent` / `formattedTotalLimit` cleanly.
- **Recharts SSR width warnings** → Fixed `width={240} height={240}` avoids `ResponsiveContainer` zero-width hydration warnings.
