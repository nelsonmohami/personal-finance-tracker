## ADDED Requirements

### Requirement: Manual Transaction Creation
The system SHALL allow authenticated users to create new income or expense transactions from `/` and `/transactions` with a recipient/sender name, canonical category, transaction type (`expense` or `income`), positive decimal amount, date, and optional recurring flag.

#### Scenario: Creating an expense transaction
- **WHEN** an authenticated user submits a valid expense transaction whose amount does not exceed their current balance
- **THEN** the system persists the transaction with a negative `amountCents`, atomically debits `current` and increments `expenses` inside `UnitOfWork`, and revalidates `/`, `/transactions`, `/budgets`, and `/recurring-bills`.

#### Scenario: Creating an income transaction
- **WHEN** an authenticated user submits a valid income transaction
- **THEN** the system persists the transaction with a positive `amountCents`, atomically credits `current` and increments `income` inside `UnitOfWork`, and revalidates affected dashboard routes.

#### Scenario: Creating a recurring transaction
- **WHEN** an authenticated user marks a new transaction as recurring
- **THEN** the persisted transaction has `recurring = true` and appears in the `/recurring-bills` ledger and Overview recurring bills summary according to `ReferenceDatePolicy`.

#### Scenario: Rejecting invalid transaction input
- **WHEN** a user submits a blank name, name exceeding 80 characters, unsupported category, zero or negative amount, or invalid date
- **THEN** the system prevents persistence and returns inline field-level validation errors.

### Requirement: Manual Transaction Editing
The system SHALL allow authenticated users to edit their own existing transactions (name, category, type, amount, date, and recurring flag) from `/transactions`, scoped strictly by `userId`.

#### Scenario: Updating a transaction and synchronizing balance
- **WHEN** an authenticated user edits a transaction they own and changes its amount or type
- **THEN** the system atomically updates the transaction and applies the net balance delta inside `UnitOfWork`, revalidating `/`, `/transactions`, `/budgets`, and `/recurring-bills`.

#### Scenario: Cross-user edit isolation
- **WHEN** an authenticated user attempts to edit a transaction that does not exist or belongs to another user
- **THEN** the system rejects the request with `NotFoundError` and makes no changes.

### Requirement: Manual Transaction Deletion
The system SHALL allow authenticated users to permanently delete their own transactions after confirmation, reverting the transaction's balance impact atomically.

#### Scenario: Confirming transaction deletion
- **WHEN** an authenticated user confirms deletion of a transaction they own
- **THEN** the system atomically deletes the transaction and reverts its impact on `accountBalances` inside `UnitOfWork`, revalidating `/`, `/transactions`, `/budgets`, and `/recurring-bills`.

#### Scenario: Cross-user delete isolation
- **WHEN** an authenticated user attempts to delete a transaction that does not exist or belongs to another user
- **THEN** the system rejects the request with `NotFoundError` and makes no changes.
