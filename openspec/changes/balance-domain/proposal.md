# Proposal

## Why

The Overview dashboard (`overview`) and Savings Pots (`pots`) atomic transfers require an authoritative `AccountBalance` aggregate that enforces non-negative cash balance invariants and participates in transactional `UnitOfWork` persistence. Implementing the `balance` bounded context now establishes the domain rules, application query contract, Drizzle repository adapter, and reusable test fakes ahead of `pots` and `overview` work.

## What Changes

- Implement the `balance` domain layer (`src/features/balance/domain/`) in pure TypeScript:
  - `InsufficientFundsError` extending `DomainError` with machine-readable code `"INSUFFICIENT_FUNDS"` and `{ availableCents, requestedCents }` metadata.
  - `AccountBalance` aggregate encapsulating `current`, `income`, and `expenses` (`Money` value objects) with non-negative construction invariants and `debit()` / `credit()` domain operations.
  - `AccountBalanceRepository` port supporting optional `TransactionContext` participation for atomic cross-aggregate updates.
- Implement the `balance` application layer (`src/features/balance/application/`):
  - `AccountBalanceDto` and `GetAccountBalanceUseCase` scoped strictly by `userId`.
- Implement the `balance` infrastructure layer (`src/features/balance/infrastructure/`):
  - `AccountBalanceMapper` and `DrizzleAccountBalanceRepository` participating in `DrizzleUnitOfWork` via `resolveDbClient`.
  - Wire `accountBalanceRepository` and `getAccountBalanceUseCase` into `src/infrastructure/container.ts`.
- Add colocated tests and reusable test doubles under `src/features/balance/tests/` (`fakes/in-memory-account-balance.repository.ts`, `domain/`, `application/`, and `infrastructure/`).

### Out of Scope

- Overview `BalanceSummaryCards` presentation UI components (deferred to the Overview dashboard feature).
- Pot deposit, withdrawal, and deletion-refund orchestration (`DepositToPotUseCase`, `WithdrawFromPotUseCase`, `DeletePotUseCase`), which live in the `pots` bounded context.

## Capabilities

### New Capabilities
- `balance`: Per-user account balance tracking (`current`, `income`, `expenses` in integer cents), non-negative debit/credit domain invariants, and transactional persistence port/adapter.

### Modified Capabilities
<!-- None -->

## Impact

- **New code**: `src/features/balance/{domain,application,infrastructure,tests}/**`.
- **Modified code**: `src/infrastructure/container.ts` (adds `accountBalanceRepository` and `getAccountBalanceUseCase`).
- **Prerequisites**: Depends on `shared-domain-kernel` (`Money`, `DomainError`, `ValidationError`, `NotFoundError`) and `database-infrastructure` (`account_balances` table, `TransactionContext`, `resolveDbClient`, `container.ts`).
- **Downstream consumers**: `pots` application use cases import `AccountBalanceRepository` and `InsufficientFundsError` from `@/features/balance/domain`; `overview` calls `GetAccountBalanceUseCase`; downstream tests reuse `InMemoryAccountBalanceRepository`.
