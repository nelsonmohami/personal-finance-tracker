# Design

## Context

See `proposal.md` for motivation and scope. All reminders and notifications are **in-app only** for v1 (no external email provider), evaluated deterministically from existing PostgreSQL data (`transactions`, `budgets`, `pots`, `recurring-bills`) and filtered by per-user preferences persisted in `user_engagement_preferences`.

## Goals / Non-Goals

**Goals:**
- Keep `src/features/engagement/domain/` pure TypeScript with zero framework/ORM imports, enforced by `eslint-plugin-boundaries`.
- Lazily default preferences when a user has no row in `user_engagement_preferences` yet (zero backfill required for existing users).
- Design `WeeklySpendingReportDto` and `WeeklySpendingReportService` cleanly so v3 AI insights can wrap or enrich the deterministic report without changing storage or callers.
- Ensure all new dialogs use `sm:max-w-[560px]` and work cleanly on mobile, tablet, and desktop viewports using shadcn primitives.

**Non-Goals:**
- Persisting individual historical notification rows or read-receipt logs per event (live computed alerts stay accurate immediately when a user fixes an overspent budget or categorizes a transaction).
- Email/SMS/push delivery or background cron jobs.
- AI narrative generation (v3).

## Decisions

### 1. Live Computed Alerts + Persisted Preferences
- **Decision:** Persist user preferences & `onboarding_status` in `user_engagement_preferences`, and compute active reminders/notifications/weekly report on-demand in `GetEngagementSummaryUseCase`.
- **Rationale:** Computed notifications automatically clear the moment a user categorizes their `"General"` transactions, pays a bill, or deposits into a pot — eliminating stale notifications and background sync bugs.
- **Alternative Considered:** Storing materialized notification rows via triggers/hooks on every mutation. Rejected as over-engineered for v1 and prone to drift.

### 2. Uncategorized Transaction Semantics
- **Decision:** Treat expense transactions (`amountCents < 0`) in category `"General"` within the active financial month (or recent 30 days) as uncategorized candidates for the reminder/notification, linking directly to `/transactions?category=General`.
- **Rationale:** Existing schema enforces `category NOT NULL` with `"General"` as the default fallback for statement imports and manual entries; no nullable category migration is needed.

### 3. Add-to-Pot Reminder Heuristic
- **Decision:** Trigger the `add-to-pot` reminder when the user has at least one savings pot with `total < target` AND has no `"Pots"` deposit (`amountCents < 0`) recorded in the last 14 days relative to `clock.now()`.
- **Rationale:** Avoids nagging users who just contributed to their pots while gently reminding users whose goals have been idle.

### 4. Weekly Spending Report Window
- **Decision:** Compare negative expense transactions (excluding `"Pots"` transfers) in `[now - 7 days, now]` against `[now - 14 days, now - 7 days)` using `Clock.now()`, returning `totalSpentCents`, `previousWeekSpentCents`, `deltaPercent`, `transactionCount`, and `topCategory`.
- **Rationale:** Deterministic, fast, zero external dependencies, and directly extensible with an AI summary field in v3.

### 5. ESLint Boundary Rules
- Update `eslint.config.mjs` to allow `feature-application` (`engagement`) to import `feature-domain` from `["transactions", "budgets", "pots", "recurring-bills"]` (and `feature-application` if needed, or purely domain repos + policies!). Keeping `engagement` application importing only domain ports/services keeps coupling minimal.

## Risks / Trade-offs

- **Demo account onboarding modal on every demo login** → If `demo@finance.app` has `onboarding_status = 'pending'`, visitors see the skippable guide once and can click "Skip Guide" in 1 click. Acceptable and helpful for first-time demo visitors.
- **Additional read queries on `/`** → `GetEngagementSummaryUseCase` executes its repository reads in parallel via `Promise.all` alongside Overview data.

## Migration Plan

1. Add `userEngagementPreferences` table to `src/infrastructure/db/schema/finance.ts`.
2. Run `npm run db:generate` to create `drizzle/0004_*.sql`.
3. Apply via `npm run db:migrate` and verify constraints + cascade delete in `database-infrastructure.integration.test.ts`.
