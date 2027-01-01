## ADDED Requirements

### Requirement: Engagement, Reminder, and Notification Settings on Profile
At `/profile`, the system SHALL provide a **Reminders & Notifications** settings card where authenticated users can independently toggle each reminder (`Bills due soon`, `Add to pot`, `Uncategorized transactions`) and notification (`Budget overspending`, `Uncategorized transactions`, `Weekly spending report`), and replay the onboarding guide.

#### Scenario: Saving updated reminder and notification toggles
- **WHEN** an authenticated user toggles one or more reminder/notification preferences on `/profile` and saves
- **THEN** the updated flags persist in `user_engagement_preferences`, `/` and `/profile` revalidate, and a confirmation toast is displayed.

#### Scenario: Replaying the onboarding guide from Profile
- **WHEN** an authenticated user clicks "Replay Onboarding Guide" on `/profile`
- **THEN** their `onboarding_status` resets to `'pending'` and navigating to `/` opens the onboarding guide again.
