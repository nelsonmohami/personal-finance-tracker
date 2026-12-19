# Spec Delta

## Purpose

Defines the authenticated Overview dashboard at `/`: parallel aggregation of account balances, savings pots, latest transactions, monthly category budgets, and recurring bill summaries in the user's active currency, with deep links to each detail page and graceful empty states.

## ADDED Requirements

### Requirement: Parallel Aggregated Financial Summary
At `/`, the system SHALL compose all five financial domains in parallel for the authenticated user and render coordinated Balance Summary Cards, Pots (total saved + top 4), Transactions (latest 5), Budgets (donut chart + top 4 categories), and Recurring Bills (Paid, Total Upcoming, Due Soon) formatted in the user's active currency, with navigation links to each detail page.

#### Scenario: Aggregating and slicing across all five domains
- **WHEN** an authenticated user with 6 pots, 32 transactions, 5 budgets, and 8 recurring bills loads `/`
- **THEN** the Overview displays the user's current balance, income, and expenses; total saved across all 6 pots alongside only the top 4 pots; only the latest 5 transactions; the donut chart reflecting all budgets alongside up to 4 category rows; and the Paid, Total Upcoming, and Due Soon bill totals.

#### Scenario: Live reflection of mutations and currency preference
- **WHEN** a user mutates a pot or budget or updates their preferred display currency and navigates to `/`
- **THEN** all five Overview sections immediately reflect the updated figures formatted in the user's active currency.

### Requirement: Empty States, Responsive Layout, and Accessibility
The system SHALL render informative empty states with zero-value totals in the user's active currency when any section has no records, maintain readable responsive layouts across desktop, tablet, and mobile viewports, and keep all widget links and landmarks keyboard accessible.

#### Scenario: Empty account overview
- **WHEN** a user has no pots, no transactions, no budgets, and no recurring bills (or no balance record yet)
- **THEN** `/` renders without errors or broken charts, showing zero-value formatted totals (e.g., `R0.00`), an empty-ring donut fallback, and clear empty-state messages for each widget.

#### Scenario: Responsive two-column desktop and stacked mobile layout
- **WHEN** the user views `/` on desktop, tablet, and mobile viewports
- **THEN** Balance Summary Cards span 3 columns on tablet/desktop and stack on mobile, while desktop splits the widgets into a left column (Pots + Transactions) and right column (Budgets + Recurring Bills) that stack cleanly on smaller screens.
