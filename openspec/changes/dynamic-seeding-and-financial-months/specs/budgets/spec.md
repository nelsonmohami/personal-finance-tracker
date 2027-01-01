## ADDED Requirements

### Requirement: Budgets Financial Month Display and Historical Inspection
At `/budgets`, the system SHALL display the active financial month and allow switching to previous financial months (`?month=YYYY-MM`), calculating each category budget's `spent`, `remaining`, progress bar fill, and donut chart totals from expenses within the selected financial month's `[startDate, endDateExclusive)` window.

#### Scenario: Viewing current financial month budgets with custom start day
- **WHEN** a user whose `financialMonthStartDay` is `25` visits `/budgets` on `2027-01-10`
- **THEN** category spending includes negative transactions occurring from `2026-12-25` through `2027-01-24` (exclusive of `2027-01-25`) and the header displays that financial month range.

#### Scenario: Viewing a previous financial month's budget spending
- **WHEN** a user selects a previous financial month on `/budgets`
- **THEN** the donut chart, total spent, and each budget card's spent/remaining figures recalculate using expenses from that previous financial month.
