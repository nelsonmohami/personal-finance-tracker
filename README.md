# Personal Finance Tracker

A full-stack personal finance web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **shadcn/ui**, structured using **Clean Architecture** and **Domain-Driven Design (DDD)**.

---

## Features

- **Authentication & Persistence**
  - Create an account (`/signup`), log in (`/login`), or explore via a demo account with all financial data persisted to PostgreSQL.
  - Automatically seeds starter data on initial account creation and isolates every user's data behind authenticated routes.
- **Overview Dashboard (`/`)**
  - View all personal finance data at-a-glance, including current balance, income, expenses, budgets, savings pots, latest transactions, and recurring bills, with quick navigation to each page.
- **Transactions (`/transactions`)**
  - Browse all transactions paginated at **10 items per page**.
  - Search transactions by name (and amount), sort by **Latest**, **Oldest**, **A to Z**, **Z to A**, **Highest**, or **Lowest**, and filter by category (`Entertainment`, `Bills`, `Groceries`, `Dining Out`, `Transportation`, `Personal Care`, `Education`, `Lifestyle`, `Shopping`, `General`).
- **Budgets (`/budgets`)**
  - Create, read, update, and delete (CRUD) category budgets with a visual donut chart breakdown.
  - Tracks monthly spending per category against its maximum limit and displays the **latest three transactions** for each category (across all months).
  - Clicking **"See All"** jumps directly to `/transactions` pre-filtered to that budget's category; creating or deleting a budget immediately updates both the Budgets page and Overview.
- **Savings Pots (`/pots`)**
  - Create, read, update, and delete (CRUD) savings pots and track progress toward each savings target.
  - **Add money** to a pot (deducting from the current balance) and **withdraw money** from a pot (returning funds to the current balance), with live progress previews.
  - Deleting a pot automatically refunds its entire saved amount back to the current balance.
- **Recurring Bills (`/recurring-bills`)**
  - Displays deduplicated monthly recurring bills (one entry per vendor) with current-month status tracking: **Paid**, **Upcoming**, and **Due Soon** (unpaid bills due within 5 days of the latest transaction date).
  - Search bills by vendor name and sort by **Latest** (earliest in the month), **Oldest**, **A to Z**, **Z to A**, **Highest**, or **Lowest**.
- **Validation, Accessibility & Responsive Design**
  - Inline validation messages whenever required form fields are incomplete or invalid.
  - Full keyboard-only navigation and action support with clear hover and focus states across all interactive elements.
  - Responsive layout optimized for desktop, tablet, and mobile screens.

---

## Tech Stack

| Layer | Choice | Why |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router) + TypeScript | Thin delivery layer: Server Components for reads, Server Actions as controllers delegating to Application Use Cases. |
| **Styling & UI** | Tailwind CSS + shadcn/ui (Radix primitives) | Accessible, keyboard-navigable `Dialog`, `Select`, `DropdownMenu`, `Form`, and `Button` components out of the box. |
| **Charts** | Recharts (via shadcn/ui Charts) | Responsive donut chart for Budgets with a custom inner translucent ring. |
| **Database & ORM** | PostgreSQL (Neon / Supabase / local Docker) + Prisma (or Drizzle) | Lives strictly in the **Infrastructure** layer behind Repository interfaces and a `UnitOfWork` port for atomic cross-aggregate writes. |
| **Authentication** | Better Auth (or Auth.js v5) | Wrapped behind an `AuthService` / `SessionService` port in the `identity` feature so use cases stay decoupled from the auth library. |
| **Validation & Forms** | React Hook Form + Zod | Zod validates incoming boundary payloads in Presentation; Domain Value Objects & Entities enforce business invariants internally. |
| **URL State** | Next.js `searchParams` (optionally `nuqs`) | Bookmarkable, SSR-friendly pagination, search, sort, and category filter state on Transactions & Recurring Bills. |
| **Testing** | Vitest + Playwright | Fast domain & use-case unit tests (with in-memory fakes) inside each feature's dedicated `tests/` folder, plus repository integration & E2E smoke tests. |

---

## Architecture

### Dependency Rules & Layer Boundaries

