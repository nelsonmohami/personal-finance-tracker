## ADDED Requirements

### Requirement: Financial Data Reset on Profile
The system SHALL allow authenticated non-demo users to reset their financial data from `/profile` after explicit confirmation, removing all transactions, budgets, and savings pots and resetting `accountBalances` to zero without deleting their user account or session.

#### Scenario: Confirming financial data reset
- **WHEN** an authenticated non-demo user confirms the Reset Financial Data dialog on `/profile`
- **THEN** the system atomically deletes all `transactions`, `budgets`, and `pots` owned by that user, sets their `accountBalances` (`current`, `income`, `expenses`) to `0` inside `UnitOfWork`, revalidates all dashboard routes, and shows a confirmation toast.

#### Scenario: Demo account reset protection
- **WHEN** the authenticated user is the shared demo account (`demo@finance.app`)
- **THEN** the Reset Financial Data action is disabled in the UI and rejected server-side so shared demo data remains intact.
