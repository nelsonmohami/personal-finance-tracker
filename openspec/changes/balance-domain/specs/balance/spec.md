# Spec Delta

## Purpose

Defines the per-user account balance tracking invariants, non-negative debit and positive credit behavior, strict user scoping, and transactional persistence contracts.

## ADDED Requirements

### Requirement: Non-Negative Account Balance Invariants
The system SHALL maintain one account balance record per user containing `current`, `income`, and `expenses` amounts in integer minor units (cents), rejecting any negative balance component on creation or reconstitution.

#### Scenario: Rejecting negative monetary fields
- **WHEN** an account balance is constructed with a negative `current`, `income`, or `expenses` amount
- **THEN** the system rejects creation with a validation error.

### Requirement: Balance Debit and Credit Operations
The system SHALL allow debiting and crediting positive integer-cent amounts against a user's `current` balance while guaranteeing `current` never drops below `0`.

#### Scenario: Debit within available balance
- **WHEN** a debit is requested for a positive amount less than or equal to the current balance
- **THEN** the current balance decreases by the debited amount and the updated timestamp advances.

#### Scenario: Debit exceeding available balance
- **WHEN** a debit is requested for an amount greater than the current balance
- **THEN** the system rejects the debit with an `InsufficientFundsError` carrying the available and requested cent amounts and leaves the current balance unchanged.

#### Scenario: Rejecting non-positive debit or credit amounts
- **WHEN** a debit or credit is requested with `0` or a negative monetary amount
- **THEN** the system rejects the operation with a validation error and leaves the current balance unchanged.

#### Scenario: Credit to balance
- **WHEN** a credit is requested for a positive amount
- **THEN** the current balance increases by the credited amount and the updated timestamp advances.

### Requirement: Scoped Balance Retrieval and Transactional Persistence
The system SHALL retrieve and persist a user's account balance strictly scoped to the authenticated user identifier and support atomic participation inside multi-aggregate transactions.

#### Scenario: Retrieving an existing user's balance
- **WHEN** the balance is requested for a user who owns an account balance record
- **THEN** the system returns the user's `current`, `income`, and `expenses` amounts in integer cents along with the last updated timestamp.

#### Scenario: Missing balance record for user
- **WHEN** the balance is requested for a user identifier with no corresponding balance record
- **THEN** the system fails with a `NotFoundError` without exposing any other user's balance.
