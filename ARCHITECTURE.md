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
| **`shared`** | `src/shared/` | Shared Kernel & shared UI primitives | `Money` VO (integer cents), `Currency` VO (`ZAR`, `USD`, `EUR`, `GBP`), `FinancialMonth` VO, `ThemeColor` VO, `TransactionCategory` VO (11 categories including `Pots`), `Pagination` VO, `ReferenceDatePolicy`, `DomainError` hierarchy, `UnitOfWork` / `Clock` / `UserSeederPort` ports, shared UI (`ui/` including `PageActionButton` & centralized `DialogContent`, `layout/` including `Sidebar`, `MobileTopBar`, `BottomNav`, `MonthSelector`, `lib/utils.ts`) |
| **`identity`** | `src/features/identity/` | Authentication, Google OAuth, onboarding & profile settings | `User` entity (`rename`, `changeImage`, `changeCurrency`, `changeFinancialMonthStartDay`), `Email` VO, Better Auth + conditional Google OAuth (`isGoogleAuthConfigured`), `RegisterUserUseCase` (clean-slate or opt-in dynamic 3-month starter seeding), `LoginUserUseCase`, `LoginDemoUseCase`, `LogoutUserUseCase`, `GetUserProfileUseCase` (`hasPassword` detection), `UpdateProfileUseCase`, `UpdateCurrencyPreferenceUseCase`, `UpdateFinancialMonthStartDayUseCase`, `ChangePasswordUseCase`, `ResetAccountDataUseCase`, `DeleteAccountUseCase` |
| **`balance`** | `src/features/balance/` | Account cash balance, reconciliation & totals | `AccountBalance` aggregate (`debit`, `credit`, `update`, `applyTransaction`, `revertTransaction`, `replaceTransaction` enforcing non-negative balances), `AccountBalanceRepository` port, `GetAccountBalanceUseCase`, `UpdateAccountBalanceUseCase` |
| **`transactions`** | `src/features/transactions/` | Ledger history, manual CRUD & statement import | `Transaction` entity (`source`, `externalId`), `TransactionSort` VO (with same-day `createdAt` tie-breaking), statement import services (`csv-parser`, `csv-column-detector`, `pdf-statement-parser`, `transaction-categorizer`, `pot-statement-match`, `import-fingerprint`), `PdfTextExtractorPort` (`UnpdfTextExtractor`), `ListTransactionsUseCase`, `Create/Update/DeleteTransactionUseCase`, `ParsePdfStatementUseCase`, `ImportTransactionsUseCase` (with confirmed pot sync) |
| **`budgets`** | `src/features/budgets/` | Monthly spending caps per category | `Budget` aggregate, `BudgetSpendingService` (spending & remaining math scoped to active/selected `FinancialMonth`), `Create/Update/DeleteBudgetUseCase`, `GetBudgetsSummaryUseCase` |
| **`pots`** | `src/features/pots/` | Savings goals & balance transfers | `Pot` aggregate (`deposit`, `withdraw`, `previewProgress`), `Create/Update/DeletePotUseCase`, `DepositToPotUseCase`, `WithdrawFromPotUseCase`, `TransferBetweenPotsUseCase` (all recording `"Pots"` ledger transactions) |
| **`recurring-bills`** | `src/features/recurring-bills/` | Monthly bill deduplication & due status | `RecurringBill` read model, `BillStatus` VO, `RecurringBillStatusPolicy` (Paid / Upcoming / Due Soon across current & previous financial months), `ListRecurringBillsUseCase` |
| **`engagement`** | `src/features/engagement/` | Onboarding tour, in-app reminders & notifications | `EngagementPreferences` entity, `EngagementAlertService`, `WeeklySpendingReportService`, `GetEngagementSummaryUseCase`, `UpdateEngagementPreferencesUseCase`, `UpdateOnboardingStatusUseCase`, `OnboardingGuideDialog`, `NotificationCenterButton`, `EngagementSettingsCard` |
| **`overview`** | `src/features/overview/` | Dashboard read-model composition | `GetDashboardOverviewUseCase` (composes read ports in parallel for `/` scoped to active/selected `FinancialMonth`) |

> **Design Note:** `recurring-bills` and `overview` intentionally omit an `infrastructure/` folder because neither owns a dedicated database table. `recurring-bills` reads through `TransactionRepository` from `transactions`, and `overview` composes read ports across `balance`, `pots`, `budgets`, `transactions`, and `recurring-bills`. Cross-context boundary rules are enforced by `eslint-plugin-boundaries` (`eslint.config.mjs`), explicitly permitting `pots` and `transactions` application use cases to import `balance` domain ports (`AccountBalanceRepository`) for atomic balance synchronization inside `UnitOfWork`.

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
                                                ├── /recurring-bills
                                                └── /profile
