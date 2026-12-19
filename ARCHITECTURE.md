# Architecture

This document describes the technical architecture, layer boundaries, Domain-Driven Design (DDD) bounded contexts, project layout, core domain invariants, and testing strategy for **Personal Finance Tracker**.

For product requirements and behavioral specifications, see [SPEC.md](./SPEC.md).

---

## 1. Architectural Style & Dependency Rules

Personal Finance Tracker follows **Clean Architecture** combined with **Domain-Driven Design (DDD)** organized into feature-based bounded contexts.

All source code dependencies point **inward** toward the Domain layer. The `domain/` layer is pure TypeScript with **zero** imports from Next.js, React, Zod, or any ORM/database driver.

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

### Layer Responsibilities

| Layer | Location | Responsibilities | Allowed Dependencies |
| :--- | :--- | :--- | :--- |
| **App Router** | `src/app/` | Thin routing, route groups, layouts, metadata, and page shells. Server Components read via Application Use Cases and delegate mutations to Presentation Server Actions. | Presentation, Application (via Composition Root) |
| **Presentation** | `src/features/<domain>/presentation/`, `src/shared/presentation/` | Zod boundary validation schemas, Server Actions (controllers), and React UI components. Maps domain errors to user-facing responses. | Application, Shared Presentation |
| **Application** | `src/features/<domain>/application/`, `src/shared/application/` | Use cases, input/output DTOs, and port interfaces (`UnitOfWork`, `Clock`, `SessionService`, `PasswordHasher`, `UserSeederPort`). Orchestrates workflows and transactions. | Domain, Shared Kernel |
| **Domain** | `src/features/<domain>/domain/`, `src/shared/domain/` | Entities, Aggregates, Value Objects, Domain Errors, Domain Services, and Repository interfaces. Enforces all business invariants. | Pure TypeScript & Shared Domain only |
| **Infrastructure** | `src/infrastructure/`, `src/features/<domain>/infrastructure/` | Concrete ORM repositories, persistence mappers, auth adapter, `UnitOfWork` implementation, starter data seeder, and the Composition Root (`src/infrastructure/container.ts`). | Domain, Application, external SDKs/ORMs |

---

## 2. Bounded Contexts

Each cohesive domain capability is modeled as a bounded context under `src/features/`, supported by a shared kernel under `src/shared/`.

| Context | Location | Role | Key Aggregates, Entities & Services |
| :--- | :--- | :--- | :--- |
| **`shared`** | `src/shared/` | Shared Kernel & shared UI primitives | `Money` VO (integer cents), `ThemeColor` VO, `TransactionCategory` VO, `Pagination` VO, `ReferenceDatePolicy`, `DomainError` hierarchy, `UnitOfWork` / `Clock` / `UserSeederPort` ports, shared UI (`ui/`, `layout/`, `lib/utils.ts`) |
| **`identity`** | `src/features/identity/` | Authentication & new-user onboarding | `User` entity, `Email` VO, `RegisterUserUseCase` (triggers initial account seeding), `LoginUserUseCase`, `LoginDemoUseCase` |
| **`balance`** | `src/features/balance/` | Account cash balance & income/expense totals | `AccountBalance` aggregate (`debit`, `credit` enforcing non-negative balance), `AccountBalanceRepository` port |
| **`transactions`** | `src/features/transactions/` | Ledger history, search, filtering & pagination | `Transaction` entity, `TransactionSort` VO, `ListTransactionsUseCase` |
| **`budgets`** | `src/features/budgets/` | Monthly spending caps per category | `Budget` aggregate, `BudgetSpendingService` (spending & remaining math), `Create/Update/DeleteBudgetUseCase`, `GetBudgetsSummaryUseCase` |
| **`pots`** | `src/features/pots/` | Savings goals & balance transfers | `Pot` aggregate (`deposit`, `withdraw`, `previewProgress`), `Create/Update/DeletePotUseCase`, `DepositToPotUseCase`, `WithdrawFromPotUseCase` |
| **`recurring-bills`** | `src/features/recurring-bills/` | Monthly bill deduplication & due status | `RecurringBill` read model, `BillStatus` VO, `RecurringBillStatusPolicy` (Paid / Upcoming / Due Soon), `ListRecurringBillsUseCase` |
| **`overview`** | `src/features/overview/` | Dashboard read-model composition | `GetDashboardOverviewUseCase` (composes read ports in parallel for `/`) |

> **Design Note:** `recurring-bills` and `overview` intentionally omit an `infrastructure/` folder because neither owns a dedicated database table. `recurring-bills` reads through `TransactionRepository` from `transactions`, and `overview` composes read ports across `balance`, `pots`, `budgets`, `transactions`, and `recurring-bills`.

---

## 3. Route & Navigation Architecture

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

