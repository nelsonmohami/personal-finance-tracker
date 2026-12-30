## ADDED Requirements

### Requirement: Clean-Slate Registration with Opt-In Sample Data
The system SHALL provision newly registered accounts at `/signup` with a clean financial slate by default (zero transactions, budgets, and pots, and an optional user-specified starting balance defaulting to `0.00`), while offering an opt-in choice to load sample starter data.

#### Scenario: Registering a new account with a clean slate and starting balance
- **WHEN** a visitor completes `/signup` without enabling sample data and enters a valid non-negative starting balance (e.g., `2500.00`)
- **THEN** the system creates the user account, initializes their `accountBalances` row with `currentCents = 250000`, `incomeCents = 0`, `expensesCents = 0` inside `UnitOfWork`, creates no starter transactions/budgets/pots, and redirects to `/`.

#### Scenario: Registering a new account with a clean slate and omitted starting balance
- **WHEN** a visitor completes `/signup` without enabling sample data and leaves starting balance blank
- **THEN** the system initializes their `accountBalances` row with `currentCents = 0`, `incomeCents = 0`, `expensesCents = 0` inside `UnitOfWork`.

#### Scenario: Registering a new account with sample starter data opted in
- **WHEN** a visitor completes `/signup` with the "Start with sample data" option enabled
- **THEN** the system seeds the starter balance, transactions, budgets, and savings pots inside `UnitOfWork` as before.

#### Scenario: Demo account remains pre-seeded
- **WHEN** a visitor clicks the Demo Account login action on `/login`
- **THEN** the shared demo account (`demo@finance.app`) continues to be provisioned with the full starter dataset.