```

- **Auth API Route & Proxy**: Authentication handlers are exposed under `/api/auth/[...all]`, with route protection enforced via `src/proxy.ts` and Server Component session guards.
- **Responsive Shell (`src/app/(dashboard)/layout.tsx`)**:
  - **Desktop (`lg` and up)**: Sticky collapsible `Sidebar` (`300px` expanded, `88px` minimized) with brand logo, active-route indicator, and footer **Alerts** (injected via `alertsSlot`), **Profile** (`/profile`), and **Minimize Menu** toggle.
  - **Tablet & Mobile (`< lg`)**: Sticky `MobileTopBar` (`56px` height, `rounded-b-lg`) with brand logo, **Alerts** bell, and **Profile** avatar, paired with a fixed 5-tab `BottomNav` (`Overview`, `Transactions`, `Budgets`, `Pots`, `Recurring Bills`; icon + label on tablet `md`, icon-only with screen-reader labels on mobile).
- **URL-Driven Query State**: Search, sort, category filter, and pagination state on `/transactions` and `/recurring-bills` live in URL `searchParams` for SSR-friendly, bookmarkable, and cross-page deep-linkable views (e.g., `/transactions?category=Dining%20Out`).

---

## 4. Tech Stack & Design System

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (App Router) + React 19 + TypeScript 5 | Thin delivery layer: Server Components for reads, Server Actions as controllers delegating to Application Use Cases. |
| **Styling & UI** | Tailwind CSS v4 + shadcn/ui (`radix-nova`) + Radix UI + Lucide + Sonner | Accessible, keyboard-navigable `Dialog`, `Select`, `DropdownMenu`, `Form`, `Button`, and toast primitives backed by Figma design tokens. |
| **Typography & Tokens** | `Public Sans` (`400`, `700`) + CSS custom properties (`src/app/globals.css`) | Custom Figma text presets (`text-preset-1` through `text-preset-5-bold`), 15+ named theme/palette colors, and spacing scale (`space-50` through `space-500`). |
| **Charts** | Recharts (via shadcn/ui Charts) | Responsive donut chart for Budgets with a custom inner translucent ring. |
| **Database & ORM** | PostgreSQL (local Docker Compose / Neon / Supabase) + Drizzle ORM | Isolated strictly in Infrastructure behind Repository interfaces and a `UnitOfWork` port for atomic cross-aggregate writes. |
| **Authentication** | Better Auth | Wrapped behind `AuthServicePort` / `SessionServicePort` in `identity` so use cases stay decoupled from the auth library. |
| **Statement Import** | Pure-domain CSV/PDF parsers + `unpdf` | Client-side RFC-4180 CSV parsing and serverless-safe server-side PDF text extraction (supporting in-memory passwords for encrypted bank PDFs) behind `PdfTextExtractorPort`. |
| **Validation & Forms** | React Hook Form + Zod | Zod validates incoming boundary payloads in Presentation; Domain Value Objects & Entities enforce invariants internally. |
| **Architecture & Testing** | `eslint-plugin-boundaries` + Vitest | Static enforcement of Clean Architecture / DDD layer boundaries, plus colocated domain, application (in-memory fakes), and PostgreSQL repository integration tests. |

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
├── proxy.ts                                  # Route protection & auth redirect proxy
├── infrastructure/                           # Shared cross-cutting infrastructure & DI
│   ├── db/
│   │   ├── client.ts                         # Drizzle ORM / pg pool singleton
│   │   ├── schema/                           # auth.ts, finance.ts, index.ts
│   │   ├── system-clock.ts                   # Clock port implementation
│   │   └── unit-of-work.ts                   # Concrete UnitOfWork wrapping DB transaction
│   ├── seed/
│   │   ├── starter-dataset.ts                # Deterministic starter dataset (June–Aug 2024)
│   │   └── user-seeder.ts                    # Implements UserSeederPort (seed, empty init, reset)
│   └── container.ts                          # Composition Root (wires repos -> use cases)
│
├── shared/                                   # Shared Kernel & Shared Presentation
│   ├── domain/
│   │   ├── errors/                           # DomainError, ValidationError, NotFoundError, ConflictError, UnauthorizedError
│   │   ├── value-objects/                    # Money, Currency, ThemeColor, TransactionCategory, Pagination
│   │   └── services/                         # ReferenceDatePolicy
│   ├── application/
│   │   └── ports/                            # UnitOfWork, Clock, UserSeederPort
│   ├── presentation/
│   │   ├── components/
│   │   │   ├── ui/                           # shadcn/ui primitives
│   │   │   └── layout/                       # Sidebar, BottomNav, NavIcon, PageHeader, NavigationProgressBar
│   │   └── lib/utils.ts                      # cn() class-merging helper
│   └── tests/
│       ├── domain/                           # Money, Currency, ThemeColor, ReferenceDatePolicy unit tests
│       └── fakes/                            # InMemoryUnitOfWork, FixedClock, FakeUserSeeder
│
└── features/                                 # DDD Bounded Contexts
    ├── identity/                             # Auth, Onboarding & Profile Settings Domain
    │   ├── domain/
    │   │   ├── entities/user.ts
    │   │   ├── value-objects/email.ts
    │   │   └── repositories/user.repository.ts
    │   ├── application/
    │   │   ├── ports/                        # AuthServicePort, SessionServicePort
    │   │   └── use-cases/                    # Register, Login, LoginDemo, Logout, GetUserProfile, UpdateProfile, UpdateCurrencyPreference, ChangePassword, ResetAccountData, DeleteAccount
    │   ├── infrastructure/
    │   │   ├── auth-adapter.ts               # Better Auth adapter
    │   │   ├── better-auth.config.ts         # Better Auth Drizzle configuration
    │   │   ├── mappers/user.mapper.ts
    │   │   └── drizzle-user.repository.ts
    │   ├── presentation/
    │   │   ├── actions/                      # auth.actions.ts, profile.actions.ts
    │   │   ├── schemas/                      # auth.schema.ts, profile.schema.ts
    │   │   └── components/                   # LoginForm, SignupForm, ProfileView, ProfileDetailsCard, CurrencyCard, SecurityCard, ResetDataDialog, DeleteAccountDialog
    │   └── tests/
    │       ├── domain/                       # User & Email invariant tests
    │       ├── application/                  # Auth, onboarding, profile, reset & delete use-case tests
    │       ├── infrastructure/               # UserRepository integration tests
    │       └── fakes/                        # InMemoryUserRepository, FakeAuthService
    │
    ├── balance/                              # Account Balance Domain
    │   ├── domain/
    │   │   ├── entities/account-balance.ts   # debit(), credit(), update(), apply/revert/replaceTransaction()
    │   │   ├── errors/insufficient-funds.error.ts
    │   │   └── repositories/account-balance.repository.ts
    │   ├── application/
    │   │   └── use-cases/                    # GetAccountBalance, UpdateAccountBalance
    │   ├── infrastructure/
    │   │   ├── mappers/account-balance.mapper.ts
    │   │   └── drizzle-account-balance.repository.ts
    │   ├── presentation/
    │   │   ├── actions/balance.actions.ts
    │   │   ├── schemas/balance.schema.ts
    │   │   └── components/                   # BalanceSummaryCards, EditBalanceDialog
    │   └── tests/
    │       ├── domain/                       # AccountBalance debit/credit/reconciliation/transaction-sync tests
    │       ├── application/                  # GetAccountBalance & UpdateAccountBalance use-case tests
    │       ├── infrastructure/               # Balance mapper & repo tests
    │       └── fakes/                        # InMemoryAccountBalanceRepository
    │
    ├── transactions/                         # Transactions & Statement Import Domain
    │   ├── domain/
    │   │   ├── entities/transaction.ts       # source, externalId provenance fields
    │   │   ├── value-objects/transaction-sort.ts
    │   │   ├── services/                     # csv-parser, csv-column-detector, pdf-statement-parser, transaction-categorizer, import-fingerprint
    │   │   └── repositories/transaction.repository.ts
    │   ├── application/
    │   │   ├── dtos/                         # transaction-list, transaction-mutation, statement-import
    │   │   ├── ports/pdf-text-extractor.port.ts
    │   │   └── use-cases/                    # ListTransactions, Create/Update/DeleteTransaction, ParsePdfStatement, ImportTransactions
    │   ├── infrastructure/
    │   │   ├── mappers/transaction.mapper.ts
    │   │   ├── unpdf-text-extractor.ts       # PdfTextExtractorPort implementation via unpdf
    │   │   └── drizzle-transaction.repository.ts
    │   ├── presentation/
    │   │   ├── actions/transaction.actions.ts
    │   │   ├── schemas/                      # transaction-query, transaction, import-statement
    │   │   └── components/                   # FilterBar, TransactionsTable, Pagination, TransactionFormDialog, DeleteTransactionDialog, AddTransactionButton, ImportStatementButton, ImportStatementDialog
    │   └── tests/
    │       ├── domain/                       # Transaction, sort, CSV/PDF parser, categorizer & fingerprint tests
    │       ├── application/                  # List, CRUD mutations & batch import use-case tests
    │       ├── infrastructure/               # TransactionRepository query & externalId dedup tests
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
    ├── engagement/                           # Onboarding, Reminders & Notifications Domain
    │   ├── domain/
    │   │   ├── entities/engagement-preferences.ts
    │   │   ├── services/                     # engagement-alert.service.ts, weekly-spending-report.service.ts
    │   │   └── repositories/engagement-preferences.repository.ts
    │   ├── application/
    │   │   └── use-cases/                    # GetEngagementSummary, UpdateEngagementPreferences, UpdateOnboardingStatus
    │   ├── infrastructure/
    │   │   └── drizzle-engagement-preferences.repository.ts
    │   ├── presentation/
    │   │   ├── actions/engagement.actions.ts
    │   │   ├── schemas/engagement.schema.ts
    │   │   └── components/                   # NotificationCenterButton, OnboardingGuideDialog, EngagementSettingsCard
    │   └── tests/                            # Domain alert/report tests & application use-case tests
    │
    └── overview/                             # Overview Read-Model Composition
        ├── application/
        │   └── use-cases/get-dashboard-overview.use-case.ts
        ├── presentation/
        │   └── components/                   # PotsWidget, BudgetsWidget, TransactionsWidget, BillsWidget
        └── tests/
            └── application/                  # Parallel aggregation & top-N slicing tests
```

