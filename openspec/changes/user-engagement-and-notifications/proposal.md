# Proposal

## Why

New users currently land on the dashboard without a guided walkthrough of how Balance, Financial Months, Budgets, Pots, Recurring Bills, and Statement Imports fit together, and active users have to manually check every page to notice bills due soon, uncategorized transactions, pots needing contributions, or overspent budgets. Adding an optional, skippable onboarding guide alongside configurable in-app reminders, notifications, and a deterministic weekly spending report (structured for v3 AI enrichment) makes the app proactive and much easier to adopt.

## What Changes

- **Persistence (`database`)**:
  - Add `user_engagement_preferences` table in `src/infrastructure/db/schema/finance.ts` (1-to-1 with `users.id`, `ON DELETE CASCADE`) storing `onboarding_status` (`'pending' | 'completed' | 'skipped'`, default `'pending'`) and boolean preference toggles for all 3 reminders and 3 notifications (all defaulting to `true`), with a Drizzle migration (`drizzle/0004_*.sql`).
- **Engagement Bounded Context (`engagement`)**:
  - Create `src/features/engagement/` following Clean Architecture + DDD (`domain/`, `application/`, `infrastructure/`, `presentation/`, `tests/`).
  - Implement `EngagementPreferences` entity, `EngagementPreferencesRepository` port + `DrizzleEngagementPreferencesRepository`, pure-domain `WeeklySpendingReportService` (last 7 days vs. previous 7 days total spend, top category, week-over-week delta — designed as a clean seam for v3 AI insights), and pure-domain `EngagementAlertService` evaluating:
    - **Reminders**: bills due soon (within 5 days), add to pot (pots below target without recent contributions), uncategorized transactions (`General` category).
    - **Notifications**: budget overspending (spent >= 100% or >= 80% warning in active financial month), uncategorized transactions count, and weekly spending report.
  - Implement `GetEngagementSummaryUseCase`, `UpdateEngagementPreferencesUseCase`, and `UpdateOnboardingStatusUseCase`, registered in `src/infrastructure/container.ts`.
  - Update `eslint.config.mjs` to allow `engagement` application use cases to import `transactions`, `budgets`, `pots`, and `recurring-bills` domain ports/services.
- **UI & Settings (`engagement`, `user-profile-settings`)**:
  - **Optional Onboarding Guide (`OnboardingGuideDialog`)**: Interactive 4-step walkthrough (`sm:max-w-[560px]`) displayed on `/` for users with `onboardingStatus === "pending"`, with explicit **Skip Guide** and **Finish** actions persisted to PostgreSQL and a **Replay Onboarding Guide** button on `/profile`.
  - **In-App Notification Center (`NotificationCenterButton` + `NotificationCenterDialog`)**: Bell button with unread/active count badge opening a responsive modal (`sm:max-w-[560px]`) showing active alerts, reminders, and the weekly spending report with direct deep links to `/budgets`, `/recurring-bills`, `/pots`, and `/transactions?category=General`.
  - **Profile Settings (`EngagementSettingsCard`)**: Added to `/profile` so users can independently toggle each reminder and notification preference or replay the onboarding guide.

### Out of Scope

- Email or push notification delivery (v1 is strictly in-app only with zero external email providers).
- AI-generated narrative insights or coaching inside the weekly spending report (deferred to v3; the deterministic `WeeklySpendingReportDto` provides the foundation).
- Google OAuth authentication (tracked in Change #4: `google-auth`).

## Capabilities

### New Capabilities
- `database`: `user_engagement_preferences` table storing onboarding status and reminder/notification toggles scoped to `users.id` with cascading delete.
- `engagement`: Optional skippable onboarding guide, live evaluation of configurable in-app reminders (bills due soon, add to pot, uncategorized transactions) and notifications (budget overspending, uncategorized transactions, weekly spending report), plus in-app notification center UI.
- `user-profile-settings`: Reminder and notification preference toggles and onboarding guide replay control on `/profile`.

### Modified Capabilities
<!-- Main openspec/specs/ has not yet been synced from prior changes; delta specs below capture all behavioral additions for this change. -->

## Impact

- **Database & Migrations**: `src/infrastructure/db/schema/finance.ts`, `drizzle/` (`0004_*.sql`).
- **ESLint Boundaries**: `eslint.config.mjs`.
- **New Feature Module**: `src/features/engagement/{domain,application,infrastructure,presentation,tests}/**`.
- **Profile & Overview Integration**: `src/features/identity/presentation/components/profile-view.tsx`, `src/app/(dashboard)/profile/page.tsx`, `src/app/(dashboard)/page.tsx`, `src/infrastructure/container.ts`.