All dependencies point **inward** toward the Domain. The `domain/` layer is pure TypeScript with **zero** imports from Next.js, React, Zod, or the ORM.

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                   Outer Layers (Frameworks & Delivery)                  │
│                                                                         │
│   ┌───────────────────────────┐       ┌─────────────────────────────┐   │
│   │     Next.js App Router    │ ────▶ │        Presentation         │   │
│   │     (Pages & Layouts)     │       │  (Server Actions, Zod, UI)  │   │
│   └───────────────────────────┘       └──────────────┬──────────────┘   │
│                                                      │                  │
│   ┌──────────────────────────────────────────┐       │                  │
│   │              Infrastructure              │       │                  │
│   │ (ORM Repos, Auth Adapter, UnitOfWork)    │       │                  │
│   └───────────┬───────────────┬──────────────┘       │                  │
└───────────────┼───────────────┼──────────────────────┼──────────────────┘
                │               │                      │
┌───────────────┼───────────────┼──────────────────────┼──────────────────┐
│               │               │   Application Core   │                  │
│               │               ▼                      ▼                  │
│               │     ┌────────────────────────────────────────────┐      │
│               │     │                Application                 │      │
│               │     │          (Use Cases, Ports, DTOs)          │      │
│               │     └─────────────────────┬──────────────────────┘      │
│               │                           │                             │
│               │                           ▼                             │
│               │     ┌────────────────────────────────────────────┐      │
│               └────▶│                   Domain                   │      │
│                     │  (Entities, Aggregates, VOs, Services,     │      │
│                     │   Repository Interfaces)                   │      │
│                     └────────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────────────────────┘
```

- **App Router (`src/app/`)**: Thin routing and layout shell; Server Components read via Application Use Cases and delegate mutations to Presentation Server Actions.
- **Presentation (`presentation/`)**: Zod input schemas, Server Actions, and React UI components. Calls Application Use Cases only.
- **Application (`application/`)**: Use cases, input/output DTOs, and port interfaces (`UnitOfWork`, `Clock`, `SessionService`, `PasswordHasher`, `UserSeederPort`). Depends only on Domain.
- **Domain (`domain/`)**: Entities, Aggregates, Value Objects, Domain Errors, Domain Services, and Repository interfaces. Zero framework or infrastructure imports.
- **Infrastructure (`src/infrastructure/` & `infrastructure/`)**: Concrete ORM repositories, mappers, auth adapter, `UnitOfWork` implementation, seed data loader, and the Composition Root (`src/infrastructure/container.ts`) that wires concrete adapters into use cases.

### Bounded Contexts

| Context | Location | Role | Key Aggregates / Entities / Services |
| :--- | :--- | :--- | :--- |
| **`shared`** | `src/shared/` | Shared Kernel & shared presentation | `Money` VO (integer cents), `ThemeColor` VO, `TransactionCategory` VO, `Pagination` VO, `ReferenceDatePolicy`, `DomainError` hierarchy, `UnitOfWork` / `Clock` / `UserSeederPort` ports, shared UI primitives (`ui/`, `layout/`, `lib/utils.ts`) |
| **`identity`** | `src/features/identity/` | Authentication & new-user onboarding | `User` entity, `Email` VO, `RegisterUserUseCase` (triggers initial account seeding), `LoginUserUseCase`, `LoginDemoUseCase` |
| **`balance`** | `src/features/balance/` | Account cash balance & income/expense totals | `AccountBalance` aggregate (`debit`, `credit` enforcing non-negative balance), `AccountBalanceRepository` port |
| **`transactions`** | `src/features/transactions/` | Ledger history, search, filtering & pagination | `Transaction` entity, `TransactionSort` VO, `ListTransactionsUseCase` |
| **`budgets`** | `src/features/budgets/` | Monthly spending caps per category | `Budget` aggregate, `BudgetSpendingService` (spending & remaining math), `Create/Update/DeleteBudgetUseCase`, `GetBudgetsSummaryUseCase` |
| **`pots`** | `src/features/pots/` | Savings goals & balance transfers | `Pot` aggregate (`deposit`, `withdraw`, `previewProgress`), `Create/Update/DeletePotUseCase`, `DepositToPotUseCase`, `WithdrawFromPotUseCase` |
| **`recurring-bills`** | `src/features/recurring-bills/` | Monthly bill deduplication & due status | `RecurringBill` read model, `BillStatus` VO, `RecurringBillStatusPolicy` (Paid / Upcoming / Due Soon), `ListRecurringBillsUseCase` |
| **`overview`** | `src/features/overview/` | Dashboard read-model composition | `GetDashboardOverviewUseCase` (composes read ports in parallel for `/`) |

### Route Structure

```text
                          ┌───────────────┐
                          │       /       │
                          └───────┬───────┘
                                  │
                                  ▼
                        ┌───────────────────┐
                        │  Authenticated?   │
                        └────┬─────────┬────┘
                             │         │
                        No   │         │   Yes
                             ▼         ▼
              ┌──────────────────┐ ┌─────────────────────────┐
              │  (auth) Group    │ │   (dashboard) Group     │
              └────────┬─────────┘ └────────────┬────────────┘
                       │                        │
                       ├── /login               ├── / (Overview)
                       └── /signup              ├── /transactions
                                                ├── /budgets
                                                ├── /pots
                                                └── /recurring-bills
