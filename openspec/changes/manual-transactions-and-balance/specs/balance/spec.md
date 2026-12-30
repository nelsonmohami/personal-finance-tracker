## ADDED Requirements

### Requirement: Manual Account Balance Reconciliation
The system SHALL allow authenticated users to update their account's `current`, `income`, and `expenses` amounts (stored as non-negative integer minor units) from the Overview dashboard.

#### Scenario: Updating account balance with valid non-negative amounts
- **WHEN** an authenticated user submits valid non-negative decimal amounts for `current`, `income`, and `expenses`
- **THEN** the system persists the updated values in integer cents, updates `updatedAt`, revalidates `/` and `/pots`, and displays the updated formatted totals in the user's preferred currency.

#### Scenario: Rejecting negative or malformed balance amounts
- **WHEN** a user submits a negative value, blank value, or value with more than 2 decimal places for `current`, `income`, or `expenses`
- **THEN** the system rejects the update with a validation error targeting the invalid field(s) and leaves stored balance values unchanged.

### Requirement: Atomic Balance Synchronization for Transactions
The system SHALL keep `current`, `income`, and `expenses` synchronized with transaction creation, edits, and deletions while upholding the non-negative cash balance invariant.

#### Scenario: Applying an income transaction to balance
- **WHEN** a positive-amount (income) transaction is applied to the user's account balance
- **THEN** `current` and `income` each increase by the transaction amount and `expenses` remains unchanged.

#### Scenario: Applying an expense transaction within available balance
- **WHEN** a negative-amount (expense) transaction whose absolute amount is less than or equal to `current` is applied to the user's account balance
- **THEN** `current` decreases by the absolute amount, `expenses` increases by the absolute amount, and `income` remains unchanged.

#### Scenario: Rejecting an expense transaction exceeding available balance
- **WHEN** an expense transaction's absolute amount exceeds `current`
- **THEN** the operation fails with `InsufficientFundsError` containing available and requested amounts in cents, and no balance or transaction changes are persisted.

#### Scenario: Reverting a deleted transaction from balance
- **WHEN** a previously recorded transaction is deleted
- **THEN** deleting an expense increases `current` and decreases `expenses` (clamped at zero), and deleting an income decreases `current` and `income` (clamped at zero).

#### Scenario: Replacing an edited transaction amount on balance
- **WHEN** a transaction's amount or type (income vs. expense) is edited
- **THEN** the net delta is applied atomically to `current`, `income`, and `expenses`, rejecting the edit with `InsufficientFundsError` without mutating state if the resulting `current` would be negative.
