# Tasks

## 1. Shared Domain `FinancialMonth` Value Object

- [x] 1.1 Implement immutable `FinancialMonth` value object in `src/shared/domain/value-objects/financial-month.ts` (`startDay` `1..28`, `fromDate`, `fromKey`, `previous`, `next`, `contains`, `isCurrent`, `key`, `label`, `startDate`, `endDateExclusive`) and export from `src/shared/domain/index.ts`; verify with colocated unit tests in `src/shared/tests/domain/financial-month.test.ts` covering `startDay = 1`, `startDay = 25`, leap-year/February boundaries, year rollovers, and validation errors.

## 2. Database Schema, Migration & Dynamic 3-Month Seeding

- [x] 2.1 Add `financial_month_start_day` (`integer`, default `1`, `CHECK (financial_month_start_day BETWEEN 1 AND 28)`) to `users` in `src/infrastructure/db/schema/auth.ts`, generate the Drizzle migration under `drizzle/`, apply via `npm run db:migrate`, and verify constraint enforcement in `src/infrastructure/db/tests/database-infrastructure.integration.test.ts`.
- [x] 2.2 Refactor `src/infrastructure/seed/starter-dataset.ts` to expose `buildStarterTransactions(now: Date)` generating 3 months of categorized and recurring transactions ending at `now` (with zero future-dated transactions and Paid/Due Soon/Upcoming recurring bills relative to `now`), inject `Clock` into `DrizzleUserSeeder` (`src/infrastructure/seed/user-seeder.ts` and `src/infrastructure/container.ts`), and update `src/infrastructure/seed/starter-dataset.test.ts` to verify dynamic 3-month dates across multiple reference dates.

## 3. User Profile Financial Month Setting (`identity`)

- [x] 3.1 Extend `User` entity (`financialMonthStartDay`, `changeFinancialMonthStartDay`), `UserRepository` (`updateFinancialMonthStartDay`), `UserMapper`, `DrizzleUserRepository`, `InMemoryUserRepository`, `SessionUser` / `BetterAuthAdapter`, and `GetUserProfileUseCase` to round-trip `financialMonthStartDay`; add `UpdateFinancialMonthStartDayUseCase` and verify with colocated domain, application, and repository tests under `src/features/identity/tests/`.
- [x] 3.2 Add Zod validation schema (`profile.schema.ts`), `updateFinancialMonthStartDayAction` (`profile.actions.ts`, revalidating `/`, `/transactions`, `/budgets`, `/recurring-bills`, `/profile`), and a `FinancialMonthCard` on `/profile` with day `1..28` selector and live active financial month range preview; verify keyboard accessibility and inline validation via `npm run lint` and `npm run build`.

## 4. Shared `MonthSelector` & Feature Financial Month Scoping

- [x] 4.1 Create reusable URL-synced `MonthSelector` client component in `src/shared/presentation/components/layout/month-selector.tsx` displaying the active financial month label, Previous/Next buttons (disabling Next on current month), and optional `"All time"` toggle, styled with Figma tokens across desktop, tablet, and mobile viewports.
- [x] 4.2 Update `TransactionRepository.findPaginated` (`DrizzleTransactionRepository` & `InMemoryTransactionRepository`), `ListTransactionsUseCase`, `transaction-query.schema.ts`, and `/transactions` (`TransactionsLedgerView` + `page.tsx`) to default to the current financial month, filter by `[startDate, endDateExclusive)` for `?month=YYYY-MM`, support `?month=all`, reset pagination on month change, and verify with unit & repository tests in `src/features/transactions/tests/`.
- [x] 4.3 Update `BudgetSpendingService.summarize()`, `GetBudgetsSummaryUseCase`, and `/budgets` (`BudgetsView` + `page.tsx`) to accept `FinancialMonth` boundaries (`?month=YYYY-MM`), display the active financial month, and recalculate donut chart and budget card spent/remaining totals for current and previous financial months; verify with unit tests in `src/features/budgets/tests/`.
- [x] 4.4 Update `RecurringBillStatusPolicy`, `ListRecurringBillsUseCase`, and `/recurring-bills` (`RecurringBillsView` + `page.tsx`) to support custom `startDay` relative-day status classification for the current financial month and historical recurring bill expense views for previous financial months (`?month=YYYY-MM`); verify with unit tests in `src/features/recurring-bills/tests/`.
- [x] 4.5 Update `GetDashboardOverviewUseCase` and `/` (`page.tsx` + `BalanceSummaryCards`) to accept `?month=YYYY-MM`, display the `MonthSelector` in the Overview header, compute period Income & Expenses from historical transactions when viewing a previous financial month while keeping Current Balance live, and scope Budgets, Recurring Bills, and Transactions widgets to the selected month; verify with unit tests in `src/features/overview/tests/`.

## 5. End-to-End Verification

- [x] 5.1 Run full `npm run lint`, `npm run test`, and `npm run build` and verify zero ESLint boundary violations, all unit/integration tests passing, and a clean production build.