- **Auth API Route**: Authentication handlers are exposed under `/api/auth/[...all]`.
- **Responsive Shell (`src/app/(dashboard)/layout.tsx`)**:
  - **Desktop (`lg` and up)**: Sticky collapsible `Sidebar` (`300px` expanded, `88px` minimized) with brand logo, active-route indicator, and collapse toggle.
  - **Tablet & Mobile (`< lg`)**: Fixed `BottomNav` (5 equal-width navigation items; icon + label on tablet `md`, icon-only with screen-reader labels on mobile).
- **URL-Driven Query State**: Search, sort, category filter, and pagination state on `/transactions` and `/recurring-bills` live in URL `searchParams` for SSR-friendly, bookmarkable, and cross-page deep-linkable views (e.g., `/transactions?category=Dining%20Out`).

---

## 4. Tech Stack & Design System

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (App Router) + React 19 + TypeScript 5 | Thin delivery layer: Server Components for reads, Server Actions as controllers delegating to Application Use Cases. |
| **Styling & UI** | Tailwind CSS v4 + shadcn/ui (`radix-nova`) + Radix UI + Lucide | Accessible, keyboard-navigable `Dialog`, `Select`, `DropdownMenu`, `Form`, and `Button` primitives backed by Figma design tokens. |
| **Typography & Tokens** | `Public Sans` (`400`, `700`) + CSS custom properties (`src/app/globals.css`) | Custom Figma text presets (`text-preset-1` through `text-preset-5-bold`), 15+ named theme/palette colors, and spacing scale (`space-50` through `space-500`). |
| **Charts** | Recharts (via shadcn/ui Charts) | Responsive donut chart for Budgets with a custom inner translucent ring. |
| **Database & ORM** | PostgreSQL (Neon / Supabase / local Docker) + Drizzle ORM | Isolated strictly in Infrastructure behind Repository interfaces and a `UnitOfWork` port for atomic cross-aggregate writes. |
| **Authentication** | Better Auth (or Auth.js v5) | Wrapped behind `AuthService` / `SessionService` ports in `identity` so use cases stay decoupled from the auth library. |
| **Validation & Forms** | React Hook Form + Zod | Zod validates incoming boundary payloads in Presentation; Domain Value Objects & Entities enforce invariants internally. |
| **URL State** | Next.js `searchParams` (optionally `nuqs`) | Bookmarkable, SSR-friendly pagination, search, sort, and category filter state. |
| **Testing** | Vitest + Playwright | Fast domain & use-case unit tests (using in-memory fakes) colocated per feature, plus repository integration and E2E tests. |

---

## 5. Project Structure

Each bounded context lives under `src/features/<domain>/` with explicit Clean Architecture layers (`domain/`, `application/`, `infrastructure/`, `presentation/`) and a dedicated `tests/` directory. Cross-cutting kernel primitives and reusable UI live under `src/shared/`.

