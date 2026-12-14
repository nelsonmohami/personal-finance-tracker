# Design

## Context

See `proposal.md` for motivation and scope. `balance` builds on `shared-domain-kernel` (`Money`, `DomainError`, `ValidationError`, `NotFoundError`) and `database-infrastructure` (`account_balances` Drizzle table, `TransactionContext`, `resolveDbClient`, `container.ts`).

Repository constraints shaping this design:
- `eslint.config.mjs` enforces `eslint-plugin-boundaries`:
  - `src/features/balance/domain` may only import `shared-domain` and own `feature-domain`.
  - `src/features/balance/application` may only import `shared-domain`, `shared-application`, and own `feature-domain`/`feature-application`.
  - `src/features/pots/application` is explicitly permitted to import `src/features/balance/domain` (for `AccountBalanceRepository` and `InsufficientFundsError`), and `src/features/overview/application` may import `feature-application`/`feature-domain` (for `GetAccountBalanceUseCase`).
  - `src/features/balance/tests/fakes` may be imported by peer `feature-tests` (`pots`, `overview`).

## Goals / Non-Goals

**Goals:**
- Model `AccountBalance` as a pure TypeScript aggregate enforcing `current >= 0`, `income >= 0`, and `expenses >= 0` invariants.
- Expose `AccountBalanceRepository` with optional `tx?: TransactionContext` so `pots` transfer use cases (`DepositToPot`, `WithdrawFromPot`, `DeletePot`) share one database transaction with `AccountBalance` updates.
- Provide `GetAccountBalanceUseCase` returning an immutable `AccountBalanceDto` scoped to `userId`.
- Provide `InMemoryAccountBalanceRepository` and thorough unit/integration tests covering domain invariants, use-case scoping, mapper round-trips, and DB constraint enforcement.

**Non-Goals:**
- Building `BalanceSummaryCards` React UI (deferred to `overview`).
- Implementing pot transfer use cases (deferred to `pots`).

## Decisions

### 1. Module Layout Matching `ARCHITECTURE.md` & `eslint.config.mjs`
```text
src/features/balance/
├── domain/
│   ├── entities/account-balance.ts
│   ├── errors/insufficient-funds.error.ts
│   ├── repositories/account-balance.repository.ts
│   └── index.ts
├── application/
│   ├── dtos/account-balance.dto.ts
│   ├── use-cases/get-account-balance.use-case.ts
│   └── index.ts
├── infrastructure/
│   ├── mappers/account-balance.mapper.ts
│   ├── drizzle-account-balance.repository.ts
│   └── index.ts
└── tests/
    ├── fakes/in-memory-account-balance.repository.ts
    ├── domain/account-balance.test.ts
    ├── application/get-account-balance.use-case.test.ts
    └── infrastructure/drizzle-account-balance.repository.test.ts
```
- **Rationale**: Exact alignment with `ARCHITECTURE.md` Section 5 and `eslint.config.mjs` element capture rules, while using Drizzle naming (`drizzle-account-balance.repository.ts`).

### 2. Mutable Entity State vs Immutable Return on `AccountBalance`
`AccountBalance` validates `current`, `income`, and `expenses` (`>= 0`) in its private constructor / `create()` / `reconstitute()` factories and mutates its private fields in `debit(amount, now)` and `credit(amount, now)` only after invariant checks pass, keeping `InsufficientFundsError` and `ValidationError` atomic (no partial state update on throw). Public getters return immutable `Money` instances and a defensive copy of `updatedAt`.
- **Rationale**: Matches `SPEC.md` Section 3.2 (`accountBalance.debit(amount)` updates `current` on the aggregate instance inside a `UnitOfWork` workflow before `repo.save(accountBalance, tx)`), while keeping `Money` value objects immutable.
- **Alternative considered**: Returning a new `AccountBalance` instance from `debit`/`credit` — rejected because `SPEC.md` Section 3.2 specifies in-place aggregate state transitions (`accountBalance.debit(amount)` → `current` decreases).

### 3. `AccountBalanceRepository` Upsert / Save Semantics with `TransactionContext`
`AccountBalanceRepository` exposes `findByUserId(userId: string, tx?: TransactionContext): Promise<AccountBalance | null>` and `save(balance: AccountBalance, tx?: TransactionContext): Promise<void>`.
In `DrizzleAccountBalanceRepository`, `save()` resolves the active executor via `resolveDbClient(this.db, tx)` and performs an atomic upsert (`onConflictDoUpdate` on `account_balances.user_id`) updating `current_cents` and `updated_at`.
- **Rationale**: `onConflictDoUpdate` on `user_id` works identically for initial persistence and balance updates inside `DrizzleUnitOfWork` transactions without separate `insert`/`update` repository methods.
- **Alternative considered**: Separate `create` and `update` methods — rejected as unnecessary given the `1:1` `UNIQUE(user_id)` constraint on `account_balances`.

## Risks / Trade-offs

- **Concurrent pot transfers updating the same `account_balances` row** → PostgreSQL row-level locking on `UPDATE` inside `DrizzleUnitOfWork` serializes concurrent writes on the same `user_id` row, and `CHECK(current_cents >= 0)` acts as a database-level safety net alongside `AccountBalance.debit()`.
- **Clock dependency inside `debit`/`credit`** → Accepting an optional `now: Date = new Date()` parameter lets use cases pass `Clock.now()` deterministically in tests while keeping `AccountBalance` free of application-port imports.