> **Current Implementation Status:** All v1 bounded contexts (`shared`, `identity` including Google OAuth, `balance`, `transactions` including PDF/CSV import & pot sync, `budgets`, `pots` including pot-to-pot transfers, `recurring-bills`, `engagement`, `overview`) and PostgreSQL Drizzle migrations (`0000`–`0004`) are implemented and covered by colocated Vitest unit and PostgreSQL integration tests (54 test files, 285 tests).

---

## 6. Core Domain Rules & DDD Invariants

1. **Monetary Precision & Currency (`src/shared/domain/value-objects/{money,currency}.ts`)**
   - `Money` stores all monetary values as **integer cents** with immutable operations (`add`, `subtract`, `percentageOf`, `format({ showSign, currency })`) to eliminate floating-point drift.
   - `Currency` supports `ZAR` (default, symbol `R`), `USD` (`$`), `EUR` (`€`), and `GBP` (`£`); switching display currency updates formatting and input prefixes only, with no FX conversion.

2. **Reference Date & Financial Month Policy (`src/shared/domain/services/reference-date.ts`, `src/shared/domain/value-objects/financial-month.ts`)**
   - Starter sample data is generated dynamically spanning the **3 months leading up to `Clock.now()`** rather than hardcoded 2024 dates.
   - `FinancialMonth` computes period boundaries (`[startDate, endDate]`) anchored to each user's configurable `financialMonthStartDay` (`1..28`, default `1`) and supports previous/next month navigation across Overview, Transactions, Budgets, and Recurring Bills.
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

