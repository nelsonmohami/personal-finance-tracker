## ADDED Requirements

### Requirement: Bank and Statement Pot Sync with Legitimacy Confirmation
Syncing `"Pots"` category transactions into savings pots SHALL apply only when importing from a linked bank or uploaded statement (`csv_import`, `pdf_import`, or `bank_sync`), and SHALL require explicit user confirmation via quick **Yes / No** controls before any `"Pots"` row is added or synced.

#### Scenario: Detecting and confirming a legitimate pot transaction during statement import
- **WHEN** an authenticated user uploads a bank statement containing a row matching a savings pot (or categorized as `"Pots"`)
- **THEN** the Review step flags the row with quick **Yes** / **No** legitimacy confirmation buttons and a target pot selector;
- **AND** clicking **Yes** marks the row confirmed so importing persists the `"Pots"` transaction and atomically updates the selected pot's total inside `UnitOfWork`.

#### Scenario: Declining an unconfirmed or illegitimate pot transaction
- **WHEN** the user clicks **No** on a candidate `"Pots"` row (or leaves it unconfirmed)
- **THEN** the row is excluded from import (and server-side validation rejects any unconfirmed `"Pots"` row) so neither the transaction nor any pot balance changes.

#### Scenario: Preventing manual transactions from auto-syncing pots
- **WHEN** a user creates a manual transaction via the manual transaction form
- **THEN** pot-sync confirmation and automatic pot balance mutation are not applied (pot movements are initiated from `/pots`).

### Requirement: Duplicate Prevention for Synced Pot Transactions
The system SHALL NOT sync or re-add any `"Pots"` statement transaction that was already added — whether from a prior statement import (`external_id`) or from an already-recorded manual pot transaction matching the same user, date (`YYYY-MM-DD`), and amount (`amountCents`).

#### Scenario: Skipping a pot statement row already recorded manually in the app
- **WHEN** a user deposits `R500.00` to `"Holiday"` in the app on `2027-01-10` (recording a `"Pots"` transaction of `-50000` cents) and later imports a bank statement containing a confirmed `"Pots"` transfer of `-50000` cents on `2027-01-10`
- **THEN** `ImportTransactionsUseCase` detects the existing `"Pots"` transaction for that date and amount, skips inserting the duplicate and skips mutating `"Holiday"`'s total again, and counts the row in `skippedCount`.

#### Scenario: Skipping a pot statement row already imported from a previous statement
- **WHEN** a user re-imports an overlapping PDF or CSV statement containing a previously synced `"Pots"` row
- **THEN** the row's deterministic `external_id` matches the existing record and is skipped cleanly without duplicating the transaction or pot update.
