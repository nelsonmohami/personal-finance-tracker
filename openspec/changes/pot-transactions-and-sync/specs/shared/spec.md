## ADDED Requirements

### Requirement: Pots Canonical Transaction Category
The system SHALL include `"Pots"` in the canonical `TRANSACTION_CATEGORIES` catalog so pot deposits, withdrawals, pot-to-pot transfers, and bank/statement-synced pot transactions can be categorized, filtered, and persisted consistently.

#### Scenario: Creating a TransactionCategory for Pots
- **WHEN** `TransactionCategory.create("Pots")` is called
- **THEN** it returns a valid `TransactionCategory` instance with `value === "Pots"`.