5. **Manual Balance Reconciliation & Atomic Transaction Synchronization (`src/features/balance/` + `src/features/transactions/`)**
   - **`UpdateAccountBalanceUseCase`**: Updates `current`, `income`, and `expenses` (all non-negative integer cents) via `AccountBalance.update()`.
   - **`Create/Update/DeleteTransactionUseCase`**: Execute inside `UnitOfWork`, calling `accountBalance.applyTransaction()`, `replaceTransaction()`, or `revertTransaction()` alongside transaction persistence so cash balance, income, and expenses stay atomically synchronized without permitting negative `current`.

6. **Bank Statement Import & Deduplication (`src/features/transactions/`)**
   - **Pure-Domain Parsers & Auto-Categorizer**: RFC-4180 CSV parser + header auto-detector, SA/international digital PDF line parser (fed by `PdfTextExtractorPort` / `UnpdfTextExtractor` supporting optional in-memory passwords), and deterministic merchant keyword categorizer across the 10 canonical categories.
   - **Idempotent Fingerprinting**: Computes format-agnostic `externalId` (`stmt:<SHA-256>` of date, normalized description, `amountCents`, and same-day occurrence index) backed by a PostgreSQL partial unique index on `(user_id, external_id) WHERE external_id IS NOT NULL`.
   - **`ImportTransactionsUseCase`**: Skips existing fingerprints, persists new rows with `source = 'csv_import' | 'pdf_import'` inside `UnitOfWork`, and applies the chosen balance reconciliation mode (`none`, `apply_delta`, or `set_statement_balance`).

7. **Budget Invariants & Spending Calculation (`src/features/budgets/domain/`)**
   - **`Budget` Aggregate**: `maximum > 0`, valid `TransactionCategory`, valid `ThemeColor`.
   - **`CreateBudgetUseCase`**: Checks `BudgetRepository.existsByCategory(userId, category)` and throws `DuplicateBudgetCategoryError` if a budget for that category already exists.
   - **`BudgetSpendingService`**: Sums the absolute value of negative transactions (`amountCents < 0`) in `budget.category` within `referenceDate`'s month, computes `remaining = max(0, maximum - spent)`, and selects the latest 3 category transactions across all months.
   - **UI Indicators**: Category and theme selects label already-assigned options as `"Already used"`.

8. **Transactions Query Rules (`src/features/transactions/domain/`)**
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
