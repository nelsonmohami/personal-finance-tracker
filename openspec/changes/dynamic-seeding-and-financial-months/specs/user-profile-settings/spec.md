## ADDED Requirements

### Requirement: Financial Month Start Day Setting on Profile
The system SHALL allow authenticated users on `/profile` to view and update the day of the month (`1` through `28`, defaulting to `1`) on which their financial month begins, with a live preview of their active financial month range.

#### Scenario: Updating financial month start day
- **WHEN** an authenticated user selects a valid start day (e.g., `25`) on `/profile` and saves
- **THEN** the new `financialMonthStartDay` persists on their user record, `/`, `/transactions`, `/budgets`, `/recurring-bills`, and `/profile` revalidate, and a confirmation toast is displayed.

#### Scenario: Rejecting invalid financial month start day
- **WHEN** a request submits a start day outside `1..28` or a non-integer value
- **THEN** the system rejects the update with an inline validation error and preserves the previously saved start day.
