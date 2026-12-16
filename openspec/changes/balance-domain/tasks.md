# Tasks

## 1. Balance Domain Layer

- [x] 1.1 Implement `InsufficientFundsError` (`src/features/balance/domain/errors/insufficient-funds.error.ts`) extending `DomainError` with `code = "INSUFFICIENT_FUNDS"` and `{ availableCents, requestedCents }` metadata, `AccountBalance` (`src/features/balance/domain/entities/account-balance.ts`) enforcing non-negative `current`/`income`/`expenses` and `debit()`/`credit()` invariants, `AccountBalanceRepository` (`src/features/balance/domain/repositories/account-balance.repository.ts`) supporting optional `TransactionContext`, and barrel `src/features/balance/domain/index.ts`; verify `npx tsc --noEmit` and `npm run lint` pass with zero framework/ORM imports.
- [x] 1.2 Add unit tests in `src/features/balance/tests/domain/account-balance.test.ts` covering negative-balance rejection, `debit()` within balance and exact zeroing, `InsufficientFundsError` when exceeding balance without state mutation, zero/negative `debit()` and `credit()` `ValidationError`, and `credit()` increments; verify `npx vitest run src/features/balance/tests/domain/account-balance.test.ts` passes.

## 2. Balance Application Layer & Test Fakes

- [x] 2.1 Implement `AccountBalanceDto` (`src/features/balance/application/dtos/account-balance.dto.ts`), `GetAccountBalanceUseCase` (`src/features/balance/application/use-cases/get-account-balance.use-case.ts`) throwing `NotFoundError` when absent, and barrel `src/features/balance/application/index.ts`; verify `npx tsc --noEmit` and `npm run lint` pass.
- [x] 2.2 Implement `InMemoryAccountBalanceRepository` (`src/features/balance/tests/fakes/in-memory-account-balance.repository.ts`) and use-case unit tests in `src/features/balance/tests/application/get-account-balance.use-case.test.ts` verifying DTO mapping, `NotFoundError`, and cross-user isolation; verify `npx vitest run src/features/balance/tests/application/get-account-balance.use-case.test.ts` passes.

## 3. Balance Infrastructure & Composition Root Wiring

- [x] 3.1 Implement `AccountBalanceMapper` (`src/features/balance/infrastructure/mappers/account-balance.mapper.ts`), `DrizzleAccountBalanceRepository` (`src/features/balance/infrastructure/drizzle-account-balance.repository.ts`) using `resolveDbClient` and `onConflictDoUpdate` on `user_id`, and barrel `src/features/balance/infrastructure/index.ts`; register `accountBalanceRepository` and `getAccountBalanceUseCase` in `src/infrastructure/container.ts`; verify `npx tsc --noEmit` and `npm run lint` pass.
- [x] 3.2 Add mapper and repository tests in `src/features/balance/tests/infrastructure/drizzle-account-balance.repository.test.ts` verifying `AccountBalanceMapper` round-trips plus PostgreSQL `save`, `findByUserId`, `DrizzleUnitOfWork` rollback, and `CHECK(current_cents >= 0)` enforcement; run `npm test`, `npx tsc --noEmit`, and `npm run lint` and verify all pass.
