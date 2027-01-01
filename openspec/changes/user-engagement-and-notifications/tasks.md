# Tasks

## 1. Database Schema, Migration & ESLint Boundaries

- [x] 1.1 Add `user_engagement_preferences` table (`user_id` PK FK → `users.id` `ON DELETE CASCADE`, `onboarding_status` CHECK `'pending' | 'completed' | 'skipped'`, 6 boolean toggles defaulting to `true`, `updated_at`) to `src/infrastructure/db/schema/finance.ts`, generate and apply migration `drizzle/0004_*.sql`, update `eslint.config.mjs` to allow `engagement` application → `["transactions", "budgets", "pots", "recurring-bills"]` domain, and verify cascade + check constraint in `database-infrastructure.integration.test.ts`.

## 2. Engagement Domain & Application (`src/features/engagement/`)

- [x] 2.1 Implement `EngagementPreferences` entity, `EngagementPreferencesRepository` port, `WeeklySpendingReportService`, and `EngagementAlertService` in `src/features/engagement/domain/` with pure unit tests under `src/features/engagement/tests/domain/` covering weekly report calculations, budget overspending, uncategorized alerts, due-soon bills, and idle pot reminders.
- [x] 2.2 Implement `DrizzleEngagementPreferencesRepository` (`src/features/engagement/infrastructure/`) and `InMemoryEngagementPreferencesRepository` (`src/features/engagement/tests/fakes/`), plus `GetEngagementSummaryUseCase`, `UpdateEngagementPreferencesUseCase`, and `UpdateOnboardingStatusUseCase` (`src/features/engagement/application/`), wire in `src/infrastructure/container.ts`, and verify with application unit tests under `src/features/engagement/tests/application/`.

## 3. Onboarding Guide, Notification Center & Profile Settings UI

- [x] 3.1 Add Zod schemas (`engagement.schema.ts`) and Server Actions (`engagement.actions.ts`: `updateEngagementPreferencesAction`, `updateOnboardingStatusAction`) revalidating `/` and `/profile`.
- [x] 3.2 Build `OnboardingGuideDialog` (`sm:max-w-[560px]`, 4 steps, Skip Guide & Finish actions), `NotificationCenterButton` + `NotificationCenterDialog` (`sm:max-w-[560px]`, Alerts/Reminders + Weekly Spending Report + deep links), and integrate both into `/` (`src/app/(dashboard)/page.tsx`).
- [x] 3.3 Build `EngagementSettingsCard` (toggles for all 3 reminders + 3 notifications + "Replay Onboarding Guide" button) and integrate into `/profile` (`src/app/(dashboard)/profile/page.tsx` & `ProfileView`).

## 4. End-to-End Verification

- [x] 4.1 Run full `npm run lint`, `npm run test`, and `npm run build` and verify zero ESLint errors, all unit and PostgreSQL integration tests passing, and a clean production build.
