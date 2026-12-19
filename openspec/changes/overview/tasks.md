# Tasks

## 1. Overview Application Layer & DI Wiring

- [x] 1.1 Implement `DashboardOverviewDto` (`src/features/overview/application/dtos/dashboard-overview.dto.ts`), `GetDashboardOverviewUseCase` (`src/features/overview/application/use-cases/get-dashboard-overview.use-case.ts` composing all 5 domain use cases in parallel via `Promise.all` with top-4 pots, latest-5 transactions, top-4 budget legend rows, full donut totals, recurring bills summary, and zero-value fallback when balance is absent), and barrel `src/features/overview/application/index.ts`; register `getDashboardOverviewUseCase` in `src/infrastructure/container.ts` and verify `npx tsc --noEmit` and `npm run lint` pass.
- [x] 1.2 Add colocated application unit tests in `src/features/overview/tests/application/get-dashboard-overview.use-case.test.ts` using in-memory fakes to verify parallel aggregation, top-N slicing (4 pots, 5 transactions, 4 budget legend rows while keeping total saved and full donut totals), preferred currency formatting, `ReferenceDatePolicy` consistency, and empty-account zero-value handling; verify `npx vitest run src/features/overview/tests/application` passes.

## 2. Balance Summary Cards & Overview Dashboard Widgets

- [x] 2.1 Implement `BalanceSummaryCards` (`src/features/balance/presentation/components/balance-summary-cards.tsx` and barrel `src/features/balance/presentation/index.ts`) displaying Current Balance (dark `--grey-900` card), Income, and Expenses across desktop, tablet, and mobile viewports; verify `npx tsc --noEmit` and `npm run lint` pass.
- [x] 2.2 Implement `PotsWidget`, `TransactionsWidget`, `BudgetsWidget` (Recharts dual-ring donut chart with empty-ring fallback and top-4 category legend), `BillsWidget`, `OverviewView`, and barrel `src/features/overview/presentation/index.ts`, with deep links (`"See Details"` / `"View All"`), empty states, and keyboard accessibility; verify `npx tsc --noEmit` and `npm run lint` pass.
- [x] 2.3 Replace the placeholder in `src/app/(dashboard)/page.tsx` with `<Suspense fallback={<OverviewSkeleton />}>` wrapping `<OverviewContent />` (composing `PageHeader`, `BalanceSummaryCards`, and `OverviewView`); verify `npm test`, `npx tsc --noEmit`, `npm run lint`, and `npm run build` all pass.
