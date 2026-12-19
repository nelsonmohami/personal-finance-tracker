# Proposal

## Why

Authenticated users currently land on a placeholder shell at `/`. With all five underlying bounded contexts (`balance`, `transactions`, `recurring-bills`, `pots`, and `budgets`) now merged into `main`, implementing the `overview` read-model composition gives users a live, parallel-aggregated financial dashboard summarizing balances, savings pots, recent transactions, monthly budgets, and recurring bills in one view.

## What Changes

- Implement the `overview` application layer (`src/features/overview/application/`):
  - `DashboardOverviewDto` (`src/features/overview/application/dtos/dashboard-overview.dto.ts`) covering formatted balance summary, pots summary (total saved + top 4 pots), latest 5 transactions, budgets summary (donut totals + top 4 categories), and recurring bills summary (Paid Bills, Total Upcoming, Due Soon).
  - `GetDashboardOverviewUseCase` composing `GetAccountBalanceUseCase`, `ListPotsUseCase`, `ListTransactionsUseCase`, `GetBudgetsSummaryUseCase`, and `ListRecurringBillsUseCase` in parallel via `Promise.all`, applying top-N slicing (4 pots, 5 transactions, 4 budgets), currency formatting in the user's preferred currency, and graceful zero-value fallbacks for empty accounts.
  - Register `getDashboardOverviewUseCase` in `src/infrastructure/container.ts`.
- Implement `BalanceSummaryCards` (`src/features/balance/presentation/components/balance-summary-cards.tsx`) displaying Current Balance (dark `--grey-900` card), Income, and Expenses.
- Implement the Overview dashboard widgets (`src/features/overview/presentation/`):
  - `PotsWidget`: total saved card with pot icon, up to 4 pot tiles with theme-colored left accent bars, and `"See Details"` link to `/pots`.
  - `TransactionsWidget`: latest 5 transactions with `TransactionAvatar`, signed amount (green for positive credits), formatted date, and `"View All"` link to `/transactions`.
  - `BudgetsWidget`: Recharts donut chart (total spent vs. total limit for the active reference month), up to 4 budget category rows with color accent bars and maximums, and `"See Details"` link to `/budgets`.
  - `BillsWidget`: color-bordered summary rows for **Paid Bills**, **Total Upcoming**, and **Due Soon**, plus `"See Details"` link to `/recurring-bills`.
  - `OverviewView` composing the responsive desktop/tablet/mobile grid.
- Replace the placeholder in `src/app/(dashboard)/page.tsx` with `<Suspense>` + `OverviewSkeleton` wrapping `<OverviewContent />`.
- Add colocated application unit tests under `src/features/overview/tests/application/get-dashboard-overview.use-case.test.ts` verifying parallel aggregation, top-N slicing, currency formatting, `ReferenceDatePolicy` consistency, and empty-account zero-value handling.

### Out of Scope

- Inline mutation modals directly on `/` (mutations remain on `/pots` and `/budgets`, which already call `revalidatePath("/")`).
- Playwright E2E test suite (tracked separately for final polish/QA).

## Capabilities

### New Capabilities
- `overview`: Parallel-aggregated dashboard at `/` displaying Balance Summary Cards, Pots (top 4 + total saved), Transactions (latest 5), Budgets (donut chart + top 4 categories), and Recurring Bills summary (Paid, Total Upcoming, Due Soon) with deep links and graceful empty states.

### Modified Capabilities
<!-- None -->

## Impact

- **New code**: `src/features/overview/{application,presentation,tests}/**`, `src/features/balance/presentation/**`.
- **Modified code**: `src/infrastructure/container.ts` (wires `getDashboardOverviewUseCase`), `src/app/(dashboard)/page.tsx`.
- **Prerequisites**: All prerequisite bounded contexts (`shared-domain-kernel`, `database-infrastructure`, `identity-auth`, `balance`, `transactions`, `recurring-bills`, `pots`, `budgets`) are already merged on `main`.
