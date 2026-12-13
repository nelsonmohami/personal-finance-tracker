# Personal Finance Tracker

A full-stack personal finance web application for tracking account balances, transactions, category budgets, savings pots, and monthly recurring bills — built with Next.js (App Router), TypeScript, Tailwind CSS, and shadcn/ui using Clean Architecture and Domain-Driven Design (DDD).

---

## About the Application

**Personal Finance Tracker** brings everyday money management into a single, responsive workspace. Instead of juggling spreadsheets across spending limits, savings goals, and upcoming bills, users get a unified financial hub backed by per-user PostgreSQL persistence, integer-cent monetary precision, and atomic balance transfers.

New accounts are automatically seeded with realistic starter data (or visitors can explore immediately via a one-click demo account), making it easy to inspect cash flow trends, adjust monthly budgets, allocate funds into savings pots, and monitor due bills right away across desktop, tablet, and mobile devices.

---

## Capabilities

- **Overview Dashboard (`/`)**
  - At-a-glance snapshot of **Current Balance**, **Income**, and **Expenses**, alongside summary widgets for **Savings Pots**, **Category Budgets** (with donut chart), **Latest Transactions**, and **Recurring Bills**.
  - Quick deep links from every widget jump directly into the corresponding detail view.

- **Transactions Ledger (`/transactions`)**
  - Browse your full transaction history paginated at **10 items per page**.
  - Search by vendor name or amount, filter across **10 spending categories** (`Entertainment`, `Bills`, `Groceries`, `Dining Out`, `Transportation`, `Personal Care`, `Education`, `Lifestyle`, `Shopping`, `General`), and sort by **Latest**, **Oldest**, **A to Z**, **Z to A**, **Highest**, or **Lowest**.
  - URL-synced query parameters keep filters, sorting, and pagination bookmarkable and directly linkable from Budgets.

- **Category Budgets (`/budgets`)**
  - Create, edit, and delete monthly spending caps per category with a color-coded **donut chart** breakdown of total spending versus total limits.
  - Automatically calculates monthly spend and remaining allowance per category and surfaces the **latest 3 transactions** for each budget, with a **"See All"** link pre-filtered to that category in `/transactions`.
  - Prevents duplicate category budgets and marks already-assigned categories and theme colors in form selectors.

- **Savings Pots (`/pots`)**
  - Create, edit, and delete goal-oriented savings pots with custom targets, theme colors, and progress indicators.
  - **Add money** from your current balance or **withdraw money** back to your balance with live two-tone progress previews and atomic transfers so balances stay consistent.
  - Deleting a pot automatically refunds its entire saved total back to your current balance.

- **Recurring Bills (`/recurring-bills`)**
  - Automatically deduplicates recurring monthly transactions into one entry per vendor with its monthly due day and latest amount.
  - Tracks current-month status across **Paid**, **Upcoming**, and **Due Soon** (unpaid bills due within 5 days of the active reference date), complete with search and multi-order sorting.

- **Authentication, Validation & Accessibility**
  - Sign up (`/signup`), log in (`/login`), or try the demo account with isolated per-user data behind authenticated routes.
  - Inline validation messages across all forms, full keyboard-only navigation with visible focus states, and a responsive layout featuring a collapsible desktop sidebar and tablet/mobile bottom navigation.

---

## Documentation

| Document | Contents |
| :--- | :--- |
| **[ARCHITECTURE.md](./ARCHITECTURE.md)** | Clean Architecture layer boundaries, DDD bounded contexts, route layout, project directory structure, core domain invariants, tech stack rationale, and testing strategy. |
| **[SPEC.md](./SPEC.md)** | Detailed, OpenSpec-ready product and technical specification — capability requirements, `WHEN`/`THEN` behavioral scenarios, shared domain rules, data model contracts, and implementation status. |

---

## Tech Stack at a Glance

- **Framework:** Next.js 16 (App Router), React 19, TypeScript 5
- **Styling & UI:** Tailwind CSS v4, shadcn/ui (Radix UI primitives), Lucide Icons, `Public Sans` design tokens
- **Charts & Forms:** Recharts, React Hook Form, Zod
- **Persistence & Auth:** PostgreSQL, Prisma / Drizzle (behind Repository & `UnitOfWork` ports), Better Auth / Auth.js v5
- **Testing:** Vitest (unit & integration), Playwright (E2E)

For architectural decisions and layer boundaries, see [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## Getting Started

### Prerequisites

- Node.js `>= 20`
- npm (included with Node.js)

### Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the application for production |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint across the codebase |
