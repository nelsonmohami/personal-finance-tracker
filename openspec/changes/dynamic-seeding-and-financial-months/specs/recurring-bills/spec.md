## ADDED Requirements

### Requirement: Recurring Bills Financial Month Display and Historical Inspection
At `/recurring-bills`, the system SHALL display the active financial month and allow switching to previous financial months (`?month=YYYY-MM`) so users can inspect current-month bill status (Paid, Upcoming, Due Soon) as well as previous months' recurring bill expenses.

#### Scenario: Viewing current financial month recurring bills
- **WHEN** a user visits `/recurring-bills` for the current financial month
- **THEN** recurring bills are evaluated against the active reference date within the current financial month to classify each bill as Paid, Due Soon (within 5 days), or Upcoming.

#### Scenario: Viewing a previous financial month's recurring bill expenses
- **WHEN** a user selects a previous (completed) financial month on `/recurring-bills`
- **THEN** the page displays recurring bill transactions that occurred within that historical financial month (with their actual recorded amounts and totals for that period) rather than future/current-month projections.
