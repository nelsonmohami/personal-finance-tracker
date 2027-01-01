## ADDED Requirements

### Requirement: Pots Category Database Check Constraint
PostgreSQL `CHECK` constraints on `transactions.category` and `budgets.category` SHALL accept `"Pots"` alongside the existing 10 canonical categories.

#### Scenario: Persisting a transaction with category Pots
- **WHEN** a transaction row is inserted with `category = 'Pots'`
- **THEN** PostgreSQL accepts the row and indexes it normally by `(user_id, category, date DESC)`.
