# Spec Delta

## Purpose

Defines per-user category budget management: unique category limits with positive integer-cent maximums and canonical themes, monthly spending and remaining calculations relative to the active reference date, latest category transactions with deep links, and responsive donut chart presentation.

## ADDED Requirements

### Requirement: Category Budget Invariants and CRUD
The system SHALL allow authenticated users to create, edit, and delete monthly spending budgets scoped to their account, enforcing at most one budget per canonical category, a strictly positive integer-cent maximum, and a valid canonical theme color.

#### Scenario: Creating a category budget
- **WHEN** an authenticated user submits an unused canonical category, a positive maximum spend, and a canonical theme color in the Add New Budget dialog
- **THEN** the budget persists for that user, the spending summary and donut chart recalculate immediately, and `/budgets` and `/` revalidate.

#### Scenario: Preventing duplicate category budgets
- **WHEN** a user attempts to create a budget or change an existing budget's category to one that already has a budget for their account
- **THEN** the system rejects the mutation with a duplicate-category error and displays an inline validation message, while the category selector marks already-budgeted categories as `"Already used"`.

#### Scenario: Editing and deleting a budget
- **WHEN** a user edits a budget's category, maximum spend, or theme color, or confirms deletion in the Delete Budget dialog
- **THEN** edits persist and recalculate progress/donut totals, and deletion removes only the budget record while leaving underlying transactions untouched.

#### Scenario: Cross-user budget isolation
- **WHEN** an authenticated user attempts to update or delete a budget owned by another user
- **THEN** the system rejects the request with a not-found error and makes no state changes.

### Requirement: Monthly Budget Spending and Latest Transactions
The system SHALL compute each budget's monthly `spent` amount by summing the absolute values of negative transactions in that category during the active reference date's UTC year and month, clamping `remaining` at zero and progress fill at 100%, while listing the latest 3 category transactions across all months.

#### Scenario: Calculating monthly spending, remaining amount, and progress fill
- **WHEN** a budget has a maximum of `R75.00` and the user has negative transactions totaling `R74.00` in that category during the reference month (plus older negative transactions in prior months and positive credits)
- **THEN** `spent` equals `R74.00`, `remaining` equals `R1.00`, progress fill reflects `98.67%`, and overspending clamps `remaining` to `R0.00` and bar fill to `100%`.

#### Scenario: Latest spending list and category deep link
- **WHEN** a category has transactions spanning multiple months
- **THEN** the budget card renders the 3 newest transactions across all months ordered newest first and provides a `"See All"` link to `/transactions?category=<url-encoded-category>`.

### Requirement: Donut Chart Summary, Theme Selection UX, and Accessibility
The system SHALL present a spending summary card with a donut chart (total spent vs. total limit in the user's active currency), mark already-assigned theme colors as `"Already used"` in budget dialogs, and keep all dialogs, menus, and controls keyboard accessible across desktop, tablet, and mobile viewports.

#### Scenario: Empty budgets state and currency formatting
- **WHEN** a user has no budgets configured or switches their preferred currency
- **THEN** `/budgets` renders an informative empty state with zero-value totals and input prefixes formatted in the user's active currency without failing or breaking the donut chart.

#### Scenario: Marking already-used theme colors and keyboard accessibility
- **WHEN** a user opens Add New Budget or Edit Budget using keyboard navigation
- **THEN** dialogs trap focus and close on `Escape`, validation errors appear inline near offending fields, and theme colors assigned to other budgets remain visible and labeled `"Already used"`.
