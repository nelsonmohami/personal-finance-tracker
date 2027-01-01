## ADDED Requirements

### Requirement: Overview Financial Month Display and Historical Navigation
At `/`, the system SHALL display the active financial month and provide URL-synced month navigation (`?month=YYYY-MM`) so users can inspect income, expenses, category budgets, and recurring bills for the current or any previous financial month.

#### Scenario: Viewing the current financial month on Overview
- **WHEN** an authenticated user visits `/` without a `month` query parameter
- **THEN** the Overview displays the user's current financial month label (based on their configured `financialMonthStartDay`), disables navigating into future months, and shows current balance, income, expenses, pots, budgets, transactions, and recurring bills.

#### Scenario: Viewing a previous financial month on Overview
- **WHEN** an authenticated user selects a previous financial month via the month switcher on `/`
- **THEN** the URL updates to `/?month=YYYY-MM`, the Income and Expenses summary cards reflect transactions recorded within that historical financial month (while Current Balance remains the account's live balance), and the Budgets and Recurring Bills widgets reflect that selected financial month.