```

Authentication handlers are exposed under `/api/auth/[...all]`.

---

## Project Structure

Each bounded context lives under `src/features/<domain>/` with explicit Clean Architecture layers (`domain/`, `application/`, `infrastructure/`, `presentation/`) and a dedicated `tests/` folder. Cross-cutting kernel primitives and reusable UI primitives live under `src/shared/`.

```text
src/
├── app/                                      # Thin Next.js App Router delivery shell
│   ├── (auth)/
│   │   ├── layout.tsx                        # Split desktop illustration + auth card
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx                        # Sidebar (desktop) + Bottom Nav (tablet/mobile)
│   │   ├── page.tsx                          # Calls GetDashboardOverviewUseCase
│   │   ├── transactions/page.tsx             # Calls ListTransactionsUseCase
│   │   ├── budgets/page.tsx                  # Calls GetBudgetsSummaryUseCase
│   │   ├── pots/page.tsx                     # Calls ListPotsUseCase
│   │   └── recurring-bills/page.tsx          # Calls ListRecurringBillsUseCase
│   ├── api/auth/[...all]/route.ts
│   ├── layout.tsx                            # Root layout + Public Sans + Toaster
│   └── globals.css                           # Tailwind + design tokens
│
├── infrastructure/                           # Shared cross-cutting infrastructure & DI
│   ├── db/
│   │   ├── client.ts                         # Prisma / Drizzle singleton
│   │   └── unit-of-work.ts                   # Concrete UnitOfWork wrapping DB $transaction
│   ├── seed/
│   │   └── user-seeder.ts                    # Implements UserSeederPort
│   └── container.ts                          # Composition Root (wires repos -> use cases)
│
├── shared/                                   # Shared Kernel & Shared Presentation
│   ├── domain/
│   │   ├── errors/                           # DomainError, ValidationError, NotFoundError, ConflictError
│   │   ├── value-objects/                    # Money, ThemeColor, TransactionCategory, Pagination
│   │   └── services/                         # ReferenceDatePolicy
│   ├── application/
│   │   └── ports/                            # UnitOfWork, Clock, UserSeederPort
│   ├── presentation/
│   │   ├── components/
│   │   │   ├── ui/                           # shadcn/ui primitives
│   │   │   └── layout/                       # Sidebar, BottomNav, PageHeader
│   │   └── lib/utils.ts                      # cn() class-merging helper for shadcn/ui
│   └── tests/
│       ├── domain/                           # Money, ThemeColor, ReferenceDatePolicy unit tests
│       └── fakes/                            # InMemoryUnitOfWork, FixedClock
│
└── features/                                 # DDD Bounded Contexts
    ├── identity/                             # Auth & Onboarding Domain
    │   ├── domain/
    │   │   ├── entities/user.ts
    │   │   ├── value-objects/email.ts
    │   │   └── repositories/user.repository.ts
    │   ├── application/
    │   │   ├── ports/                        # PasswordHasher, SessionService
    │   │   └── use-cases/                    # RegisterUserUseCase, LoginUserUseCase, LoginDemoUseCase
    │   ├── infrastructure/
    │   │   ├── auth-adapter.ts               # Better Auth / Auth.js integration
    │   │   └── prisma-user.repository.ts
    │   ├── presentation/
    │   │   ├── actions/auth.actions.ts       # Thin Server Actions
    │   │   ├── schemas/auth.schema.ts        # Zod boundary validation
    │   │   └── components/                   # LoginForm, SignupForm
    │   └── tests/
    │       ├── domain/                       # User & Email invariant tests
    │       ├── application/                  # RegisterUser (verifies seeding) & Login tests
    │       ├── infrastructure/               # UserRepository integration tests
    │       └── fakes/                        # InMemoryUserRepository, FakePasswordHasher
    │
    ├── balance/                              # Account Balance Domain
    │   ├── domain/
    │   │   ├── entities/account-balance.ts   # debit(), credit() invariants
    │   │   ├── errors/insufficient-funds.error.ts
    │   │   └── repositories/account-balance.repository.ts
    │   ├── application/
    │   │   └── use-cases/get-account-balance.use-case.ts
    │   ├── infrastructure/
    │   │   ├── mappers/account-balance.mapper.ts
    │   │   └── prisma-account-balance.repository.ts
    │   ├── presentation/
    │   │   └── components/balance-summary-cards.tsx
    │   └── tests/
    │       ├── domain/                       # AccountBalance debit/credit unit tests
    │       ├── application/                  # GetAccountBalance use-case tests
    │       ├── infrastructure/               # Balance mapper & repo tests
    │       └── fakes/                        # InMemoryAccountBalanceRepository
    │
    ├── transactions/                         # Transactions Domain
    │   ├── domain/
    │   │   ├── entities/transaction.ts
    │   │   ├── value-objects/transaction-sort.ts
    │   │   └── repositories/transaction.repository.ts
    │   ├── application/
    │   │   ├── dtos/transaction-list.dto.ts
    │   │   └── use-cases/list-transactions.use-case.ts
    │   ├── infrastructure/
    │   │   ├── mappers/transaction.mapper.ts
    │   │   └── prisma-transaction.repository.ts
    │   ├── presentation/
    │   │   ├── schemas/transaction-query.schema.ts
    │   │   └── components/                   # FilterBar, TransactionsTable, Pagination
    │   └── tests/
    │       ├── domain/                       # Transaction & sort/filter rule tests
    │       ├── application/                  # ListTransactions pagination/search/filter tests
    │       ├── infrastructure/               # TransactionRepository query tests
    │       └── fakes/                        # InMemoryTransactionRepository + builders
    │
    ├── budgets/                              # Budgets Domain
    │   ├── domain/
    │   │   ├── entities/budget.ts
    │   │   ├── errors/duplicate-budget-category.error.ts
    │   │   ├── services/budget-spending.service.ts
    │   │   └── repositories/budget.repository.ts
    │   ├── application/
    │   │   └── use-cases/                    # Create/Update/DeleteBudget, GetBudgetsSummary
    │   ├── infrastructure/
    │   │   ├── mappers/budget.mapper.ts
    │   │   └── prisma-budget.repository.ts
    │   ├── presentation/
    │   │   ├── actions/budget.actions.ts
    │   │   ├── schemas/budget.schema.ts
    │   │   └── components/                   # DonutChart, BudgetCard, BudgetFormDialog, DeleteBudgetDialog
    │   └── tests/
    │       ├── domain/                       # Budget invariants & BudgetSpendingService tests
    │       ├── application/                  # CRUD & duplicate-category use-case tests
    │       ├── infrastructure/               # BudgetRepository integration tests
    │       └── fakes/                        # InMemoryBudgetRepository + builders
    │
    ├── pots/                                 # Savings Pots Domain
    │   ├── domain/
    │   │   ├── entities/pot.ts               # deposit(), withdraw(), previewProgress()
    │   │   ├── errors/insufficient-pot-funds.error.ts
    │   │   └── repositories/pot.repository.ts
    │   ├── application/
    │   │   └── use-cases/                    # Create/Update/DeletePot, DepositToPot, WithdrawFromPot, ListPots
    │   ├── infrastructure/
    │   │   ├── mappers/pot.mapper.ts
    │   │   └── prisma-pot.repository.ts
    │   ├── presentation/
    │   │   ├── actions/pot.actions.ts
    │   │   ├── schemas/pot.schema.ts
    │   │   └── components/                   # PotCard, PotFormDialog, PotMoneyDialog, DeletePotDialog
    │   └── tests/
    │       ├── domain/                       # Pot deposit/withdraw/preview & name-length tests
    │       ├── application/                  # Atomic transfer & refund-on-delete use-case tests
    │       ├── infrastructure/               # PotRepository integration tests
    │       └── fakes/                        # InMemoryPotRepository + builders
    │
    ├── recurring-bills/                      # Recurring Bills Domain
    │   ├── domain/
    │   │   ├── entities/recurring-bill.ts
    │   │   ├── value-objects/bill-status.ts
    │   │   └── services/recurring-bill-policy.ts
    │   ├── application/
    │   │   └── use-cases/list-recurring-bills.use-case.ts
    │   ├── presentation/
    │   │   ├── schemas/recurring-bills-query.schema.ts
    │   │   └── components/                   # BillsSummary, BillsTable
    │   └── tests/
    │       ├── domain/                       # Deduplication & 5-day Due Soon boundary tests
    │       └── application/                  # Search, sort & summary aggregation tests
    │
    └── overview/                             # Overview Read-Model Composition
        ├── application/
        │   └── use-cases/get-dashboard-overview.use-case.ts
        ├── presentation/
        │   └── components/                   # PotsWidget, BudgetsWidget, TransactionsWidget, BillsWidget
        └── tests/
            └── application/                  # Parallel aggregation & top-N slicing tests
