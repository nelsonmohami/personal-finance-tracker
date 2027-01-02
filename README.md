# Personal Finance Tracker

A full-stack personal finance web application for tracking account balances, transactions, category budgets, savings pots, and monthly recurring bills — built with Next.js (App Router), TypeScript, Tailwind CSS, and shadcn/ui using Clean Architecture and Domain-Driven Design (DDD).

---

## About the Application

**Personal Finance Tracker** brings everyday money management into a single, responsive workspace. Instead of juggling spreadsheets across spending limits, savings goals, and upcoming bills, users get a unified financial hub backed by per-user PostgreSQL persistence, integer-cent monetary precision, atomic balance transfers, manual transaction & balance management, and PDF/CSV bank statement imports.

New accounts start with a clean financial slate (with an optional starting balance) or can opt in to realistic starter sample data during sign-up — and visitors can explore immediately via a one-click pre-seeded demo account across desktop, tablet, and mobile devices.

---

## Capabilities

- **Overview Dashboard (`/`)**
  - At-a-glance snapshot of **Current Balance**, **Income**, and **Expenses**, alongside summary widgets for **Savings Pots**, **Category Budgets** (with donut chart), **Latest Transactions**, and **Recurring Bills**.
  - **Financial Month Switcher** to inspect the current or previous financial months, **Manual Balance Reconciliation** directly from the Current Balance card (`Edit Balance`), and an optional **6-step interactive onboarding tour** highlighting key dashboard features.
  - Quick deep links from every widget jump directly into the corresponding detail view.

- **Transactions Ledger & Bank Statement Import (`/transactions`)**
  - Browse your full transaction history paginated at **10 items per page**, ordered chronologically (preserving same-day timestamps), with active and previous financial month browsing.
  - Search by vendor name or amount, filter across **11 spending categories** (`Entertainment`, `Bills`, `Groceries`, `Dining Out`, `Transportation`, `Personal Care`, `Education`, `Lifestyle`, `Shopping`, `General`, `Pots`), and sort by **Latest**, **Oldest**, **A to Z**, **Z to A**, **Highest**, or **Lowest**.
  - URL-synced query parameters keep filters, sorting, and pagination bookmarkable and directly linkable from Budgets.
  - **Manual Transaction CRUD**: Add, edit, and delete income or expense transactions (including recurring flags) with atomic `AccountBalance` synchronization.
  - **Bank Statement Import (PDF & CSV) & Pot Sync**: Multi-step import modal supporting digitally generated `.pdf` statements (including password-protected South African & international bank PDFs unlocked in memory via `unpdf`) and RFC-4180 `.csv` statements with auto-detected column mapping, deterministic merchant keyword auto-categorization, format-agnostic duplicate detection (`external_id` fingerprinting), configurable balance reconciliation (`none`, `apply_delta`, or `set_statement_balance`), and `Pots` category sync with quick Yes/No legitimacy confirmation before updating pot balances.

- **Category Budgets (`/budgets`)**
  - Create, edit, and delete monthly spending caps per category scoped to the active or selected previous financial month, with a color-coded **donut chart** breakdown of total spending versus total limits.
  - Automatically calculates monthly spend and remaining allowance per category and surfaces the **latest 3 transactions** for each budget, with a **"See All"** link pre-filtered to that category in `/transactions`.
  - Prevents duplicate category budgets and marks already-assigned categories and theme colors in form selectors.

- **Savings Pots (`/pots`)**
  - Create, edit, and delete goal-oriented savings pots with custom targets, theme colors, and progress indicators.
  - **Add money** from your current balance, **withdraw money** back to your balance, or **transfer between pots** with live two-tone progress previews, atomic transfers, and automatic `"Pots"` transaction ledger recording.
  - Deleting a pot automatically refunds its entire saved total back to your current balance.

- **Recurring Bills (`/recurring-bills`)**
  - Automatically deduplicates recurring monthly transactions into one entry per vendor with its monthly due day and latest amount.
  - Tracks status across the current and previous financial months (**Paid**, **Upcoming**, and **Due Soon** — unpaid bills due within 5 days of the active reference date), complete with search and multi-order sorting.

