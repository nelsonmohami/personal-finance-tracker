# Personal Finance Tracker — Product & Technical Specification

> **Document Purpose:** This specification defines the functional requirements, behavioral scenarios, domain invariants, data contracts, and UI/UX expectations for **Personal Finance Tracker**. It is structured by capability using normative requirements (`MUST` / `SHALL`) and `WHEN` / `THEN` scenarios so each capability section can be migrated directly into OpenSpec (`openspec/specs/<capability>/spec.md`) when formal spec-driven change tracking is initialized.
>
> For architectural layering, bounded contexts, and project layout, see [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## 1. Product Overview & Scope

### 1.1 Vision
Personal Finance Tracker is a full-stack personal finance web application that helps individuals monitor cash flow, stay within monthly category budgets, build dedicated savings pots, and track monthly recurring bills from a single responsive workspace.

### 1.2 In-Scope Capabilities
1. **Authentication, Onboarding, Profile & Preferences (`identity`)** — Account registration, login, demo-account exploration, route protection, per-user data isolation, user profile management (display name, avatar), configurable display currency (defaulting to `ZAR`), password security, account deletion, and automatic starter dataset seeding.
2. **Account Balance (`balance`)** — Tracking current available balance, total income, and total expenses, kept atomically consistent with savings pot transfers.
3. **Overview Dashboard (`overview`)** — Unified at-a-glance summary of balances, savings pots, category budgets, recent transactions, and recurring bills with deep links to detail pages.
4. **Transactions Ledger (`transactions`)** — Searchable, category-filterable, sortable, paginated transaction history synced with URL query parameters.
5. **Category Budgets (`budgets`)** — Monthly spending limits per category with donut chart breakdown, real-time spending/remaining calculations, and latest category transactions.
6. **Savings Pots (`pots`)** — Goal-based savings buckets with atomic balance transfers (add/withdraw), live progress previews, and automatic refund on deletion.
7. **Recurring Bills (`recurring-bills`)** — Deduplicated monthly bill ledger with Paid, Upcoming, and Due Soon tracking, search, and sorting.
8. **Design System, Navigation & Accessibility (`ui-shell`)** — Responsive desktop/tablet/mobile navigation, Figma design tokens, inline form validation, and keyboard-first accessibility.

### 1.3 Out-of-Scope Boundaries (v1)
- Automatic FX conversion or mixed-currency transactions within a single ledger (each user sets one account currency — defaulting to `ZAR` — and changing currency updates display formatting and input prefixes without converting stored minor-unit values).
- Direct bank/Open Banking API syncing (transactions are persisted in PostgreSQL and seeded on account creation).
- Shared/household multi-user ledgers (each account owns an isolated personal ledger).
- Manual transaction creation/editing UI (unless added in a future OpenSpec change).

---

## 2. Shared Domain Specifications (`shared`)

### 2.1 Monetary Precision, Currency & Formatting
- **Requirement:** All monetary values MUST be stored and calculated internally as **integer minor units (cents)** (e.g., `R125.50` → `12550`, `-R55.50` → `-5550`) via an immutable `Money` value object. Floating-point arithmetic MUST NOT be used for balance, budget, pot, or bill calculations.
- **Currency Value Object (`Currency`):**
  - Every user account has a configured ISO 4217 currency code stored as a `Currency` value object.
  - **Default Currency:** `ZAR` (South African Rand, symbol `R`).
  - **Initial Supported Currencies:**
    - `ZAR` — South African Rand (`R`) *(default)*
    - `USD` — US Dollar (`$`)
    - `EUR` — Euro (`€`)
    - `GBP` — British Pound (`£`)
  - Additional 2-decimal ISO 4217 currencies MAY be added to the supported currency catalog without changing storage schema.
- **Formatting Rules:**
  - Standard currency format uses the user's configured currency symbol with `,` thousands separators and 2 decimal places: `<symbol>X,XXX.XX` (e.g., for default `ZAR`: `R4,836.00`, `R0.00`).
  - Signed transaction amounts: positive amounts display `+<symbol>XX.XX` (e.g., `+R75.50`) in green (`--green`); negative amounts display `-<symbol>XX.XX` (e.g., `-R55.50`) in dark grey (`--grey-900`).
  - Monetary form inputs display the user's active currency symbol as an input prefix (e.g., `R`), accept non-negative decimal values up to 2 decimal places, and reject `NaN`, negative numbers, or values exceeding supported bounds.

### 2.2 Canonical Transaction Categories
The system MUST support the following 10 canonical categories:
1. `Entertainment`
2. `Bills`
3. `Groceries`
4. `Dining Out`
5. `Transportation`
6. `Personal Care`
7. `Education`
8. `Lifestyle`
9. `Shopping`
10. `General`

### 2.3 Canonical Theme Colors
Budgets and Pots select from the design system's 15 named theme colors defined in `src/app/globals.css`:

| Name | CSS Token | Hex |
| :--- | :--- | :--- |
| Green | `--green` | `#277c78` |
| Yellow | `--yellow` | `#f2cdac` |
| Cyan | `--cyan` | `#82c9d7` |
| Navy | `--navy` | `#626070` |
| Red | `--red` | `#c94736` |
| Purple | `--purple` | `#826cb0` |
| Pink | `--pink` | `#af81ba` |
| Turquoise | `--turquoise` | `#597c7c` |
| Brown | `--brown` | `#93674f` |
| Magenta | `--magenta` | `#934f6f` |
| Blue | `--blue` | `#3f82b2` |
| Navy Grey | `--navy-grey` | `#97a0ac` |
| Army Green | `--army-green` | `#7f9161` |
| Gold | `--gold` | `#cab361` |
| Orange | `--orange` | `#be6c49` |

- **Theme Selection UX:** When choosing a theme color for a Budget or Pot, themes already assigned to another entity of the same type MUST remain visible in the dropdown with an `"Already used"` indicator (and disabled or clearly marked to prevent accidental duplication within that entity type).

### 2.4 Reference Date Policy
- **Requirement:** Monthly budget spending and recurring bill due-status calculations MUST resolve the active reference date via `ReferenceDatePolicy.resolve(latestTransactionDate, now)`:
  - **WHEN** the user has at least one transaction, the reference date SHALL be the timestamp of the user's most recent transaction (for starter seeded accounts, `2024-08-19`).
  - **WHEN** the user has no transactions, the reference date SHALL fall back to the current clock (`now`).

### 2.5 Standard Domain Error Taxonomy
| Error Type | Semantics | Expected Presentation Handling |
| :--- | :--- | :--- |
| `ValidationError` | Invalid field format, missing required input, or out-of-range value | Inline field-level validation message |
| `NotFoundError` | Referenced entity does not exist or does not belong to the authenticated user | Graceful error toast / 404 handling |
| `ConflictError` | Uniqueness or state conflict (e.g., email already registered) | Inline form error |
| `DuplicateBudgetCategoryError` | User attempts to create a second budget for an existing category | Inline category field error |
| `InsufficientFundsError` | Pot deposit exceeds `accountBalance.current` | Inline amount field error showing available balance |
| `InsufficientPotFundsError` | Pot withdrawal exceeds `pot.total` | Inline amount field error showing available pot balance |
| `UnauthorizedError` | Missing or expired session | Redirect to `/login` |

---

## 3. Capability Specifications

### 3.1 Authentication, Onboarding & Preferences (`identity`)

#### Requirement: Account Registration with Automatic Seeding
The system SHALL allow new users to register at `/signup` with name, email, and password (and an optional preferred currency, defaulting to `ZAR`), and SHALL automatically provision their account with starter financial data (initial balance, transactions, budgets, and savings pots) inside a transactional workflow.

- **Scenario: Successful registration with default currency**
  - **WHEN** a visitor submits a valid name, unique email address, and password meeting minimum length (`>= 8` characters) without selecting a custom currency
  - **THEN** the system creates the user account with `currency = "ZAR"`, hashes the password, seeds starter balance, transactions, budgets, and pots scoped to that user, starts an authenticated session, and redirects to `/`.
- **Scenario: Duplicate email registration**
  - **WHEN** a visitor submits an email already associated with an existing account
  - **THEN** registration fails with a `ConflictError` and displays an inline error without leaking sensitive account details.
- **Scenario: Invalid registration input**
  - **WHEN** required fields are blank, email format is invalid, or password is shorter than 8 characters
  - **THEN** the form prevents submission and displays inline validation messages per invalid field.

#### Requirement: User Currency Preference
The system SHALL allow authenticated users to view and update their preferred display currency, defaulting to `ZAR` (South African Rand) for all new accounts and the demo account.

- **Scenario: Updating preferred currency**
  - **WHEN** an authenticated user selects a different supported currency (e.g., `USD`, `EUR`, or `GBP`) from their account preferences
  - **THEN** the new ISO 4217 currency code persists on their `User` record, affected dashboard routes revalidate, all monetary values and form input prefixes immediately render with the chosen currency symbol, and underlying integer minor-unit amounts remain unchanged (no FX conversion).
- **Scenario: Rejecting unsupported currency**
  - **WHEN** a request attempts to save an unknown or malformed currency code
  - **THEN** the system rejects the update with `ValidationError` and preserves the user's current currency preference.

#### Requirement: Account Login & Demo Access
The system SHALL authenticate existing users at `/login` via email/password and SHALL provide a one-click Demo Account option for immediate exploration.

- **Scenario: Valid login**
  - **WHEN** a user submits valid credentials on `/login`
  - **THEN** the system creates a session and redirects to `/`.
- **Scenario: Invalid credentials**
  - **WHEN** a user submits an unknown email or incorrect password
  - **THEN** the system rejects login and displays a generic invalid-credentials message.
- **Scenario: Demo login**
  - **WHEN** a visitor clicks the Demo Account action on `/login`
  - **THEN** the system authenticates into a pre-seeded demo account and redirects to `/`.

#### Requirement: Route Protection & Data Isolation
The system SHALL protect all dashboard routes (`/`, `/transactions`, `/budgets`, `/pots`, `/recurring-bills`, `/profile`) and all mutating Server Actions behind valid session verification, scoping every read and write query by the authenticated `userId`.

- **Scenario: Unauthenticated access to dashboard route**
  - **WHEN** an unauthenticated visitor navigates to any route in `(dashboard)`
  - **THEN** the system redirects them to `/login`.
- **Scenario: Authenticated access to auth route**
  - **WHEN** an authenticated user navigates to `/login` or `/signup`
  - **THEN** the system redirects them to `/`.
- **Scenario: Cross-user isolation**
  - **WHEN** an authenticated user attempts to read, update, or delete a budget or pot belonging to another user
  - **THEN** the system denies access (`NotFoundError`) and makes no state changes.

#### Requirement: User Profile Management (`/profile`)
The system SHALL provide an authenticated `/profile` page where users can view their account details (display name, read-only email, member-since date, avatar) and update their display name (`1..60` trimmed characters) and avatar preset/selection.

- **Scenario: Updating display name and avatar**
  - **WHEN** an authenticated user updates their display name or selects a different avatar preset on `/profile` and saves
  - **THEN** the changes persist on the `User` record, `/profile` and dashboard layout revalidate, and a confirmation toast is displayed.
- **Scenario: Invalid display name**
  - **WHEN** a user submits an empty display name or a name exceeding 60 characters
  - **THEN** the system rejects the update with `ValidationError` and displays an inline field error without modifying stored profile data.

#### Requirement: Password Security & Session Sign-Out
The system SHALL allow authenticated non-demo users to change their password on `/profile` by supplying their current password and a new password (`>= 8` characters) with confirmation, and SHALL allow signing out from `/profile`.

- **Scenario: Changing password with valid current password**
  - **WHEN** an authenticated non-demo user submits their correct current password and a valid matching new password (`>= 8` characters)
  - **THEN** the password hash updates via the auth provider, optional other-device sessions are revoked, and a success toast is shown.
- **Scenario: Incorrect current password**
  - **WHEN** a user submits an incorrect current password
  - **THEN** the system rejects the change and displays an inline error on the current password field.
- **Scenario: Demo account protection**
  - **WHEN** the authenticated user is the shared demo account (`demo@finance.app`)
  - **THEN** password changes and account deletion are disabled and rejected server-side with a clear notice so shared demo credentials remain intact.

#### Requirement: Permanent Account Deletion (Danger Zone)
The system SHALL allow authenticated non-demo users to permanently delete their account from `/profile` after explicit confirmation (typing their account email in a confirmation dialog), atomically cascading deletion across all user-owned records and clearing their session.

- **Scenario: Confirming permanent account deletion**
  - **WHEN** an authenticated non-demo user confirms deletion by matching their account email in the Delete Account dialog
  - **THEN** the system deletes the `User` record (cascading `sessions`, `accounts`, `account_balances`, `transactions`, `budgets`, and `pots`), clears the auth session, and redirects to `/login`.

---

### 3.2 Account Balance (`balance`)

#### Requirement: Balance Tracking & Non-Negative Debit Invariant
The system SHALL maintain an `AccountBalance` record per user containing `current`, `income`, and `expenses` (all in integer cents).

- **Scenario: Debit within available balance**
  - **WHEN** `accountBalance.debit(amount)` is called with `0 < amount <= current`
  - **THEN** `current` decreases by `amount`.
- **Scenario: Debit exceeding available balance**
  - **WHEN** `accountBalance.debit(amount)` is called with `amount > current`
  - **THEN** the domain entity throws `InsufficientFundsError` and leaves `current` unchanged.
- **Scenario: Credit to balance**
  - **WHEN** `accountBalance.credit(amount)` is called with `amount > 0`
  - **THEN** `current` increases by `amount`.

---

### 3.3 Overview Dashboard (`overview`)

#### Requirement: Parallel Aggregated Financial Summary
At `/`, the system SHALL compose read ports in parallel (`GetDashboardOverviewUseCase`) to display five coordinated dashboard sections:

1. **Balance Summary Cards**: Current Balance (highlighted dark card `--grey-900`), Income, and Expenses.
2. **Pots Widget**:
   - Displays total saved across all pots.
   - Displays up to **4** pots with color-coded left accent bars, pot name, and saved amount.
   - Includes a `"See Details"` link navigating to `/pots`.
3. **Transactions Widget**:
   - Displays the **latest 5** transactions ordered by date descending (avatar/initials, name, signed amount, formatted date).
   - Includes a `"View All"` link navigating to `/transactions`.
4. **Budgets Widget**:
   - Displays the Budgets donut chart (total spent vs. total limit for the active reference month).
   - Displays up to **4** budget category summaries with color accent bars and maximum amounts.
   - Includes a `"See Details"` link navigating to `/budgets`.
5. **Recurring Bills Widget**:
   - Displays summary rows for **Paid Bills**, **Total Upcoming**, and **Due Soon** with color-coded left borders and formatted totals.
   - Includes a `"See Details"` link navigating to `/recurring-bills`.

- **Scenario: Live reflection of mutations**
  - **WHEN** a user creates/updates/deletes a budget or pot, or transfers funds to/from a pot, and returns to `/`
  - **THEN** all affected Overview widgets immediately reflect the updated balances, totals, and lists.
- **Scenario: Empty state handling**
  - **WHEN** a user has no budgets, pots, or transactions
  - **THEN** the respective widget renders a clear empty state with zero-value totals in the user's active currency (e.g., `R0.00`) rather than failing or rendering broken charts.

---

### 3.4 Transactions Ledger (`transactions`)

#### Requirement: Paginated, Searchable, Filterable, Sortable Ledger
At `/transactions`, the system SHALL display the user's transactions paginated at a fixed **10 items per page** (`PAGE_SIZE = 10`) with search, category filtering, and sorting persisted in URL query parameters.

- **Supported Query Parameters:**
  - `search` (`string`, optional): Case-insensitive substring match against transaction vendor `name` (and formatted amount).
  - `category` (`string`, optional): `"All Transactions"` (default) or any of the 10 canonical categories.
  - `sort` (`enum`, optional, default `latest`):
    - `latest` — Date descending
    - `oldest` — Date ascending
    - `atoz` — Vendor name ascending (A → Z)
    - `ztoa` — Vendor name descending (Z → A)
    - `highest` — Monetary amount descending
    - `lowest` — Monetary amount ascending
  - `page` (`integer >= 1`, optional, default `1`): 1-based page index clamped to valid bounds.

- **Scenario: Filtering, searching, and sorting reset pagination**
  - **WHEN** a user is on `page=3` and updates `search`, `category`, or `sort`
  - **THEN** `page` resets to `1` and the URL query string updates accordingly.
- **Scenario: Category deep-linking from Budgets**
  - **WHEN** a user navigates to `/transactions?category=Dining%20Out`
  - **THEN** the category filter pre-selects `Dining Out` and only matching transactions are displayed.
- **Scenario: Pagination navigation**
  - **WHEN** total matching transactions exceed 10
  - **THEN** Previous/Next buttons and numbered page buttons allow navigating between pages, disabling Previous on page 1 and Next on the final page.
- **Scenario: No matching transactions**
  - **WHEN** search/category criteria match 0 transactions
  - **THEN** an informative empty state is shown with a prompt to adjust or clear filters.

---

### 3.5 Category Budgets (`budgets`)

#### Requirement: Category Budget CRUD & Spending Breakdown
At `/budgets`, the system SHALL provide a visual spending summary (donut chart + spending breakdown list) alongside individual category budget cards supporting full create, read, update, and delete operations.

- **Invariants:**
  - Each user MUST have at most **one** budget per `TransactionCategory`.
  - `maximum` MUST be strictly greater than `0` (`maximumCents > 0`).
  - `theme` MUST be a valid canonical `ThemeColor`.

- **Spending Calculation Rules (`BudgetSpendingService`):**
  - `spent` = sum of `abs(amountCents)` for transactions in `budget.category` where `amountCents < 0` and transaction `(year, month)` matches `referenceDate`'s `(year, month)`.
  - `remaining` = `max(0, maximumCents - spentCents)`.
  - Progress bar fill percentage = `min(100, (spentCents / maximumCents) * 100)`.
  - **Latest Spending List**: Each budget card displays the **latest 3 transactions** in that category across **all months** (ordered newest first), with a `"See All"` link to `/transactions?category=<url-encoded-category>`.

- **Scenario: Creating a budget**
  - **WHEN** a user opens "Add New Budget", selects an unused category, enters a valid maximum spend (`> 0`), selects a theme color, and submits
  - **THEN** the budget is persisted, the donut chart recalculates total spent vs. total limit, the new budget card appears, and Overview reflects the addition.
- **Scenario: Preventing duplicate category budgets**
  - **WHEN** a user attempts to create a budget for a category that already has a budget
  - **THEN** the system rejects the request with `DuplicateBudgetCategoryError` and displays an inline validation message (and the UI marks taken categories as `"Already used"`).
- **Scenario: Editing a budget**
  - **WHEN** a user edits a budget's category (to an unused category or keeping its own), maximum spend, or theme color
  - **THEN** the updated values persist and recalculate progress, remaining amount, and the donut chart.
- **Scenario: Deleting a budget**
  - **WHEN** a user confirms deletion in the Delete Budget confirmation modal
  - **THEN** the budget is removed from both `/budgets` and `/` (underlying transactions remain untouched).

---

### 3.6 Savings Pots (`pots`)

#### Requirement: Savings Pot CRUD
At `/pots`, the system SHALL allow users to create, view, edit, and delete savings pots.

- **Invariants:**
  - `name` is required, trimmed, and MUST be `1..30` characters (UI displays a live remaining character counter, e.g., `"X characters left"`).
  - `target` MUST be strictly greater than `0` (`targetCents > 0`).
  - `total` MUST be non-negative (`totalCents >= 0`); new pots start at `total = 0` (e.g., `R0.00`).
  - `theme` MUST be a valid canonical `ThemeColor`.

#### Requirement: Atomic Deposit & Withdrawal Transfers with Live Preview
Adding money to or withdrawing money from a pot MUST update both `Pot.total` and `AccountBalance.current` atomically inside a `UnitOfWork` transaction.

- **Scenario: Adding money to a pot**
  - **WHEN** a user opens "Add to '<Pot Name>'" and enters an amount `A` where `0 < A <= accountBalance.current`
  - **THEN** before submission the modal previews the projected new saved total, new percentage (`min(100%, (total + A) / target)`), and a two-tone progress bar (existing saved segment + green addition segment);
  - **AND** upon confirmation, `accountBalance.current` decreases by `A` and `pot.total` increases by `A` atomically.
- **Scenario: Deposit exceeding current balance**
  - **WHEN** a user attempts to add an amount greater than `accountBalance.current`
  - **THEN** submission is blocked / rejected with `InsufficientFundsError` and an inline error message.
- **Scenario: Withdrawing money from a pot**
  - **WHEN** a user opens "Withdraw from '<Pot Name>'" and enters an amount `W` where `0 < W <= pot.total`
  - **THEN** before submission the modal previews the projected new saved total, new percentage, and a two-tone progress bar (remaining saved segment + red withdrawal segment);
  - **AND** upon confirmation, `pot.total` decreases by `W` and `accountBalance.current` increases by `W` atomically.
- **Scenario: Withdrawal exceeding pot balance**
  - **WHEN** a user attempts to withdraw an amount greater than `pot.total`
  - **THEN** submission is blocked / rejected with `InsufficientPotFundsError` and an inline error message.

#### Requirement: Refund on Pot Deletion
- **Scenario: Deleting a pot with saved funds**
  - **WHEN** a user confirms deletion of a pot holding `pot.total > 0`
  - **THEN** within a single `UnitOfWork` transaction, `pot.total` is credited back to `accountBalance.current` and the pot is deleted.

---

### 3.7 Recurring Bills (`recurring-bills`)

#### Requirement: Deduplicated Monthly Bill Projection & Status Classification
At `/recurring-bills`, the system SHALL derive recurring bills from the user's transactions where `recurring === true`, deduplicated to **one bill per vendor `name`** using the latest occurrence to determine its current `amount` and monthly due day `dueDay` (day of month `1..31`).

- **Status Classification (relative to `referenceDay = dayOfMonth(referenceDate)`):**
  - **Paid**: `dueDay <= referenceDay` (rendered with a green check indicator).
  - **Due Soon**: `referenceDay < dueDay <= referenceDay + 5` (rendered with a red alert indicator and red amount text).
  - **Upcoming**: `dueDay > referenceDay` (note: **Total Upcoming** summary count & amount INCLUDES *Due Soon* bills).

- **Summary Panel:**
  - **Total Bills** card (dark card `--grey-900`): sum of all deduplicated recurring bill amounts.
  - **Summary** card: displays count and monetary sum for **Paid Bills**, **Total Upcoming**, and **Due Soon** (highlighted in `--red`).

- **Search & Sort (synced to URL query parameters):**
  - `search`: Case-insensitive substring match by vendor `name`.
  - `sort` (default `latest`):
    - `latest` — `dueDay` ascending (earliest day in the month first, e.g., Monthly - 1st → 31st)
    - `oldest` — `dueDay` descending (latest day in the month first)
    - `atoz` — Vendor name A → Z
    - `ztoa` — Vendor name Z → A
    - `highest` — Bill amount descending
    - `lowest` — Bill amount ascending

- **Scenario: Deduplicating multiple months of the same recurring bill**
  - **WHEN** a user has 3 historical recurring transactions for `"Spark Electric Solutions"` on June 2, July 2, and August 2
  - **THEN** `/recurring-bills` renders a single row for `"Spark Electric Solutions"` displaying `Monthly - 2nd` and the August 2 amount.
- **Scenario: 5-day Due Soon boundary**
  - **WHEN** `referenceDay` is `19` and bills are due on days `19`, `20`, `24`, and `25`
  - **THEN** day `19` is **Paid**, days `20` and `24` are **Due Soon** (and counted in **Total Upcoming**), and day `25` is **Upcoming** (not Due Soon).

---

## 4. Data Model & Persistence Contract

All monetary columns store **integer cents**. Every user-owned table scopes records by `userId` with cascading cleanup on user deletion.

| Entity | Key Fields | Constraints & Indexes |
| :--- | :--- | :--- |
| **`User`** | `id` (PK), `name`, `email`, `passwordHash`, `currency` (default `'ZAR'`), `createdAt`, `updatedAt` | `UNIQUE(email)`, `CHECK(currency IN ('ZAR', 'USD', 'EUR', 'GBP'))` |
| **`AccountBalance`** | `id` (PK), `userId` (FK → `User`), `currentCents`, `incomeCents`, `expensesCents`, `updatedAt` | `UNIQUE(userId)`, `CHECK(currentCents >= 0)` |
| **`Transaction`** | `id` (PK), `userId` (FK → `User`), `avatar`, `name`, `category`, `date`, `amountCents`, `recurring`, `createdAt` | `INDEX(userId, date DESC)`, `INDEX(userId, category, date DESC)`, `INDEX(userId, recurring)` |
| **`Budget`** | `id` (PK), `userId` (FK → `User`), `category`, `maximumCents`, `theme`, `createdAt`, `updatedAt` | `UNIQUE(userId, category)`, `CHECK(maximumCents > 0)` |
| **`Pot`** | `id` (PK), `userId` (FK → `User`), `name` (max 30), `targetCents`, `totalCents`, `theme`, `createdAt`, `updatedAt` | `INDEX(userId)`, `CHECK(targetCents > 0)`, `CHECK(totalCents >= 0)` |

---

## 5. UI, Navigation, Accessibility & Non-Functional Requirements

### 5.1 Responsive Layout & Navigation (`ui-shell`)
- **Desktop (`>= 1024px` / `lg`)**: Sticky left `Sidebar` (`300px` expanded, `88px` minimized via toggle button with `aria-expanded`) on `--grey-900` background, active item styled with `--beige-100` fill and `--green` left border, with a **Profile** (`/profile`) link and Logout action in the sidebar footer.
- **Tablet (`768px–1023px` / `md`)**: Fixed bottom navigation bar (`74px` height) displaying icons and text labels for the 5 primary routes plus **Profile** (`/profile`).
- **Mobile (`< 768px`)**: Fixed bottom navigation bar (`52px` height) displaying icons with `sr-only` labels for the 5 primary routes plus **Profile** (`/profile`, where Logout is also accessible).
- **Content Container**: Centered max-width `1440px` over `--beige-100` canvas with `--white` rounded cards (`rounded-xl`).

### 5.2 Accessibility & Validation
- **Keyboard Navigation**: Every interactive control (links, sidebar minimize toggle, modals, dropdowns, pagination buttons, forms) MUST be fully operable via keyboard alone with visible focus rings (`focus-visible:ring-2`).
- **Semantic Markup & ARIA**: Landmarks (`<aside>`, `<nav>`, `<main>`, `<header>`), active route `aria-current="page"`, accessible dialog focus trapping and `Escape` dismissal via Radix primitives.
- **Form Validation**: All forms MUST display inline error messages near the offending field whenever required inputs are missing or violate domain constraints.

### 5.3 Consistency & Performance
- **Transactional Integrity**: Multi-aggregate mutations (`DepositToPot`, `WithdrawFromPot`, `DeletePot`, `RegisterUser` + seeding) MUST execute atomically via `UnitOfWork` so partial updates never persist.
- **Cache Freshness**: Server Actions MUST revalidate affected Next.js routes/paths (`revalidatePath`) so navigating between `/budgets`, `/pots`, and `/` never displays stale data.

---

## 6. Current Implementation Status

| Capability / Area | Status | Notes |
| :--- | :--- | :--- |
| Design System & Figma Tokens (`src/app/globals.css`, `shadcn/ui`) | **Implemented** | Public Sans typography, text presets 1–5, color/spacing/radius tokens, `sonner` toasts, pointer cursor config |
| Responsive Dashboard Shell (`Sidebar`, `BottomNav`, `PageHeader`, `NavigationProgressBar`) | **Implemented** | Desktop collapsible sidebar, tablet/mobile bottom nav, active route styling, top navigation progress bar |
| Shared Domain Kernel (`Money`, `Currency`, `ThemeColor`, `TransactionCategory`, `Pagination`, `ReferenceDatePolicy`) | **Implemented** | Pure TypeScript value objects, policy, and domain error taxonomy |
| Persistence & Auth (`PostgreSQL`, Drizzle ORM, `identity`, starter seeder) | **Implemented** | Better Auth + Drizzle repositories + `UnitOfWork` + starter dataset seeding |
| Core Feature Modules (`balance`, `transactions`, `recurring-bills`, `pots`, `budgets`, `overview`) | **Implemented** | Full Clean Architecture / DDD modules with unit & PostgreSQL integration tests |
| User Profile & Settings (`/profile`) | **Proposed** | Tracked via OpenSpec change `user-profile-settings` |
