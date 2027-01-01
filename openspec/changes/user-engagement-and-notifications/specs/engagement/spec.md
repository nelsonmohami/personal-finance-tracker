## ADDED Requirements

### Requirement: Optional Skippable Onboarding Guide
The system SHALL display a multi-step onboarding guide on `/` when a user's `onboarding_status` is `'pending'`, and SHALL allow the user to either skip it immediately or complete all steps, persisting their choice so it does not reappear automatically unless replayed from `/profile`.

#### Scenario: Skipping the onboarding guide
- **WHEN** a user clicks "Skip Guide" on any step of the onboarding guide
- **THEN** `onboarding_status` persists as `'skipped'` and the guide closes without reappearing on subsequent visits to `/`.

#### Scenario: Completing the onboarding guide
- **WHEN** a user steps through the onboarding guide and clicks "Finish"
- **THEN** `onboarding_status` persists as `'completed'` and the guide closes.

### Requirement: Configurable In-App Reminders
The system SHALL evaluate and surface in-app reminders according to the user's enabled reminder preferences:
1. **Bills Due Soon**: unpaid recurring bills due within 5 days of the active reference date.
2. **Add to Pot**: savings pots below target with no recent `"Pots"` contribution in the last 14 days.
3. **Uncategorized Transactions**: transactions still assigned to `"General"` awaiting categorization.

#### Scenario: Disabling a reminder hides it from the Notification Center
- **WHEN** a user disables `remindBillsDueSoon` in `/profile` settings
- **THEN** bills-due-soon reminders are omitted from the in-app Notification Center while other enabled reminders continue to appear.

### Requirement: In-App Notifications and Weekly Spending Report
The system SHALL evaluate and surface in-app notifications according to the user's enabled notification preferences:
1. **Budget Overspending**: category budgets in the active financial month that are overspent (`spent > maximum`) or approaching limit (`>= 80%`).
2. **Uncategorized Transactions**: alert showing how many expense transactions remain in `"General"` with a direct link to `/transactions?category=General`.
3. **Weekly Spending Report**: deterministic 7-day summary showing total spent in the last 7 days, comparison against the prior 7-day period, transaction count, and top spending category.

#### Scenario: Alerting on an overspent category budget
- **WHEN** a user has `notifyBudgetOverspending` enabled and spending in `"Dining Out"` exceeds the category budget maximum in the active financial month
- **THEN** the Notification Center displays an overspending notification with the category name, overspent amount, and a link to `/budgets`.

#### Scenario: Generating the weekly spending report
- **WHEN** a user has `notifyWeeklySpendingReport` enabled and opens the Notification Center
- **THEN** the system displays the last-7-days spending total, prior-7-days comparison delta, transaction count, and top spending category formatted in the user's preferred currency.
