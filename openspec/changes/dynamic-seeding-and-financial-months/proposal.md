# Proposal

## Why

Sample starter data is currently hardcoded to June–August 2024, which immediately feels stale when new users opt into sample data or explore the demo account. In addition, all monthly views (Overview, Transactions, Budgets, and Recurring Bills) assume a fixed calendar month (`1st` to end of month) and provide no way to see which month is active or browse previous months' income, budgets, and recurring bills — even though many users budget around a custom payday cycle (e.g., the 25th of each month).

## What Changes

- **Dynamic 3-Month Starter Seeding (`database`)**:
  - Replace hardcoded 2024 transaction timestamps in `src/infrastructure/seed/starter-dataset.ts` with a pure builder (`buildStarterTransactions(now: Date)`) that generates 3 months of realistic categorized and recurring transactions ending at `Clock.now()`.
  - Inject `Clock` into `DrizzleUserSeeder` so seeded accounts (opt-in signup and Demo Account) always have up-to-date transactions, including Paid, Due Soon, and Upcoming recurring bills relative to the current date.
- **Configurable Financial Month Start Day (`database`, `identity`, `user-profile-settings`)**:
  - Add `financial_month_start_day` (`integer`, default `1`, `CHECK (financial_month_start_day BETWEEN 1 AND 28)`) to `users` in `src/infrastructure/db/schema/auth.ts` with a Drizzle migration.
  - Extend `User` entity, `UserRepository`, `UserMapper`, and session/profile DTOs with `financialMonthStartDay`.
  - Add `UpdateFinancialMonthStartDayUseCase`, Zod validation, `updateFinancialMonthStartDayAction`, and a **Financial Month** settings card on `/profile` allowing users to pick day `1..28` (default `1`) with a live preview of their current financial month range (e.g., `25 Dec 2026 – 24 Jan 2027`).
- **Financial Month Value Object & Period Policy (`shared`)**:
  - Add an immutable `FinancialMonth` value object in `src/shared/domain/value-objects/financial-month.ts` encapsulating `(year, month, startDay)` boundaries (`startDate`, `endDateExclusive`, `contains(date)`, `previous()`, `next()`, `key`, `label`, `fromDate(date, startDay)`, `fromKey(key, startDay)`).
- **Current & Previous Financial Month Visibility (`overview`, `transactions`, `budgets`, `recurring-bills`)**:
  - Add a reusable URL-synced `MonthSelector` component (`?month=YYYY-MM`) displayed in the header/controls of `/`, `/transactions`, `/budgets`, and `/recurring-bills`, showing the active financial month label and Previous/Next month navigation (clamped so users cannot navigate past the current financial month, plus an `"All time"` toggle on `/transactions` if needed while defaulting to the current financial month).
  - Scope `/transactions` (`ListTransactionsUseCase` + `TransactionRepository.findPaginated`) to the selected financial month date range by default (with option to view all months).
  - Scope `/budgets` (`GetBudgetsSummaryUseCase` + `BudgetSpendingService`) to the selected financial month date range `[startDate, endDateExclusive)` so users can inspect both current and historical monthly budget spend and remaining limits.
  - Scope `/recurring-bills` (`ListRecurringBillsUseCase` + `RecurringBillStatusPolicy`) to the selected financial month so users can view current-month Paid/Due Soon/Upcoming bills as well as previous months' recurring bill expenses.
  - Scope `/` (`GetDashboardOverviewUseCase`) to the selected financial month, displaying the active month badge and computing period income & expenses for historical months while preserving the live Current Balance card.

### Out of Scope

- Custom per-month budget limit history (historical months compare past spending against current configured category budgets).
- User engagement reminders, notifications, onboarding guide (tracked in `user-engagement-and-notifications`).
- Pot transaction recording & statement pot sync (tracked in `pot-transactions-and-sync`).
- Google OAuth authentication (tracked in `google-auth`).

## Capabilities

### New Capabilities
- `shared`: `FinancialMonth` value object for custom start-day (`1..28`) financial period boundaries, formatting, and navigation.
- `database`: `users.financial_month_start_day` column (`1..28`, default `1`) and dynamic 3-month starter dataset seeding relative to `Clock.now()`.
- `user-profile-settings`: Financial month start day configuration on `/profile` with live period range preview.
- `overview`: Current financial month display and historical month switcher for income, expenses, budgets, and recurring bills on `/`.
- `transactions`: Active financial month display and date-range filtering (current month, previous months, or all time) synced via `?month=YYYY-MM`.
- `budgets`: Current and previous financial month spending and remaining allowance evaluation using the user's configured financial month boundaries.
- `recurring-bills`: Current and previous financial month recurring bill evaluation and expense visibility.

### Modified Capabilities
<!-- Main openspec/specs/ has not yet been synced from prior changes; delta specs below capture all behavioral additions/updates for this change. -->

## Impact

- **Database & Migrations**: `src/infrastructure/db/schema/auth.ts`, `drizzle/` (new migration adding `users.financial_month_start_day`).
- **Seeding**: `src/infrastructure/seed/starter-dataset.ts`, `src/infrastructure/seed/user-seeder.ts`, `src/infrastructure/container.ts`.
- **Shared Kernel & UI**: `src/shared/domain/value-objects/financial-month.ts`, `src/shared/presentation/components/layout/month-selector.tsx`.
- **Identity / Profile**: `src/features/identity/{domain,application,infrastructure,presentation,tests}/**`.
- **Feature Modules & Pages**: `src/features/{transactions,budgets,recurring-bills,overview}/**`, `src/app/(dashboard)/{page,transactions/page,budgets/page,recurring-bills/page,profile/page}.tsx`.
