# Personal Finance Tracker — Product & Technical Specification

> **Document Purpose:** This specification defines the functional requirements, behavioral scenarios, domain invariants, data contracts, and UI/UX expectations for **Personal Finance Tracker**. It is structured by capability using normative requirements (`MUST` / `SHALL`) and `WHEN` / `THEN` scenarios so each capability section can be migrated directly into OpenSpec (`openspec/specs/<capability>/spec.md`) when formal spec-driven change tracking is initialized.
>
> For architectural layering, bounded contexts, and project layout, see [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## 1. Product Overview & Scope

### 1.1 Vision
Personal Finance Tracker is a full-stack personal finance web application that helps individuals monitor cash flow, stay within monthly category budgets, build dedicated savings pots, and track monthly recurring bills from a single responsive workspace.

### 1.2 In-Scope Capabilities
1. **Authentication, Onboarding, Profile & Preferences (`identity`)** — Email/password and **Google OAuth** registration/login, clean-slate onboarding with optional starting balance and opt-in dynamic starter dataset seeding (3 months back from current date), pre-seeded demo-account exploration, skippable **onboarding guide**, route protection, per-user data isolation, user profile management (display name, avatar), configurable display currency (defaulting to `ZAR`), configurable **financial month start day**, reminder/notification preferences, password security, financial data reset, and permanent account deletion.
2. **Account Balance (`balance`)** — Tracking and manually reconciling current available balance, total income, and total expenses, kept atomically consistent with manual/imported transactions and savings pot transfers.
3. **Overview Dashboard (`overview`)** — Unified at-a-glance summary of balances (with quick balance editing), savings pots, category budgets, recent transactions, and recurring bills with active financial month context, historical month navigation, interactive 6-step spotlight onboarding tour, and deep links to detail pages.
4. **Transactions Ledger & Statement Import (`transactions`)** — Searchable, category-filterable, sortable, paginated transaction history synced with URL query parameters, active/previous financial month visibility, full manual transaction CRUD (create/edit/delete with atomic balance sync), automatic transaction recording for pot transfers, `Pots` category sync from linked bank/statements with quick Yes/No confirmation and duplicate prevention, and guided PDF/CSV bank statement import (including password-protected PDFs, CSV column mapping, keyword auto-categorization, duplicate-safe fingerprinting, and balance reconciliation).
5. **Category Budgets (`budgets`)** — Monthly spending limits per category scoped to the user's active or selected previous financial month, with donut chart breakdown, real-time spending/remaining calculations, and latest category transactions.
6. **Savings Pots (`pots`)** — Goal-based savings buckets with atomic balance transfers (add/withdraw/pot-to-pot), automatic transaction recording, live progress previews, and automatic refund on deletion.
7. **Recurring Bills (`recurring-bills`)** — Deduplicated monthly bill ledger with Paid, Upcoming, and Due Soon tracking across the current and previous financial months, search, and sorting.
8. **User Engagement, Reminders & Notifications (`engagement`)** — Optional/skippable onboarding guide, user-configurable reminders (bills due soon, add to pot, uncategorized transactions), and notifications (budget overspending, uncategorized transactions, weekly spending report).
9. **Design System, Navigation & Accessibility (`ui-shell`)** — Responsive desktop/tablet/mobile navigation, Figma design tokens, inline form validation, and keyboard-first accessibility.

### 1.3 Out-of-Scope Boundaries (v1)
- Automatic FX conversion or mixed-currency transactions within a single ledger (each user sets one account currency — defaulting to `ZAR` — and changing currency updates display formatting and input prefixes without converting stored minor-unit values).
- Direct bank/Open Banking API syncing (deferred to v2; v1 supports manual entry plus digitally generated `.pdf` and `.csv` bank statement imports, and the `transactions` schema prepares `source = 'bank_sync'` and `external_id` for future bank sync).
- Scanned/image-only PDF statements (not planned), OFX/QIF statement formats, and saved per-bank custom column mapping templates.
- AI-powered weekly spending insights and coaching (planned for v3).
- Shared/household multi-user ledgers (each account owns an isolated personal ledger).
- Overdraft / negative cash balances (`account_balances.current_cents >= 0` remains enforced).

> See [Section 7: Release Roadmap (v1, v2 & v3)](#7-release-roadmap-v1-v2--v3) for the full breakdown of v1 deliverables, v1 touchups, v2 scope, and v3 plans.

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
The system MUST support the following canonical categories:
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
11. `Pots` *(v1 touchup — used for pot transfers and bank/statement pot-sync transactions)*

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

### 2.4 Reference Date & Financial Month Policy
- **Requirement:** Monthly budget spending, income/expense summaries, and recurring bill due-status calculations MUST resolve the active reference date via `ReferenceDatePolicy.resolve(latestTransactionDate, now)` and respect the user's configured **financial month start day** (`1..28`, defaulting to `1`, configurable in `/profile` settings):
  - **WHEN** the user has at least one transaction, the default reference date SHALL be the timestamp of the user's most recent transaction (or the current financial month when browsing live/dynamic data).
  - **WHEN** the user has no transactions, the reference date SHALL fall back to the current clock (`now`).
  - **Dynamic Starter Seeding (v1 touchup):** Sample starter datasets SHALL generate transaction timestamps dynamically spanning the **3 months leading up to the current date** (`Clock.now()`) rather than hardcoded 2024 dates.
  - **Historical Month Visibility (v1 touchup):** Overview, Transactions, Budgets, and Recurring Bills SHALL display the active financial month range (e.g., `25 Dec – 24 Jan` or `Jan 2027`) and allow switching to previous financial months to inspect historical income, category budgets, and recurring bills.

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

#### Requirement: Clean-Slate Registration with Opt-In Sample Data
The system SHALL allow new users to register at `/signup` with name, email, and password (plus an optional preferred currency defaulting to `ZAR`), and SHALL provision newly registered accounts with a **clean financial slate by default** (zero transactions, budgets, and pots, and an optional user-specified starting balance defaulting to `0.00`), while offering an opt-in **"Start with sample data"** option to seed starter financial data inside a transactional workflow.

- **Scenario: Registering with a clean slate and starting balance**
  - **WHEN** a visitor completes `/signup` without enabling sample data and enters a valid non-negative starting balance (e.g., `2500.00`)
  - **THEN** the system creates the user account with `currency = "ZAR"` (or selected currency), hashes the password, initializes `accountBalances` with `currentCents = 250000`, `incomeCents = 0`, `expensesCents = 0` inside `UnitOfWork`, creates no starter transactions/budgets/pots, starts an authenticated session, and redirects to `/`.
- **Scenario: Registering with a clean slate and omitted starting balance**
  - **WHEN** a visitor completes `/signup` without enabling sample data and leaves the starting balance blank
  - **THEN** the system initializes `accountBalances` with `currentCents = 0`, `incomeCents = 0`, `expensesCents = 0` inside `UnitOfWork`.
- **Scenario: Registering with sample starter data opted in**
  - **WHEN** a visitor completes `/signup` with the **"Start with sample data"** option enabled
  - **THEN** the system seeds starter balance (`current = 483600`, `income = 381425`, `expenses = 170050` cents), transactions (dynamically anchored to the 3 months leading up to `Clock.now()`), category budgets, and savings pots scoped to that user inside `UnitOfWork`.
- **Scenario: Duplicate email registration**
  - **WHEN** a visitor submits an email already associated with an existing account
  - **THEN** registration fails with a `ConflictError` and displays an inline error without leaking sensitive account details.
- **Scenario: Invalid registration input**
  - **WHEN** required fields are blank, email format is invalid, password is shorter than 8 characters, or starting balance is negative/malformed
  - **THEN** the form prevents submission and displays inline validation messages per invalid field.

#### Requirement: User Currency Preference
The system SHALL allow authenticated users to view and update their preferred display currency, defaulting to `ZAR` (South African Rand) for all new accounts and the demo account.

- **Scenario: Updating preferred currency**
  - **WHEN** an authenticated user selects a different supported currency (e.g., `USD`, `EUR`, or `GBP`) from their account preferences
  - **THEN** the new ISO 4217 currency code persists on their `User` record, affected dashboard routes revalidate, all monetary values and form input prefixes immediately render with the chosen currency symbol, and underlying integer minor-unit amounts remain unchanged (no FX conversion).
- **Scenario: Rejecting unsupported currency**
  - **WHEN** a request attempts to save an unknown or malformed currency code
  - **THEN** the system rejects the update with `ValidationError` and preserves the user's current currency preference.

#### Requirement: Account Login, Google OAuth & Demo Access
The system SHALL authenticate existing users at `/login` via email/password, SHALL support **Google OAuth** (`Continue with Google`) on `/login` and `/signup` whenever `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are configured (with trusted email account linking and idempotent zero-balance provisioning for first-time OAuth users), and SHALL provide a one-click Demo Account option for immediate exploration.

- **Scenario: Valid login**
  - **WHEN** a user submits valid credentials on `/login`
  - **THEN** the system creates a session and redirects to `/`.
- **Scenario: Google OAuth sign-in and first-time provisioning**
  - **WHEN** a user completes Google OAuth on `/login` or `/signup`
  - **THEN** the system links an existing account with the same verified email or creates a new user with an idempotently initialized `0`-cent `account_balances` row, starts a session, and redirects to `/`; if the user has no credential password, Profile → Security displays a Google-managed sign-in notice instead of the password-change form.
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

#### Requirement: Financial Data Reset on Profile
The system SHALL allow authenticated non-demo users to reset their financial data from `/profile` after explicit confirmation, removing all transactions, budgets, and savings pots and resetting `accountBalances` (`current`, `income`, `expenses`) to `0` without deleting their user account or session.

- **Scenario: Confirming financial data reset**
  - **WHEN** an authenticated non-demo user confirms the Reset Financial Data dialog on `/profile`
  - **THEN** the system atomically deletes all `transactions`, `budgets`, and `pots` owned by that user, sets `accountBalances` (`current`, `income`, `expenses`) to `0` inside `UnitOfWork`, revalidates all dashboard routes, and shows a confirmation toast.
- **Scenario: Demo account reset protection**
  - **WHEN** the authenticated user is the shared demo account (`demo@finance.app`)
  - **THEN** the Reset Financial Data action is disabled in the UI and rejected server-side so shared demo data remains intact.

#### Requirement: Permanent Account Deletion (Danger Zone)
The system SHALL allow authenticated non-demo users to permanently delete their account from `/profile` after explicit confirmation (typing their account email in a confirmation dialog), atomically cascading deletion across all user-owned records and clearing their session.

- **Scenario: Confirming permanent account deletion**
  - **WHEN** an authenticated non-demo user confirms deletion by matching their account email in the Delete Account dialog
  - **THEN** the system deletes the `User` record (cascading `sessions`, `accounts`, `account_balances`, `transactions`, `budgets`, and `pots`), clears the auth session, and redirects to `/login`.

---

### 3.2 Account Balance (`balance`)

#### Requirement: Balance Tracking & Non-Negative Debit Invariant
The system SHALL maintain an `AccountBalance` record per user containing `current`, `income`, and `expenses` (all stored as non-negative integer cents).

- **Scenario: Debit within available balance**
  - **WHEN** `accountBalance.debit(amount)` is called with `0 < amount <= current`
  - **THEN** `current` decreases by `amount`.
- **Scenario: Debit exceeding available balance**
  - **WHEN** `accountBalance.debit(amount)` is called with `amount > current`
  - **THEN** the domain entity throws `InsufficientFundsError` and leaves `current` unchanged.
- **Scenario: Credit to balance**
  - **WHEN** `accountBalance.credit(amount)` is called with `amount > 0`
  - **THEN** `current` increases by `amount`.

#### Requirement: Manual Account Balance Reconciliation
The system SHALL allow authenticated users to update their account's `current`, `income`, and `expenses` amounts (stored as non-negative integer minor units) from the Current Balance card on the Overview dashboard (`/`).

- **Scenario: Updating account balance with valid non-negative amounts**
  - **WHEN** an authenticated user submits valid non-negative decimal amounts for `current`, `income`, and `expenses`
  - **THEN** the system persists the updated values in integer cents, updates `updatedAt`, revalidates `/` and `/pots`, and displays the updated formatted totals in the user's preferred currency.
- **Scenario: Rejecting negative or malformed balance amounts**
  - **WHEN** a user submits a negative value, blank value, or value with more than 2 decimal places for `current`, `income`, or `expenses`
  - **THEN** the system rejects the update with a validation error targeting the invalid field(s) and leaves stored balance values unchanged.

#### Requirement: Atomic Balance Synchronization for Transactions
The system SHALL keep `current`, `income`, and `expenses` synchronized with transaction creation (`applyTransaction`), edits (`replaceTransaction`), and deletions (`revertTransaction`) while upholding the non-negative cash balance invariant.

- **Scenario: Applying an income transaction to balance**
  - **WHEN** a positive-amount (income) transaction is applied to the user's account balance
  - **THEN** `current` and `income` each increase by the transaction amount and `expenses` remains unchanged.
- **Scenario: Applying an expense transaction within available balance**
  - **WHEN** a negative-amount (expense) transaction whose absolute amount is less than or equal to `current` is applied to the user's account balance
  - **THEN** `current` decreases by the absolute amount, `expenses` increases by the absolute amount, and `income` remains unchanged.
- **Scenario: Rejecting an expense transaction exceeding available balance**
  - **WHEN** an expense transaction's absolute amount exceeds `current`
  - **THEN** the operation fails with `InsufficientFundsError` containing available and requested amounts in cents, and no balance or transaction changes are persisted.
- **Scenario: Reverting a deleted transaction from balance**
  - **WHEN** a previously recorded transaction is deleted
  - **THEN** deleting an expense increases `current` and decreases `expenses` (clamped at zero), and deleting an income decreases `current` and `income` (clamped at zero).
- **Scenario: Replacing an edited transaction amount on balance**
  - **WHEN** a transaction's amount or type (income vs. expense) is edited
  - **THEN** the net delta is applied atomically to `current`, `income`, and `expenses`, rejecting the edit with `InsufficientFundsError` without mutating state if the resulting `current` would be negative.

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

#### Requirement: Manual Transaction Creation, Editing & Deletion
The system SHALL allow authenticated users to create new income or expense transactions from `/transactions` (via `+ Add Transaction`), and to edit or delete their own transactions from `/transactions`, keeping `AccountBalance` atomically synchronized inside `UnitOfWork`, preserving same-day timestamp ordering (`createdAt` tie-breaking), and scoping all mutations strictly by `userId`.

- **Invariants:**
  - `name` is required, trimmed, and MUST be `1..80` characters.
  - `category` MUST be one of the 11 canonical categories (including `Pots`).
  - `amount` MUST be a strictly positive decimal (up to 2 decimal places), stored as negative integer cents for `expense` and positive integer cents for `income`.
  - `date` MUST be a valid calendar date; `recurring` is a boolean flag.
- **Scenario: Creating an expense or income transaction**
  - **WHEN** an authenticated user submits a valid expense (within `accountBalance.current`) or income transaction
  - **THEN** the system persists the transaction with `source = 'manual'`, atomically updates `accountBalances` inside `UnitOfWork`, and revalidates `/`, `/transactions`, `/budgets`, and `/recurring-bills`.
- **Scenario: Creating a recurring transaction**
  - **WHEN** an authenticated user marks a new transaction as recurring
  - **THEN** the persisted transaction has `recurring = true` and appears in `/recurring-bills` and the Overview recurring bills summary according to `ReferenceDatePolicy`.
- **Scenario: Updating a transaction and synchronizing balance**
  - **WHEN** an authenticated user edits a transaction they own (name, category, type, amount, date, or recurring flag)
  - **THEN** the system atomically updates the transaction and applies the net balance delta inside `UnitOfWork`, revalidating `/`, `/transactions`, `/budgets`, and `/recurring-bills`.
- **Scenario: Deleting a transaction**
  - **WHEN** an authenticated user confirms deletion of a transaction they own
  - **THEN** the system atomically deletes the transaction and reverts its impact on `accountBalances` inside `UnitOfWork`, revalidating `/`, `/transactions`, `/budgets`, and `/recurring-bills`.
- **Scenario: Cross-user isolation**
  - **WHEN** an authenticated user attempts to edit or delete a transaction that does not exist or belongs to another user
  - **THEN** the system rejects the request with `NotFoundError` and makes no changes.

#### Requirement: Bank Statement Import (PDF & CSV)
At `/transactions`, the system SHALL provide a multi-step **Import Statement** workflow supporting both digitally generated `.pdf` statements (including password-protected South African and international bank PDFs) and RFC-4180 `.csv` statements, with auto-categorization, duplicate-safe batch import, and configurable balance reconciliation.

- **CSV Parsing & Column Mapping:**
  - Client-side RFC-4180 parsing (quoted fields, commas inside quotes, CRLF/LF, signed amounts or separate Debit/Credit columns, optional running Balance, `YYYY-MM-DD`, `YYYY/MM/DD`, `DD/MM/YYYY` dates).
  - Auto-detects common bank column headers and allows adjusting column mappings before review; enforces a **5 MB** file size limit and **1,000-row** cap.
- **PDF Text Extraction & Parsing:**
  - Server-side text extraction via `PdfTextExtractorPort` (`unpdf`), accepting optional in-memory passwords for encrypted bank PDFs (never stored), enforcing a **10 MB** file size limit and **1,000-row** cap, and rejecting scanned/image-only PDFs with no extractable text.
  - Parses South African and international statement lines (`DD/MM/YYYY`, `YYYY-MM-DD`, `DD MMM YYYY`, or `DD MMM` with inferred statement year, `Cr`/`Dr` suffixes, signed amounts, and trailing running balances) while filtering headers, footers, page numbers, and summary lines.
- **Automatic Categorization & Review:**
  - Suggests one of the 10 canonical categories via deterministic merchant keyword matching (including South African & international merchants, falling back to `General`).
  - Review step allows per-row overrides for description, amount, category, recurring flag, and include/exclude selection before confirming import.
- **Duplicate-Safe Batch Import & Balance Reconciliation:**
  - Computes a format-agnostic deterministic per-row fingerprint (`stmt:<SHA-256>` of date, normalized description, `amountCents`, and per-day occurrence index) stored in `external_id`.
  - Skips rows whose `external_id` already exists for the user, persists new rows atomically inside `UnitOfWork` with `source = 'csv_import'` or `'pdf_import'`, and reports `importedCount` and `skippedCount`.
  - Supports three balance reconciliation modes:
    1. **`none`** (default): Leave `accountBalances` unchanged.
    2. **`apply_delta`**: Atomically update `income`, `expenses`, and `current` (clamped at `>= 0`) from newly imported rows.
    3. **`set_statement_balance`**: Atomically set `current` to the latest non-negative statement running balance while incrementing `income` and `expenses` by newly imported rows.

- **Scenario: Unlocking a password-protected bank statement PDF**
  - **WHEN** a user uploads an encrypted `.pdf` statement without a password
  - **THEN** the UI prompts for the PDF password inline; supplying the correct password extracts and parses rows in memory without persisting the password, while an incorrect password displays an inline error for retry.
- **Scenario: Re-importing an overlapping statement across PDF or CSV**
  - **WHEN** a user imports a statement containing rows already imported previously (even from the other format)
  - **THEN** matching `external_id` fingerprints are skipped, only new rows are persisted, and the summary toast reports both `importedCount` and `skippedCount`.
- **Scenario: Preserving identical same-day transactions within one statement**
  - **WHEN** a single statement contains two rows with the same date, description, and amount
  - **THEN** each row receives a distinct occurrence index in its fingerprint so both are imported, while re-uploading the same statement skips both.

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

#### Requirement: Refund on Pot Deletion & Pot-to-Pot Transfers
- **Scenario: Deleting a pot with saved funds**
  - **WHEN** a user confirms deletion of a pot holding `pot.total > 0`
  - **THEN** within a single `UnitOfWork` transaction, `pot.total` is credited back to `accountBalance.current` and the pot is deleted.
- **Scenario: Transferring money between pots & recording ledger transactions**
  - **WHEN** a user transfers an amount `T` from Pot A to Pot B (or deposits/withdraws on a pot)
  - **THEN** the pot balance changes and a corresponding `"Pots"` ledger transaction execute atomically inside `UnitOfWork` (leaving `accountBalance.current` unchanged for pot-to-pot transfers).

---

### 3.8 User Engagement, Onboarding Guide, Reminders & Notifications (`engagement`)

#### Requirement: Interactive Spotlight Onboarding Guide & In-App Alerts
The system SHALL provide an optional, skippable 6-step spotlight onboarding tour on `/` pointing to live UI elements (replayable from `/profile`), and an in-app **Alerts** panel (accessible from the desktop `Sidebar` and sticky `MobileTopBar`) displaying user-configurable reminders (bills due soon, add to pot, uncategorized transactions), notifications (budget overspending at 80%+ / over limit, uncategorized transaction summaries), and a 7-day weekly spending report.

- **Scenario: Managing notification settings from Alerts**
  - **WHEN** a user clicks "Manage notification settings" inside the Alerts dialog
  - **THEN** the app navigates to `/profile#notification-settings`, smoothly scrolls to the Reminders & Notifications card, and briefly highlights it.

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
| **`User`** (`users`) | `id` (PK), `name`, `email`, `emailVerified`, `image`, `currency` (default `'ZAR'`), `financialMonthStartDay` (default `1`), `createdAt`, `updatedAt` | `UNIQUE(email)`, `CHECK(currency IN ('ZAR', 'USD', 'EUR', 'GBP'))`, `CHECK(financialMonthStartDay BETWEEN 1 AND 28)` *(Better Auth also maintains `sessions`, `accounts`, and `verifications` tables with `ON DELETE CASCADE`)* |
| **`AccountBalance`** (`account_balances`) | `id` (PK), `userId` (FK → `users`), `currentCents`, `incomeCents`, `expensesCents`, `updatedAt` | `UNIQUE(userId)`, `CHECK(currentCents >= 0)`, `CHECK(incomeCents >= 0)`, `CHECK(expensesCents >= 0)` |
| **`Transaction`** (`transactions`) | `id` (PK), `userId` (FK → `users`), `avatar`, `name`, `category`, `date`, `amountCents`, `recurring`, `source` (default `'manual'`), `externalId` (nullable), `createdAt` | `CHECK(category IN (..., 'Pots'))`, `CHECK(source IN ('manual', 'csv_import', 'pdf_import', 'bank_sync'))`, `INDEX(userId, date DESC)`, `INDEX(userId, category, date DESC)`, `INDEX(userId, recurring)`, `UNIQUE(userId, externalId) WHERE externalId IS NOT NULL` |
| **`Budget`** (`budgets`) | `id` (PK), `userId` (FK → `users`), `category`, `maximumCents`, `theme`, `createdAt`, `updatedAt` | `UNIQUE(userId, category)`, `CHECK(category IN (..., 'Pots'))`, `CHECK(maximumCents > 0)` |
| **`Pot`** (`pots`) | `id` (PK), `userId` (FK → `users`), `name` (max 30), `targetCents`, `totalCents` (default `0`), `theme`, `createdAt`, `updatedAt` | `INDEX(userId)`, `CHECK(char_length(btrim(name)) BETWEEN 1 AND 30)`, `CHECK(targetCents > 0)`, `CHECK(totalCents >= 0)` |
| **`UserEngagementPreferences`** (`user_engagement_preferences`) | `userId` (PK, FK → `users`), `onboardingStatus` (default `'pending'`), `remindBillsDueSoon`, `remindAddToPot`, `remindUncategorizedTransactions`, `notifyBudgetOverspending`, `notifyUncategorizedTransactions`, `notifyWeeklySpendingReport`, `updatedAt` | `CHECK(onboardingStatus IN ('pending', 'completed', 'skipped'))` |

---

## 5. UI, Navigation, Accessibility & Non-Functional Requirements

### 5.1 Responsive Layout & Navigation (`ui-shell`)
- **Desktop (`>= 1024px` / `lg`)**: Sticky left `Sidebar` (`300px` expanded, `88px` minimized via toggle button with `aria-expanded`) on `--grey-900` background, active item styled with `--beige-100` fill and `--green` left border, with **Alerts**, **Profile** (`/profile`), and **Minimize Menu** in the sidebar footer.
- **Tablet (`768px–1023px` / `md`) & Mobile (`< 768px`)**:
  - Sticky `MobileTopBar` (`56px` height, `--grey-900` background, `rounded-b-lg`) displaying the brand logo on the left and the **Alerts** bell (with badge) + **Profile** avatar on the right.
  - Fixed `BottomNav` (`74px` tablet with labels, `52px` mobile with `sr-only` labels, `rounded-t-lg`) with **5 evenly spaced tabs** (`Overview`, `Transactions`, `Budgets`, `Pots`, `Recurring Bills`).
  - Header action buttons (`PageActionButton`) display **icon-only** on mobile (`< sm`) and icon + bold label (`text-preset-4-bold`) on `sm+`; standard modals share centralized `DialogContent` defaults (`sm:max-w-[560px]`, mobile viewport safe scrolling).
- **Content Container**: Centered max-width `1440px` over `--beige-100` canvas with `--white` rounded cards (`rounded-xl`).

### 5.2 Accessibility & Validation
- **Keyboard Navigation**: Every interactive control (links, sidebar minimize toggle, modals, dropdowns, pagination buttons, forms) MUST be fully operable via keyboard alone with visible focus rings (`focus-visible:ring-2`).
- **Semantic Markup & ARIA**: Landmarks (`<aside>`, `<nav>`, `<main>`, `<header>`), active route `aria-current="page"`, accessible dialog focus trapping and `Escape` dismissal via Radix primitives.
- **Form Validation**: All forms MUST display inline error messages near the offending field whenever required inputs are missing or violate domain constraints.

### 5.3 Consistency & Performance
- **Transactional Integrity**: Multi-aggregate mutations (`CreateTransaction`, `UpdateTransaction`, `DeleteTransaction`, `ImportTransactions`, `DepositToPot`, `WithdrawFromPot`, `DeletePot`, `RegisterUser` + onboarding/seeding, `ResetAccountData`) MUST execute atomically via `UnitOfWork` so partial updates never persist.
- **Cache Freshness**: Server Actions MUST revalidate affected Next.js routes/paths (`revalidatePath`) so navigating between `/`, `/transactions`, `/budgets`, `/pots`, `/recurring-bills`, and `/profile` never displays stale data.

---

## 6. Current Implementation Status

| Capability / Area | Status | Notes |
| :--- | :--- | :--- |
| Design System & Figma Tokens (`src/app/globals.css`, `shadcn/ui`) | **Implemented** | Public Sans typography, text presets 1–5, color/spacing/radius tokens, `sonner` toasts, pointer cursor config |
| Responsive Dashboard Shell (`Sidebar`, `BottomNav`, `PageHeader`, `NavigationProgressBar`) | **Implemented** | Desktop collapsible sidebar, tablet/mobile bottom nav (including `/profile`), active route styling, top navigation progress bar |
| Shared Domain Kernel (`Money`, `Currency`, `ThemeColor`, `TransactionCategory`, `Pagination`, `ReferenceDatePolicy`) | **Implemented** | Pure TypeScript value objects, policy, and domain error taxonomy (`shared-domain-kernel`) |
| Persistence & Auth (`PostgreSQL`, Drizzle ORM, `identity`, clean-slate onboarding & starter seeder) | **Implemented** | Better Auth + Drizzle repositories + `UnitOfWork` + Docker Compose PostgreSQL + Drizzle migrations (`database-infrastructure`, `identity-auth`) |
| Core Feature Modules (`balance`, `transactions`, `recurring-bills`, `pots`, `budgets`, `overview`) | **Implemented** | Full Clean Architecture / DDD modules with unit & PostgreSQL integration tests |
| User Profile & Settings (`/profile`) | **Implemented** | Display name/avatar, currency preference (`ZAR`/`USD`/`EUR`/`GBP`), password change, sign-out, financial data reset, and account deletion with demo-account guards (`user-profile-settings`) |
| Manual Balance Reconciliation & Transaction CRUD | **Implemented** | Edit balance dialog on `/`, add/edit/delete transactions with atomic balance sync, clean-slate signup with optional starting balance & opt-in sample data, and `/profile` data reset (`manual-transactions-and-balance`) |
| Bank Statement Import (PDF & CSV) | **Implemented** | Multi-step `.pdf` (including password-protected SA/international bank PDFs via `unpdf`) and `.csv` upload, column mapping, keyword auto-categorization, duplicate-safe fingerprinting (`external_id`), and balance reconciliation modes (`csv-statement-import`) |
| Dynamic 3-Month Seeding & Financial Month Visibility | **Implemented** | Relative 3-month starter seeding, configurable financial month start day (`1..28`) in `/profile`, current month display & previous month browsing across `/`, `/transactions`, `/budgets`, and `/recurring-bills` (`dynamic-seeding-and-financial-months`) |
| User Engagement, Onboarding Guide, Reminders & Notifications | **Implemented** | Interactive 6-step spotlight onboarding guide (`data-tour` targets), configurable in-app Alerts panel in `Sidebar` & `MobileTopBar` (bills due soon, add to pot, uncategorized transactions, budget overspending, 7-day weekly spending report), `/profile#notification-settings` smooth-scroll highlight jump, and centralized `PageActionButton` & `DialogContent` primitives (`user-engagement-and-notifications`) |
| Pot Transactions & Statement Pot Sync | **Implemented** | Auto-record `"Pots"` transactions on pot deposit/withdrawal and pot-to-pot transfers, same-day timestamp ordering, plus bank/statement-only `"Pots"` sync with quick Yes/No legitimacy confirmation and duplicate prevention (`pot-transactions-and-sync`) |
| Google OAuth Authentication | **Implemented** | Sign in / sign up with Google via Better Auth (`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`), trusted email account linking, idempotent zero-balance provisioning, and passwordless Profile Security UX (`google-auth`) |

---

## 7. Release Roadmap (v1, v2 & v3)

### 7.1 Version 1 (`v1`) — Personal Finance Workspace *(Implemented)*
v1 delivers a complete, self-contained personal finance tracker for an individual user with per-user PostgreSQL persistence, manual financial controls, bank statement imports, user engagement alerts, and Google OAuth — requiring zero paid third-party banking APIs:

- **Authentication, Onboarding & Profile (`/login`, `/signup`, `/profile`)**: Email/password registration and login plus **Google OAuth** via Better Auth, clean-slate onboarding with optional starting balance, opt-in **dynamic 3-month starter dataset seeding** (relative to current date), pre-seeded demo account (`demo@finance.app`), display name and avatar presets, configurable display currency (`ZAR` default, `USD`, `EUR`, `GBP` with no FX conversion), configurable **financial month start day (`1..28`)**, **reminder & notification settings**, password change (with passwordless OAuth notice), session sign-out, financial data reset, and cascading account deletion with demo-account guards.
- **Overview Dashboard & Balance Reconciliation (`/`)**: Current Balance, Income, and Expenses summary cards, manual `Edit Balance` reconciliation dialog, **active & previous financial month switcher**, optional **6-step interactive spotlight onboarding tour**, and live summary widgets linking to Pots, Budgets, Transactions, and Recurring Bills.
- **Transactions Ledger, Manual CRUD & Statement Import (`/transactions`)**: URL-synced search, category filter (11 canonical categories including `Pots`), 6 sort orders, same-day timestamp ordering, and 10-per-page pagination; **current & previous financial month display/filtering**; manual create/edit/delete transactions with atomic `AccountBalance` sync; **automatic transaction recording for pot transfers**; **`Pots` category sync for linked bank/statements with quick Yes/No confirmation and duplicate prevention**; guided `.pdf` (including password-protected SA & international bank PDFs via `unpdf`) and RFC-4180 `.csv` statement import with column mapping, keyword auto-categorization, format-agnostic `external_id` deduplication, and 3 balance reconciliation modes.
- **Category Budgets (`/budgets`)**: Monthly spending caps per canonical category, interactive donut chart, real-time spent/remaining calculations scoped to the **active or selected previous financial month**, duplicate-category prevention, and latest 3 category transactions with deep links to `/transactions`.
- **Savings Pots (`/pots`)**: Goal-based savings pots with CRUD, atomic deposit/withdrawal/pot-to-pot transfers with live two-tone progress previews, **automatic `"Pots"` transaction ledger recording**, and automatic balance refund on pot deletion.
- **Recurring Bills (`/recurring-bills`)**: Deduplicated monthly vendor bills with Paid, Upcoming, and 5-day Due Soon classification across **current and previous financial months**, summary totals, and URL-synced search and sorting.
- **User Engagement, Reminders & Notifications**: Optional, skippable **6-step interactive onboarding tour**; in-app **Alerts** panel in the desktop sidebar and mobile/tablet top bar with configurable **reminders** (bills due soon, adding to pots, uncategorized transactions) and **notifications** (budget overspending, uncategorized transactions, 7-day weekly spending report).
- **Architecture & Verification**: Clean Architecture + DDD bounded contexts enforced by `eslint-plugin-boundaries`, integer-cent `Money` precision, `UnitOfWork` transactional integrity, responsive desktop/tablet/mobile shell (`Sidebar`, `MobileTopBar`, 5-tab `BottomNav`, `PageActionButton`, centralized `DialogContent`) with keyboard accessibility, and colocated Vitest unit and PostgreSQL integration tests.

### 7.2 Version 2 (`v2`) — Automation, Multi-Account & Insights *(Proposed)*
v2 builds on v1's domain and schema foundations to add live bank connectivity, richer statement/categorization tooling, multi-account tracking, and longitudinal analytics:

| Area | Proposed v2 Capabilities | Notes / v1 Readiness |
| :--- | :--- | :--- |
| **Direct Bank / Open Banking Sync** | Connect South African & international bank accounts via Open Banking providers (e.g., Stitch, Mono, Plaid) with scheduled background syncing, manual refresh, and connection management. | Deferred from v1; `transactions.source = 'bank_sync'` and partial unique index on `(user_id, external_id)` are already in PostgreSQL. |
| **Advanced Statement Import & Categorization** | OFX/QIF bank export formats, saved per-bank custom CSV column-mapping templates, and user-defined merchant categorization rules (learning from manual overrides). | Extends v1's pure-domain statement import pipeline. *(Scanned/image-only PDF OCR is not planned.)* |
| **Multi-Account & Overdraft / Credit Tracking** | Support multiple accounts per user (cheque, savings, credit card, cash wallet), inter-account transfers, and optional negative/credit balances where permitted by account type. | Evolves single-row `account_balances` per user into a multi-account model. |
| **Multi-Currency & FX Conversion** | Hold accounts and transactions in different currencies with historical/live FX rates converting into a user's base reporting currency. | Builds on v1's `Currency` value object and integer minor-unit `Money` representation. |
| **Account & Profile Enhancements** | Verified email address changes, "Forgot Password" email recovery flow, and custom binary avatar uploads to object storage. | Deferred from `user-profile-settings` v1; Better Auth `verifications` table is already provisioned. |
| **Analytics, Trends & Data Export** | Multi-month income vs. expense trend charts, category spend comparisons across months, net-worth history, and CSV/PDF export of filtered transactions and monthly reports. | Composes existing `transactions`, `budgets`, and `pots` read ports. |
| **Shared / Household Ledgers** | Optional multi-user household workspaces with shared budgets/pots, member invites, and role-based access control. | Deferred from v1's single-user isolated ledger model. |
| **End-to-End Test Suite** | Playwright E2E test suite covering authentication, dashboard flows, manual CRUD, PDF/CSV statement import, pot transfers, and profile management in CI. | Complements v1's Vitest unit and PostgreSQL integration test suite. |

### 7.3 Version 3 (`v3`) — AI Financial Assistant & Insights *(Planned)*
- **AI-Powered Weekly Spending Reports & Insights**: Enhance v1's deterministic weekly spending report with AI-generated spending analysis, anomaly detection, personalized savings recommendations, and natural-language Q&A over the user's financial history.
