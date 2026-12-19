# Spec Delta

## Purpose

Defines per-user savings pot management: pot CRUD with 1–30 character names, positive targets, canonical themes, atomic deposit and withdrawal transfers with AccountBalance via UnitOfWork, live two-tone progress previews, and automatic balance refunds on pot deletion.

## ADDED Requirements

### Requirement: Savings Pot Invariants and CRUD
The system SHALL allow authenticated users to create, view, edit, and delete savings pots scoped to their account, enforcing trimmed names of 1 to 30 characters, strictly positive integer-cent targets, non-negative saved totals starting at 0, and canonical theme colors.

#### Scenario: Creating and editing a savings pot
- **WHEN** an authenticated user submits a valid pot name (`1..30` chars), positive target amount, and canonical theme color
- **THEN** the pot persists starting at `0` saved (`R0.00` for default `ZAR`), `/pots` and `/` revalidate, and editing name, target, or theme updates the record while preserving saved funds.

#### Scenario: Enforcing name bounds and theme selection UX
- **WHEN** a user types into the pot name input or opens the theme selector in Add/Edit Pot
- **THEN** the form displays a live `"X characters left"` counter, rejects blank names or names over 30 characters with inline validation, and labels theme colors already used by other pots as `"Already used"`.

#### Scenario: Cross-user pot isolation
- **WHEN** an authenticated user attempts to edit, transfer funds on, or delete a pot belonging to another user
- **THEN** the system rejects the request with a not-found error without modifying any pot or balance.

### Requirement: Atomic Deposit and Withdrawal Transfers with Live Preview
The system SHALL execute pot deposits and withdrawals atomically inside a transactional boundary alongside `AccountBalance`, rejecting transfers exceeding available balance or pot funds while displaying a live two-tone progress preview before confirmation.

#### Scenario: Adding money to a pot with live preview
- **WHEN** a user enters a positive deposit amount `A <= accountBalance.current` in the Add Money dialog
- **THEN** the dialog previews the projected new saved total, projected percentage, and two-tone progress bar (existing saved + green addition segment), and confirming atomically decreases `accountBalance.current` by `A` and increases `pot.total` by `A`.

#### Scenario: Rejecting deposit exceeding available balance
- **WHEN** a user attempts to deposit an amount greater than `accountBalance.current`
- **THEN** the transfer fails with an insufficient-funds error displaying available balance inline and leaves both `accountBalance` and `pot` unchanged.

#### Scenario: Withdrawing money from a pot with live preview
- **WHEN** a user enters a positive withdrawal amount `W <= pot.total` in the Withdraw dialog
- **THEN** the dialog previews the projected remaining total, percentage, and two-tone progress bar (remaining saved + red withdrawal segment), and confirming atomically decreases `pot.total` by `W` and increases `accountBalance.current` by `W`.

#### Scenario: Rejecting withdrawal exceeding pot balance
- **WHEN** a user attempts to withdraw an amount greater than `pot.total`
- **THEN** the transfer fails with an insufficient-pot-funds error displaying available pot funds inline and leaves both `pot` and `accountBalance` unchanged.

### Requirement: Refund on Pot Deletion
The system SHALL credit any remaining saved funds on a deleted pot back to the user's `AccountBalance` inside the same atomic transaction that deletes the pot.

#### Scenario: Deleting a pot holding saved funds
- **WHEN** an authenticated user confirms deletion of a pot with `total > 0`
- **THEN** `accountBalance.current` increases by `pot.total` and the pot is deleted atomically; if either write fails, both roll back.
