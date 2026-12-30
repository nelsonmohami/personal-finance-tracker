## ADDED Requirements

### Requirement: Transaction Provenance and External Deduplication Index
The `transactions` table SHALL store a `source` column constrained to `'manual'`, `'csv_import'`, `'pdf_import'`, or `'bank_sync'` (defaulting to `'manual'`) and a nullable `external_id` column with a partial unique index on `(user_id, external_id) WHERE external_id IS NOT NULL`.

#### Scenario: Existing and manual transactions default to manual provenance
- **WHEN** a manual transaction is inserted without specifying `source` or `external_id`
- **THEN** PostgreSQL stores `source = 'manual'` and `external_id = NULL`, and multiple manual transactions with `external_id = NULL` are permitted for the same user.

#### Scenario: Preventing duplicate external IDs per user while isolating across users
- **WHEN** two imported transactions for the same `user_id` share a non-null `external_id`
- **THEN** PostgreSQL enforces uniqueness on `(user_id, external_id)`, while two different users MAY each have a transaction with the same `external_id`.