```

> **Note**: `recurring-bills` and `overview` intentionally omit an `infrastructure/` folder because neither introduces its own database table — `recurring-bills` reads through `TransactionRepository` from `transactions`, and `overview` composes read ports across `balance`, `pots`, `budgets`, `transactions`, and `recurring-bills`.

---

## Core Domain Rules & DDD Invariants

1. **Monetary Precision (`src/shared/domain/value-objects/money.ts`)**
   - `Money` stores monetary amounts as **integer cents** with immutable operations (`add`, `subtract`, `percentageOf`, `format({ showSign })`) to avoid floating-point drift.

2. **Reference Date Policy (`src/shared/domain/services/reference-date.ts`)**
   - Initial seeded transactions end on **August 19, 2024** (`2024-08-19`).
   - Evaluating monthly spending or bill status against `new Date()` would show `$0` spent and misclassify bills.
   - `ReferenceDatePolicy.resolve(latestTransactionDate, now)` derives the active timeline date from the user's latest transaction (falling back to `now` when empty).

3. **Recurring Bills Policy (`src/features/recurring-bills/domain/services/recurring-bill-policy.ts`)**
   - Deduplicates transactions where `recurring === true` by vendor `name` (latest occurrence supplies the amount and due day `D`).
   - Evaluates bill status against `referenceDay` (e.g., day `19`):
     - **Paid**: `dueDay <= referenceDay`
     - **Due Soon**: `referenceDay < dueDay <= referenceDay + 5`
     - **Upcoming**: `dueDay > referenceDay` (includes *Due Soon* in summary totals).

4. **Atomic Pot ↔ Balance Transfers (`src/features/pots/application/use-cases/` + `src/features/balance/domain/`)**
   - **`DepositToPotUseCase`**: executes inside `UnitOfWork`, calls `accountBalance.debit(amount)` (throws `InsufficientFundsError` if `amount > current`) and `pot.deposit(amount)`, then saves both.
   - **`WithdrawFromPotUseCase`**: executes inside `UnitOfWork`, calls `pot.withdraw(amount)` (throws `InsufficientPotFundsError` if `amount > total`) and `accountBalance.credit(amount)`, then saves both.
   - **`DeletePotUseCase`**: executes inside `UnitOfWork`, refunds `pot.total` via `accountBalance.credit(pot.total)` before deleting the pot.
   - **`Pot` Aggregate Invariants**: name required & `<= 30` chars, `target > 0`, `total >= 0`.
   - **Presentation Preview**: Add/Withdraw modal renders a live two-tone progress bar (existing saved + green addition or red withdrawal segment) using pure `Pot.previewProgress()` domain helpers.

5. **Budget Invariants & Spending Calculation (`src/features/budgets/domain/`)**
   - **`Budget` Aggregate**: `maximum > 0`, valid `TransactionCategory`, valid `ThemeColor`.
   - **`CreateBudgetUseCase`**: checks `BudgetRepository.existsByCategory(userId, category)` and throws `DuplicateBudgetCategoryError` if already taken.
   - **`BudgetSpendingService`**: sums the absolute value of negative transactions (`amountCents < 0`) in `budget.category` within `referenceDate`'s month, computes `remaining = max(0, maximum - spent)`, and selects the latest 3 category transactions (linked to `/transactions?category=<encoded>`).
   - **UI Indicators**: Category & Theme selects mark taken options with `"Already used"`.

6. **Transactions Query Rules (`src/features/transactions/domain/`)**
   - Fixed **10 items per page** (`PAGE_SIZE = 10`).
   - Supported sorts: `Latest`, `Oldest`, `A to Z`, `Z to A`, `Highest`, `Lowest`.
   - Changing search, category, or sort resets `page` to `1`.

---

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build for production
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint
