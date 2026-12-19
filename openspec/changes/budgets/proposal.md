# Proposal

## Why

Authenticated users currently see a placeholder shell at `/budgets`, and the Overview dashboard needs monthly category spending summaries and donut-chart data. Implementing the `budgets` bounded context enables users to create, edit, and delete monthly spending caps per canonical category, visualize real-time spending vs. limits relative to `ReferenceDatePolicy`, and drill into each category's latest transactions.

## What Changes

- Implement the `budgets` domain layer (`src/features/budgets/domain/`) in pure TypeScript:
  - `DuplicateBudgetCategoryError` extending `DomainError` (`code = "DUPLICATE_BUDGET_CATEGORY"`).
  - `Budget` aggregate enforcing canonical `TransactionCategory`, strictly positive `maximum` (`Money` > 0), valid canonical `ThemeColor`, and update transitions.
  - `BudgetSpendingService` computing monthly category `spent` (sum of `abs(amountCents)` for negative transactions in `budget.category` within `referenceDate`'s UTC `(year, month)`), `remaining = max(0, maximum - spent)`, `fillPercentage = min(100, (spent / maximum) * 100)`, and selecting the latest 3 category transactions across all months.
  - `BudgetRepository` port scoped strictly by `userId`.
- Extend `TransactionRepository` (`transactions-ledger`) with `findByUserIdAndCategories` so `GetBudgetsSummaryUseCase` reads transactions for budgeted categories via the existing composite index without coupling `budgets` to Drizzle.
- Implement the `budgets` application layer (`src/features/budgets/application/`):
  - `BudgetSummaryDto`, `BudgetsOverviewDto`, `CreateBudgetUseCase`, `UpdateBudgetUseCase`, `DeleteBudgetUseCase`, and `GetBudgetsSummaryUseCase`.
- Implement the `budgets` infrastructure layer (`src/features/budgets/infrastructure/`):
  - `BudgetMapper`, `DrizzleBudgetRepository` (translating PostgreSQL unique constraint violations on `(user_id, category)` into `DuplicateBudgetCategoryError`), and container wiring in `src/infrastructure/container.ts`.
- Implement `/budgets` UI, Server Actions, and shared dialog/dropdown/chart primitives (`src/features/budgets/presentation/`, `src/app/(dashboard)/budgets/page.tsx`):
  - Install `recharts` and add `shadcn/ui` `Dialog` and `DropdownMenu` primitives under `src/shared/presentation/components/ui/`.
  - Zod schemas (`budget.schema.ts`), thin Server Actions (`budget.actions.ts` revalidating `/budgets` and `/`), `BudgetsDonutChart` (Recharts donut with translucent inner ring and total spent/limit center readout), `SpendingSummaryCard`, `BudgetCard` (progress bar, spent/remaining, latest 3 transactions with `"See All"` link to `/transactions?category=<encoded>`), `BudgetFormDialog` (marking taken categories and theme colors as `"Already used"`), and `DeleteBudgetDialog`.
- Add colocated tests and test doubles under `src/features/budgets/tests/` (`fakes/in-memory-budget.repository.ts`, `domain/`, `application/`, `infrastructure/`).

### Out of Scope

- Overview `BudgetsWidget` composition (`overview`, Phase 5).
- Editing or creating individual transactions from budget cards.

## Capabilities

### New Capabilities
- `budgets`: Per-user monthly category budget CRUD with unique-category invariants, `BudgetSpendingService` monthly spending and latest-3 calculation relative to `ReferenceDatePolicy`, Recharts donut breakdown, `"Already used"` category/theme selection UX, and deep links to `/transactions`.

### Modified Capabilities
<!-- None -->

## Impact

- **New code**: `src/features/budgets/{domain,application,infrastructure,presentation,tests}/**`, plus `shadcn/ui` `dialog.tsx` and `dropdown-menu.tsx` under `src/shared/presentation/components/ui/`.
- **Modified code**: `package.json` (adds `recharts`), `src/features/transactions/{domain,infrastructure,tests}/**` (adds `findByUserIdAndCategories`), `src/infrastructure/container.ts`, and `src/app/(dashboard)/budgets/page.tsx`.
- **Prerequisites**: Depends on `shared-domain-kernel` (`Money`, `Currency`, `TransactionCategory`, `ThemeColor`, `ReferenceDatePolicy`, `DomainError`), `database-infrastructure` (`budgets` table, `Clock`, `container.ts`), `identity-auth` (`SessionServicePort`), and `transactions-ledger` (`TransactionRepository`, `InMemoryTransactionRepository`, shared `shadcn/ui` primitives, `useNavigationProgress()`).
- **Downstream consumers**: `overview` calls `GetBudgetsSummaryUseCase` to populate the Overview Budgets widget.