- **User Engagement, Reminders & Notifications**
  - **Interactive Onboarding Tour**: Optional 6-step spotlight tour on Overview pointing to live UI controls, skippable or replayable anytime from `/profile`.
  - **In-App Alerts Panel**: Accessible from the desktop sidebar and mobile/tablet top bar with live **Reminders** (bills due soon, savings pot contribution nudges, uncategorized transactions), **Notifications** (budget overspending warnings/alerts, uncategorized transaction summaries), and a **7-day Weekly Spending Report**.

- **User Profile & Settings (`/profile`)**
  - Manage display name and avatar presets, view read-only email and membership date, configure your **financial month start day (`1..28`)**, toggle individual reminder & notification preferences, replay the onboarding guide, and switch preferred display currency (`ZAR` default, `USD`, `EUR`, `GBP`) with instant re-formatting and no FX conversion.
  - Change account password (with optional other-session revocation, or a clear notice for passwordless Google OAuth accounts), sign out, **Reset Financial Data** back to a clean slate, or permanently **Delete Account** with email confirmation (with safeguards protecting the shared demo account).

- **Authentication, Validation & Accessibility**
  - Sign up (`/signup`) with a clean slate (optional starting balance) or opt-in dynamic 3-month sample data, log in (`/login`) with email/password or **Google OAuth** (`Continue with Google`), or explore via the pre-seeded demo account with isolated per-user data behind authenticated routes.
  - Inline validation messages across all forms, full keyboard-only navigation with visible focus states, and a responsive layout featuring a collapsible desktop sidebar, sticky mobile/tablet top bar (logo, Alerts, Profile), 5-tab bottom navigation, icon-only mobile header action buttons, and consistent modals.

---

## Documentation

| Document | Contents |
| :--- | :--- |
| **[ARCHITECTURE.md](./ARCHITECTURE.md)** | Clean Architecture layer boundaries, DDD bounded contexts, route layout, project directory structure, core domain invariants, tech stack rationale, and testing strategy. |
| **[SPEC.md](./SPEC.md)** | Detailed, OpenSpec-ready product and technical specification — capability requirements, `WHEN`/`THEN` behavioral scenarios, shared domain rules, data model contracts, and implementation status. |

---

## Tech Stack at a Glance

- **Framework:** Next.js 16 (App Router), React 19, TypeScript 5
- **Styling & UI:** Tailwind CSS v4, shadcn/ui (Radix UI primitives), Lucide Icons, Sonner toasts, `Public Sans` design tokens
- **Charts & Forms:** Recharts, React Hook Form, Zod
- **Persistence & Auth:** PostgreSQL (local Docker Compose or hosted), Drizzle ORM (behind Repository & `UnitOfWork` ports), Better Auth
- **Statement Import:** Pure-domain RFC-4180 CSV parser & `unpdf` (serverless-safe PDF text extraction)
- **Architecture & Testing:** `eslint-plugin-boundaries` (Clean Architecture enforcement), Vitest (unit & PostgreSQL integration tests)

For architectural decisions and layer boundaries, see [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## Getting Started

### Prerequisites

- Node.js `>= 20`
- npm (included with Node.js)
- Docker & Docker Compose (for local PostgreSQL) or an external PostgreSQL instance

### Run Locally

```bash
cp .env.example .env
npm install
npm run db:up
npm run db:migrate
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Optional: Enable Google OAuth

To enable **"Continue with Google"** on `/login` and `/signup`:

1. Create an OAuth 2.0 Web Client in Google Cloud Console.
2. Add `<BETTER_AUTH_URL>/api/auth/callback/google` (e.g. `http://localhost:3000/api/auth/callback/google`) to **Authorized redirect URIs**.
3. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env` and restart the dev server.

### Available Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the application for production |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint (including Clean Architecture boundary rules) |
| `npm run test` | Run all Vitest unit and integration tests once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run db:up` | Start the local PostgreSQL container via Docker Compose |
| `npm run db:down` | Stop the local PostgreSQL container |
| `npm run db:generate` | Generate Drizzle SQL migrations from schema changes |
| `npm run db:migrate` | Apply pending Drizzle migrations to PostgreSQL |
| `npm run db:push` | Push Drizzle schema directly to PostgreSQL |
| `npm run db:studio` | Launch Drizzle Studio to inspect database tables |
