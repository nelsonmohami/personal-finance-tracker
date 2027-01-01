## ADDED Requirements

### Requirement: User Engagement Preferences Persistence
The system SHALL persist per-user engagement settings in `user_engagement_preferences` linked 1-to-1 to `users.id` with `ON DELETE CASCADE`, storing `onboarding_status` (`'pending' | 'completed' | 'skipped'`, default `'pending'`) and non-null boolean flags (default `true`) for `remind_bills_due_soon`, `remind_add_to_pot`, `remind_uncategorized_transactions`, `notify_budget_overspending`, `notify_uncategorized_transactions`, and `notify_weekly_spending_report`.

#### Scenario: Enforcing valid onboarding status and cascading cleanup
- **WHEN** an invalid `onboarding_status` is inserted
- **THEN** PostgreSQL rejects the row via `CHECK` constraint;
- **AND** when the owning user is deleted, their `user_engagement_preferences` row is deleted automatically via `ON DELETE CASCADE`.