```text
src/
├── app/                                      # Thin Next.js App Router delivery shell
│   ├── (auth)/
│   │   ├── layout.tsx                        # Split desktop illustration + auth card
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx                        # Sidebar (desktop) + BottomNav (tablet/mobile)
│   │   ├── page.tsx                          # Calls GetDashboardOverviewUseCase
│   │   ├── transactions/page.tsx             # Calls ListTransactionsUseCase
│   │   ├── budgets/page.tsx                  # Calls GetBudgetsSummaryUseCase
│   │   ├── pots/page.tsx                     # Calls ListPotsUseCase
│   │   ├── recurring-bills/page.tsx          # Calls ListRecurringBillsUseCase
│   │   └── profile/page.tsx                  # User Profile, Currency, Security & Account Deletion
│   ├── api/auth/[...all]/route.ts
│   ├── layout.tsx                            # Root layout + Public Sans + Toaster
│   └── globals.css                           # Tailwind v4 + Figma design tokens
│
├── infrastructure/                           # Shared cross-cutting infrastructure & DI
│   ├── db/
│   │   ├── client.ts                         # ORM client singleton
│   │   └── unit-of-work.ts                   # Concrete UnitOfWork wrapping DB transaction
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
│   │   │   └── layout/                       # Sidebar, BottomNav, NavIcon, PageHeader
│   │   └── lib/utils.ts                      # cn() class-merging helper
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
    │   │   ├── ports/                        # AuthServicePort, SessionServicePort
    │   │   └── use-cases/                    # Register, Login, LoginDemo, Logout, UpdateCurrency, UpdateProfile, ChangePassword, DeleteAccount
    │   ├── infrastructure/
    │   │   ├── auth-adapter.ts               # Auth library integration
    │   │   └── drizzle-user.repository.ts
    │   ├── presentation/
    │   │   ├── actions/                      # auth.actions.ts, profile.actions.ts
    │   │   ├── schemas/                      # auth.schema.ts, profile.schema.ts
    │   │   └── components/                   # LoginForm, SignupForm, ProfileView, ProfileDetailsCard, CurrencyCard, SecurityCard, DeleteAccountDialog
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
    │   │   └── drizzle-account-balance.repository.ts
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
    │   │   └── drizzle-transaction.repository.ts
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
    │   │   └── drizzle-budget.repository.ts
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
    │   │   └── drizzle-pot.repository.ts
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

> **Current Implementation Status:** The design system tokens (`src/app/globals.css`), `shadcn/ui` base setup, responsive dashboard shell (`Sidebar`, `BottomNav`, `PageHeader`), and route pages (`/`, `/transactions`, `/budgets`, `/pots`, `/recurring-bills`) are scaffolded. Bounded context domain, application, and infrastructure modules will be implemented incrementally following [SPEC.md](./SPEC.md).

---

## 6. Core Domain Rules & DDD Invariants

1. **Monetary Precision (`src/shared/domain/value-objects/money.ts`)**
   - `Money` stores all monetary values as **integer cents** with immutable operations (`add`, `subtract`, `percentageOf`, `format({ showSign })`) to eliminate floating-point drift.

2. **Reference Date Policy (`src/shared/domain/services/reference-date.ts`)**
   - Initial seeded transactions end on **August 19, 2024** (`2024-08-19`).
   - Evaluating monthly spending or bill status against `new Date()` would show `$0` spent and misclassify recurring bills.
   - `ReferenceDatePolicy.resolve(latestTransactionDate, now)` derives the active timeline date from the user's latest transaction, falling back to `now` when no transactions exist.

3. **Recurring Bills Policy (`src/features/recurring-bills/domain/services/recurring-bill-policy.ts`)**
   - Deduplicates transactions where `recurring === true` by vendor `name` (the latest occurrence supplies the current amount and monthly due day `D`).
   - Evaluates status against `referenceDay` (e.g., day `19`):
     - **Paid**: `dueDay <= referenceDay`
     - **Due Soon**: `referenceDay < dueDay <= referenceDay + 5`
     - **Upcoming**: `dueDay > referenceDay` (includes *Due Soon* in summary totals).

4. **Atomic Pot ↔ Balance Transfers (`src/features/pots/` + `src/features/balance/`)**
   - **`DepositToPotUseCase`**: Runs inside `UnitOfWork`, calls `accountBalance.debit(amount)` (throws `InsufficientFundsError` if `amount > current`) and `pot.deposit(amount)`, then persists both atomically.
   - **`WithdrawFromPotUseCase`**: Runs inside `UnitOfWork`, calls `pot.withdraw(amount)` (throws `InsufficientPotFundsError` if `amount > total`) and `accountBalance.credit(amount)`, then persists both atomically.
   - **`DeletePotUseCase`**: Runs inside `UnitOfWork`, credits `pot.total` back via `accountBalance.credit(pot.total)` before deleting the pot.
   - **`Pot` Aggregate Invariants**: `name` required & `<= 30` chars, `target > 0`, `total >= 0`.
   - **Live Progress Preview**: Add/Withdraw dialogs compute a two-tone progress preview (existing saved + green addition or red withdrawal segment) via pure `Pot.previewProgress()` domain helpers.

5. **Budget Invariants & Spending Calculation (`src/features/budgets/domain/`)**
   - **`Budget` Aggregate**: `maximum > 0`, valid `TransactionCategory`, valid `ThemeColor`.
   - **`CreateBudgetUseCase`**: Checks `BudgetRepository.existsByCategory(userId, category)` and throws `DuplicateBudgetCategoryError` if a budget for that category already exists.
   - **`BudgetSpendingService`**: Sums the absolute value of negative transactions (`amountCents < 0`) in `budget.category` within `referenceDate`'s month, computes `remaining = max(0, maximum - spent)`, and selects the latest 3 category transactions across all months.
   - **UI Indicators**: Category and theme selects label already-assigned options as `"Already used"`.

6. **Transactions Query Rules (`src/features/transactions/domain/`)**
   - Fixed **10 items per page** (`PAGE_SIZE = 10`).
   - Supported sorts: `Latest`, `Oldest`, `A to Z`, `Z to A`, `Highest`, `Lowest`.
   - Changing search, category, or sort resets `page` to `1`.

---

## 7. Testing Strategy

Tests are colocated inside each feature's `tests/` directory (and `src/shared/tests/`) so every bounded context can be verified in isolation:

- **Domain Tests (`tests/domain/`)**: Pure Vitest unit tests verifying aggregate invariants, value objects (`Money`, `Email`, `ThemeColor`), domain errors, and policies (`ReferenceDatePolicy`, `RecurringBillStatusPolicy`, `BudgetSpendingService`). Zero mocks or I/O.
- **Application Tests (`tests/application/`)**: Fast Vitest tests for every use case using deterministic in-memory fakes (`InMemoryUnitOfWork`, `FixedClock`, `InMemory*Repository`) to verify orchestration, authorization boundaries, and atomic rollbacks.
- **Infrastructure Tests (`tests/infrastructure/`)**: Integration tests validating ORM mappers, queries, unique constraints, and transactional `UnitOfWork` behavior against a test PostgreSQL instance.
- **End-to-End Tests**: Playwright smoke and user-journey tests covering authentication, dashboard aggregation, budget CRUD, pot deposit/withdrawal/refund flows, and URL-synced filtering/pagination.
