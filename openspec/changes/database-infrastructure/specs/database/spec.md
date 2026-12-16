# Spec Delta

## Purpose

Defines the PostgreSQL persistence contracts, integer-cent data integrity constraints, per-user isolation and cascading deletion guarantees, atomic transactional execution boundary, idempotent starter-dataset provisioning, and local PostgreSQL runtime provisioning.

## ADDED Requirements

### Requirement: Local PostgreSQL Development Provisioning
The system SHALL provide a local PostgreSQL service definition with persistent volume storage, readiness health checking, and documented environment configuration so developers and automated test suites can run migrations and queries locally without external hosted dependencies.

#### Scenario: Starting local PostgreSQL database service
- **WHEN** a developer starts the local database service definition
- **THEN** PostgreSQL listens on the configured port, persists data across container restarts using a named volume, and reports ready status once accepting connections.

### Requirement: Per-User Financial and Auth Persistence Schema
The system SHALL persist user accounts, authentication sessions/credentials, account balances, transactions, budgets, and savings pots in PostgreSQL with every monetary column stored as an integer minor-unit (cent) value, timezone-aware timestamps, and foreign keys scoped to the owning user with cascading deletion.

#### Scenario: Enforcing currency and uniqueness constraints on user records
- **WHEN** a user record is created without a currency preference
- **THEN** the persisted currency defaults to `"ZAR"`, duplicate email addresses are rejected, and any currency outside `"ZAR"`, `"USD"`, `"EUR"`, or `"GBP"` is rejected.

#### Scenario: Enforcing integer-cent and non-negative balance invariants
- **WHEN** an account balance record is persisted
- **THEN** only one balance record may exist per user, and `current_cents`, `income_cents`, and `expenses_cents` reject negative values.

#### Scenario: Enforcing budget category uniqueness and positive limits
- **WHEN** budget records are persisted for a user
- **THEN** only canonical categories are accepted, `maximum_cents` must be strictly greater than `0`, and attempting to persist a second budget for the same user and category is rejected.

#### Scenario: Enforcing savings pot name, target, and non-negative total constraints
- **WHEN** a savings pot record is persisted
- **THEN** its trimmed name must be between `1` and `30` characters, `target_cents` must be strictly greater than `0`, and `total_cents` defaults to `0` and rejects negative values.

#### Scenario: Cascading cleanup on user deletion
- **WHEN** a user record is deleted
- **THEN** all associated authentication sessions, credential accounts, account balances, transactions, budgets, and savings pots belonging to that user are automatically removed.

### Requirement: Atomic Transactional Execution Boundary
The system SHALL execute multi-step persistence workflows inside an atomic database transaction boundary so that all writes commit together or roll back completely on any failure.

#### Scenario: Rolling back partial writes on failure
- **WHEN** a transactional workflow persists an initial record and a subsequent operation inside the same transaction throws an error
- **THEN** the entire transaction rolls back and none of the writes persist in PostgreSQL.

### Requirement: Idempotent Starter Dataset Provisioning
The system SHALL provision newly created accounts with a deterministic starter dataset scoped to the user—including an initial account balance, categorized transactions spanning June through August 2024 with the latest transaction on `2024-08-19`, category budgets, and savings pots—inside a transactional boundary without duplicating records if invoked more than once for the same user.

#### Scenario: Provisioning starter financial data for a new user
- **WHEN** starter data provisioning runs for a newly created user
- **THEN** the user receives an initial account balance (`current = 483600`, `income = 381425`, `expenses = 170050` cents), canonical budgets, canonical savings pots, and transactions whose latest timestamp is `2024-08-19T14:23:11Z` including recurring monthly vendor bills across June, July, and August 2024.

#### Scenario: Re-running starter provisioning for an already-seeded user
- **WHEN** starter data provisioning is invoked again for a user who already has an account balance record
- **THEN** the operation completes as a no-op without inserting duplicate balances, transactions, budgets, or pots.
