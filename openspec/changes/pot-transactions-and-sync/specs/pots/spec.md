## ADDED Requirements

### Requirement: Automatic Transaction Recording for Pot Deposits and Withdrawals
Moving money between `AccountBalance` and a `Pot` SHALL atomically record a corresponding `"Pots"` transaction in the user's ledger inside the same `UnitOfWork` transaction.

#### Scenario: Recording a transaction on pot deposit
- **WHEN** an authenticated user deposits amount `A` into pot `"Holiday"`
- **THEN** within a single `UnitOfWork`, `accountBalance.current` decreases by `A`, `pot.total` increases by `A`, and a transaction is saved with `category = "Pots"`, `name = "Transfer to Holiday"`, `amountCents = -A`, `source = "manual"`, and `date = clock.now()`.

#### Scenario: Recording a transaction on pot withdrawal
- **WHEN** an authenticated user withdraws amount `W` from pot `"Holiday"`
- **THEN** within a single `UnitOfWork`, `pot.total` decreases by `W`, `accountBalance.current` increases by `W`, and a transaction is saved with `category = "Pots"`, `name = "Withdrawal from Holiday"`, `amountCents = +W`, `source = "manual"`, and `date = clock.now()`.

### Requirement: Atomic Transfer Between Two Pots
The system SHALL allow authenticated users who own at least two savings pots to transfer funds directly from a source pot to a destination pot, atomically updating both pots and recording a `"Pots"` transaction without modifying `AccountBalance`.

#### Scenario: Transferring money between two pots
- **WHEN** an authenticated user transfers amount `T` (`0 < T <= sourcePot.total`) from `"Savings"` to `"Holiday"`
- **THEN** within a single `UnitOfWork`, `"Savings".total` decreases by `T`, `"Holiday".total` increases by `T`, `AccountBalance` remains unchanged, and a `"Pots"` transaction named `"Pot Transfer: Savings → Holiday"` is recorded.

#### Scenario: Rejecting invalid pot-to-pot transfers
- **WHEN** a user attempts to transfer to the same pot, transfer `<= 0`, or transfer more than `sourcePot.total`
- **THEN** the system rejects the request with `ValidationError` or `InsufficientPotFundsError` and leaves all pots and transactions unchanged.
