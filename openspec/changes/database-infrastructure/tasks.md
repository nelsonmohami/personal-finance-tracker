# Tasks

## 1. Local PostgreSQL & Drizzle Tooling Setup

- [x] 1.1 Create `docker-compose.yml` with a `postgres` (`postgres:16-alpine`) service on port `5432`, persistent `postgres_data` volume, `pg_isready` healthcheck, and default local credentials (`postgres`/`postgres`/`personal_finance_tracker`), plus `.env.example` documenting `DATABASE_URL`, `DATABASE_URL_POOLED`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL` without modifying `.env`; verify `docker compose config` succeeds.
- [x] 1.2 Install `drizzle-orm` and `pg` (runtime) plus `drizzle-kit`, `@types/pg`, and `tsx` (dev) in `package.json`, add `db:generate`, `db:migrate`, `db:push`, `db:studio`, `db:up`, and `db:down` scripts, and create `drizzle.config.ts` targeting `src/infrastructure/db/schema/index.ts` and outputting migrations to `drizzle/`; verify `npx drizzle-kit --help` succeeds.

## 2. Shared Application Ports & Deterministic Test Fakes

- [x] 2.1 Implement shared application ports under `src/shared/application/ports/` (`TransactionContext` and `UnitOfWork` in `unit-of-work.ts`, `Clock` in `clock.ts`, `UserSeederPort` in `user-seeder.port.ts`, and `index.ts`) with zero Drizzle or Next.js imports; verify `npx tsc --noEmit` and `npm run lint` pass with zero boundary violations.
- [x] 2.2 Implement deterministic shared fakes under `src/shared/tests/fakes/` (`InMemoryUnitOfWork`, `FixedClock`, `FakeUserSeeder`, and `index.ts`) plus unit tests in `src/shared/tests/application/shared-fakes.test.ts` verifying pass-through execution, rollback simulation, fixed timestamps, and seeder call tracking; verify `npx vitest run src/shared/tests/application/shared-fakes.test.ts` passes.

## 3. PostgreSQL Drizzle Schema & Initial Migrations

- [x] 3.1 Define Better Auth-compatible auth tables (`users`, `sessions`, `accounts`, `verifications`) in `src/infrastructure/db/schema/auth.ts` using lowercase `snake_case`, `timestamptz`, foreign-key indexes with `ON DELETE CASCADE`, and `users.currency` defaulting to `'ZAR'` with `CHECK(currency IN ('ZAR', 'USD', 'EUR', 'GBP'))`; verify `npx tsc --noEmit` passes.
- [x] 3.2 Define financial tables (`account_balances`, `transactions`, `budgets`, `pots`) in `src/infrastructure/db/schema/finance.ts` and export unified schema + relations in `src/infrastructure/db/schema/index.ts` using `bigint({ mode: "number" })` for all `*_cents` columns, `CHECK` constraints (`current_cents >= 0`, `maximum_cents > 0`, `target_cents > 0`, `total_cents >= 0`, canonical categories, trimmed pot name length `1..30`), `UNIQUE(user_id, category)` on `budgets`, `UNIQUE(user_id)` on `account_balances`, and all required composite indexes; verify `npx tsc --noEmit` passes.
- [x] 3.3 Generate the initial SQL migration under `drizzle/` via `npm run db:generate` and verify migration SQL includes all tables, foreign keys, `CHECK` constraints, and indexes matching `SPEC.md` Section 4.

## 4. Database Client, UnitOfWork, Starter Seeder & Composition Root

- [x] 4.1 Implement `src/infrastructure/db/client.ts` (singleton `pg.Pool` cached on `globalThis` in non-production using `DATABASE_URL_POOLED ?? DATABASE_URL` + `drizzle(pool, { schema })`), `src/infrastructure/db/unit-of-work.ts` (`DrizzleUnitOfWork` and `resolveDbClient`), and `src/infrastructure/db/system-clock.ts` (`SystemClock`); verify `npx tsc --noEmit` and `npm run lint` pass.
- [x] 4.2 Author deterministic integer-cent starter dataset in `src/infrastructure/seed/starter-dataset.ts` (balance `483600`/`381425`/`170050`, 4 canonical budgets, 5 canonical pots, and transactions spanning June–August 2024 ending `2024-08-19T14:23:11Z` across all 10 categories with recurring bills) and `DrizzleUserSeeder` in `src/infrastructure/seed/user-seeder.ts` (idempotent batch insert inside `tx` or a transaction); add unit tests in `src/infrastructure/seed/starter-dataset.test.ts` validating all amounts, categories, themes, and latest transaction date against shared domain value objects and verify Vitest passes.
- [x] 4.3 Create the Composition Root in `src/infrastructure/container.ts` wiring `db`, `unitOfWork`, `clock`, and `userSeeder` cleanly within `eslint-plugin-boundaries` (`container` file category); verify `npx tsc --noEmit` and `npm run lint` pass.

## 5. Documentation Alignment & PostgreSQL Integration Verification

- [x] 5.1 Update `ARCHITECTURE.md` and `README.md` to replace all `Prisma` and `prisma-*.repository.ts` references with `Drizzle` and `drizzle-*.repository.ts`; verify `grep -rn -i prisma ARCHITECTURE.md README.md` returns zero matches.
- [x] 5.2 Add PostgreSQL integration tests in `src/infrastructure/db/tests/database-infrastructure.integration.test.ts` verifying migrations/schema constraints (`users.currency`, `budgets` unique category, `pots` positive target and name bounds, `account_balances` non-negative check), `ON DELETE CASCADE`, `DrizzleUnitOfWork` commit/rollback, and `DrizzleUserSeeder` idempotency against the Docker `postgres` service; run `npm run db:up`, `npm run db:migrate`, `npm test`, `npx tsc --noEmit`, and `npm run lint` and verify all checks pass.
