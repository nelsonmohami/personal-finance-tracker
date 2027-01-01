## ADDED Requirements

### Requirement: Transactions Financial Month Visibility and Filtering
At `/transactions`, the system SHALL display the active financial month and filter the ledger by the selected financial month (`?month=YYYY-MM`, defaulting to the current financial month) while allowing users to step to previous financial months or switch to an "All time" view (`?month=all`).

#### Scenario: Defaulting to the current financial month on Transactions
- **WHEN** an authenticated user navigates to `/transactions` without a `month` parameter
- **THEN** the page displays the active financial month label and lists only transactions whose timestamps fall within `[startDate, endDateExclusive)` for that financial month, paginated at 10 per page.

#### Scenario: Switching to a previous financial month or All time
- **WHEN** the user selects a previous financial month or toggles "All time" on `/transactions`
- **THEN** pagination resets to page `1`, the URL updates to `?month=YYYY-MM` or `?month=all`, and the ledger displays matching transactions while preserving active search, category, and sort parameters.
