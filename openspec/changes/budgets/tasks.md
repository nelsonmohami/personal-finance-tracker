# Tasks

## 1. Budgets Domain Layer

- [x] 1.1 Implement `DuplicateBudgetCategoryError` (`src/features/budgets/domain/errors/duplicate-budget-category.error.ts`), `Budget` aggregate (`src/features/budgets/domain/entities/budget.ts`), `BudgetSpendingService` (`src/features/budgets/domain/services/budget-spending.service.ts`), `BudgetRepository` port (`src/features/budgets/domain/repositories/budget.repository.ts`), and barrel `src/features/budgets/domain/index.ts`; verify `npx tsc --noEmit` and `npm run lint` pass with zero framework, ORM, or cross-feature imports.
- [x] 1.2 Add domain unit tests in `src/features/budgets/tests/domain/budget.test.ts` and `src/features/budgets/tests/domain/budget-spending.service.test.ts` covering positive `maximum` enforcement, canonical category/theme validation, monthly UTC `(year, month)` spending math, overspend clamping (`remaining = 0`, `fillPercentage = 100`), credit exclusion, and latest-3 cross-month slicing; verify `npx vitest run src/features/budgets/tests/domain` passes.

## 2. TransactionRepository Extension & Budgets Application Layer

- [x] 2.1 Extend `TransactionRepository`, `DrizzleTransactionRepository`, and `InMemoryTransactionRepository` with `findByUserIdAndCategories(userId, categories, tx?)`, and verify existing transactions tests plus a new category-batch query test pass.
- [x] 2.2 Implement `BudgetDto` / `BudgetsSummaryDto` (`src/features/budgets/application/dtos/budget.dto.ts`), `CreateBudgetUseCase`, `UpdateBudgetUseCase`, `DeleteBudgetUseCase`, `GetBudgetsSummaryUseCase`, and barrel `src/features/budgets/application/index.ts`; implement `InMemoryBudgetRepository` (`src/features/budgets/tests/fakes/`) and application unit tests under `src/features/budgets/tests/application/` covering CRUD, `DuplicateBudgetCategoryError`, cross-user `NotFoundError`, `ReferenceDatePolicy` resolution, and currency formatting; verify `npx vitest run src/features/budgets/tests/application` passes.

## 3. Drizzle Budget Repository & Container Wiring

- [x] 3.1 Implement `BudgetMapper`, `DrizzleBudgetRepository` (using `resolveDbClient` and translating PostgreSQL `23505` on `budgets_user_category_unique` to `DuplicateBudgetCategoryError`), and barrel `src/features/budgets/infrastructure/index.ts`; register `budgetRepository` and all 4 budget use cases in `src/infrastructure/container.ts` and verify `npx tsc --noEmit` and `npm run lint` pass.
- [x] 3.2 Add mapper and PostgreSQL integration tests in `src/features/budgets/tests/infrastructure/drizzle-budget.repository.test.ts` verifying round-trips, CRUD, unique `(user_id, category)` constraint mapping, `CHECK(maximum_cents > 0)`, and user isolation; verify `npx vitest run src/features/budgets/tests/infrastructure` passes.

## 4. Recharts, Shared Dialog/Dropdown Primitives & `/budgets` UI

- [x] 4.1 Install `recharts` in `package.json` and add official `shadcn/ui` `dialog.tsx` and `dropdown-menu.tsx` primitives under `src/shared/presentation/components/ui/` (aligned to `@/shared/presentation/lib/utils`); verify `npx tsc --noEmit` and `npm run lint` pass.
- [x] 4.2 Implement `budget.schema.ts`, `budget.actions.ts` (`createBudgetAction`, `updateBudgetAction`, `deleteBudgetAction` with `requireSession()` and `revalidatePath("/budgets")` + `revalidatePath("/")`), `BudgetsDonutChart`, `SpendingSummaryCard`, `BudgetCard` (progress bar, spent/remaining, latest 3 transactions, `"See All"` link to `/transactions?category=<encoded>`), `BudgetFormDialog` (currency prefix + `"Already used"` category/theme badges), `DeleteBudgetDialog`, `BudgetsView`, and `src/app/(dashboard)/budgets/page.tsx` (`<Suspense>` + `Skeleton` fallback); verify `npm test`, `npx tsc --noEmit`, `npm run lint`, and `npm run build` all pass.
