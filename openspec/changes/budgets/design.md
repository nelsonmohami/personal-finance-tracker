# Design

## Context

See `proposal.md` for motivation and scope. `budgets` builds on:
- `shared-domain-kernel` (`Money`, `Currency`, `TransactionCategory`, `ThemeColor`, `ReferenceDatePolicy`, `DomainError`, `ValidationError`, `NotFoundError`)
- `database-infrastructure` (`budgets` table with `UNIQUE(user_id, category)` and `CHECK(maximum_cents > 0)`, `Clock`, `src/infrastructure/container.ts`)
- `identity-auth` (`SessionServicePort.requireSession()`)
- `transactions-ledger` (`TransactionRepository`, `DrizzleTransactionRepository`, `InMemoryTransactionRepository`, shared `shadcn/ui` primitives, `useNavigationProgress()`)

Repository constraints shaping this design:
- `eslint.config.mjs` enforces `eslint-plugin-boundaries`:
  - `src/features/budgets/domain` may import `shared-domain` and own `feature-domain` only (cannot import `transactions/domain`).
  - `src/features/budgets/application` is explicitly permitted to import `transactions/domain`.
  - `src/features/budgets/presentation` may import `shared-domain`, `shared-presentation`, `container`, and own `feature-*`.
- `next.config.ts` sets `cacheComponents: true`: `/budgets/page.tsx` renders static `PageHeader` (with `"Add New Budget"` trigger or action inside `<Suspense>`) above `<Suspense>`-wrapped `<BudgetsContent />`.

## Goals / Non-Goals

**Goals:**
- Enforce unique `(userId, category)`, strictly positive integer-cent `maximum`, and canonical `ThemeColor` invariants in `Budget` and `DrizzleBudgetRepository`.
- Compute monthly spending (`UTC year/month` matching `ReferenceDatePolicy`) and latest 3 category transactions (across all months) purely in `BudgetSpendingService`.
- Deliver accessible `shadcn/ui` `Dialog` / `DropdownMenu` CRUD workflows with `"Already used"` category and theme indicators, inline Zod + domain error feedback, and `revalidatePath("/budgets")` + `revalidatePath("/")`.
- Render a responsive Recharts donut chart with translucent inner ring matching the Figma design system.

**Non-Goals:**
- Overview `BudgetsWidget` UI composition (`overview`, Phase 5).
- Creating or editing transactions from `/budgets`.

## Decisions

### 1. Module Layout Matching `ARCHITECTURE.md` & `eslint-plugin-boundaries`
```text
src/shared/presentation/components/ui/
├── dialog.tsx
└── dropdown-menu.tsx

src/features/budgets/
├── domain/
│   ├── entities/budget.ts
│   ├── errors/duplicate-budget-category.error.ts
│   ├── services/budget-spending.service.ts
│   ├── repositories/budget.repository.ts
│   └── index.ts
├── application/
│   ├── dtos/budget.dto.ts
│   ├── use-cases/
│   │   ├── create-budget.use-case.ts
│   │   ├── update-budget.use-case.ts
│   │   ├── delete-budget.use-case.ts
│   │   └── get-budgets-summary.use-case.ts
│   └── index.ts
├── infrastructure/
│   ├── mappers/budget.mapper.ts
│   ├── drizzle-budget.repository.ts
│   └── index.ts
├── presentation/
│   ├── schemas/budget.schema.ts
│   ├── actions/budget.actions.ts
│   └── components/
│       ├── budgets-donut-chart.tsx
│       ├── spending-summary-card.tsx
│       ├── budget-card.tsx
│       ├── budget-form-dialog.tsx
│       ├── delete-budget-dialog.tsx
│       └── budgets-view.tsx
└── tests/
    ├── fakes/in-memory-budget.repository.ts
    ├── domain/{budget,budget-spending.service}.test.ts
    ├── application/{budget-crud,get-budgets-summary}.use-case.test.ts
    └── infrastructure/drizzle-budget.repository.test.ts
```

### 2. Pure Domain `BudgetSpendingService` & `TransactionRepository` Extension
- Because `budgets/domain` cannot import `transactions/domain`, `BudgetSpendingService` accepts a pure `BudgetTransactionInput` interface (`id`, `avatar`, `name`, `category`, `date`, `amount`, `createdAt`) typed strictly from `@/shared/domain`.
- Extend `TransactionRepository` (`src/features/transactions/domain/repositories/transaction.repository.ts`) with `findByUserIdAndCategories(userId: string, categories: readonly TransactionCategory[], tx?: TransactionContext): Promise<readonly Transaction[]>` backed by `inArray(transactions.category, ...)` leveraging `transactions_user_category_date_idx`.
- `BudgetSpendingService.summarize(budget, categoryTransactions, referenceDate)`:
  - `spent` = sum of `tx.amount.abs()` where `tx.amount.isNegative()` and `tx.date.getUTCFullYear() === refYear && tx.date.getUTCMonth() === refMonth`.
  - `remaining = spent.greaterThan(budget.maximum) ? Money.zero() : budget.maximum.subtract(spent)`.
  - `fillPercentage = Math.min(100, spent.percentageOf(budget.maximum))`.
  - `latestTransactions` = top 3 transactions for `budget.category` across **all months**, ordered `date DESC, id ASC`.

### 3. Duplicate Category Enforcement & Concurrent Safety
- `CreateBudgetUseCase` checks `budgetRepository.existsByCategory(userId, category)` and throws `DuplicateBudgetCategoryError`; `UpdateBudgetUseCase` checks `existsByCategory(userId, nextCategory, excludeBudgetId)` when the category changes.
- `DrizzleBudgetRepository` also catches PostgreSQL error code `23505` on `budgets_user_category_unique` and maps it to `DuplicateBudgetCategoryError` to guard against concurrent race conditions.

### 4. Recharts Donut Chart, Server Actions & `"Already used"` UX
- Install `recharts` and render `BudgetsDonutChart` as a Client Component using `<PieChart>` with an outer colored `<Pie>` ring (`innerRadius`, `outerRadius`) and an inner translucent ring (`fillOpacity={0.75}`), centered total spent (`text-preset-1`) and `"of <formattedTotalLimit> limit"` (`text-preset-5 text-grey-500`), and graceful empty-ring fallback when `budgets.length === 0`.
- Thin Server Actions (`createBudgetAction`, `updateBudgetAction`, `deleteBudgetAction`) validate with Zod (`budget.schema.ts`), verify session via `requireSession()`, call the corresponding use case, map `ValidationError` / `DuplicateBudgetCategoryError` / `NotFoundError` to inline form state, and call `revalidatePath("/budgets")` and `revalidatePath("/")`.
- `BudgetFormDialog` displays the user's active currency symbol as the Maximum Spend input prefix and marks categories/themes used by *other* budgets with `"Already used"` (keeping the current budget's own category/theme selectable during edits).

## Risks / Trade-offs

- **Dependency on `transactions-ledger` PR #11** → `GetBudgetsSummaryUseCase` requires `TransactionRepository` (`findLatestTransactionDate` + new `findByUserIdAndCategories`); merge PR #11 (or `feat/transactions-ledger`) into `feat/budgets-domain` before applying `budgets`.
- **Recharts SSR hydration** → Render `BudgetsDonutChart` with fixed responsive container dimensions (`width={240} height={240}`) to avoid `ResponsiveContainer` SSR zero-width warnings.
