# Proposal

## Why

All Phase 2 and downstream feature contexts (`identity`, `balance`, `transactions`, `budgets`, `pots`, `recurring-bills`, and `overview`) require a PostgreSQL persistence foundation, a transactional `UnitOfWork` boundary, automatic starter-dataset seeding, and a Composition Root before domain aggregates and authentication can be persisted reliably. Establishing local Docker PostgreSQL, Drizzle ORM schema and migrations, shared application ports, and the Drizzle starter seeder now provides deterministic integer-cent persistence and atomic transaction support aligned with `SPEC.md` Section 4 and `eslint.config.mjs`.

## What Changes

- Add a `docker-compose.yml` defining a local development `postgres` service (`postgres:16-alpine`) with persistent named volume storage, healthcheck, and a documented `.env.example` (without overwriting local `.env`).
- Configure Drizzle ORM (`drizzle-orm`, `pg`, `drizzle-kit`, `drizzle.config.ts`) and database npm scripts (`db:generate`, `db:migrate`, `db:push`, `db:studio`, `db:up`, `db:down`).
- Define PostgreSQL Drizzle tables and initial SQL migrations under `src/infrastructure/db/schema/` and `drizzle/`:
  - Better Auth Drizzle adapter tables (`users`, `sessions`, `accounts`, `verifications`) with `users.currency` defaulting to `'ZAR'` and constrained to `('ZAR', 'USD', 'EUR', 'GBP')`.
  - Financial domain tables (`account_balances`, `transactions`, `budgets`, `pots`) storing all monetary values as 64-bit integer cents (`bigint`) with `CHECK` constraints, `UNIQUE` constraints, foreign-key indexes, and `ON DELETE CASCADE` on user ownership.
- Introduce shared cross-cutting application ports under `src/shared/application/ports/` (`TransactionContext`, `UnitOfWork`, `Clock`, `UserSeederPort`) and deterministic test fakes under `src/shared/tests/fakes/` (`InMemoryUnitOfWork`, `FixedClock`, `FakeUserSeeder`).
- Implement `src/infrastructure/db/client.ts`, `DrizzleUnitOfWork` (`src/infrastructure/db/unit-of-work.ts`), `SystemClock` (`src/infrastructure/db/system-clock.ts`), deterministic `starter-dataset.ts` + `DrizzleUserSeeder` (`src/infrastructure/seed/`), and the Composition Root (`src/infrastructure/container.ts`).
- Update Prisma placeholder references in `ARCHITECTURE.md` and `README.md` to reflect Drizzle ORM (`drizzle-*.repository.ts`).
- Add unit tests for shared fakes and starter-dataset domain-invariant compliance, plus PostgreSQL integration tests for schema constraints, cascade deletes, `DrizzleUnitOfWork` commit/rollback, and `DrizzleUserSeeder` idempotency.

### Out of Scope

- Feature bounded-context domain entities, repository implementations, and use cases (`balance`, `identity`, `transactions`, `budgets`, `pots`, `recurring-bills`, `overview`).
- Better Auth runtime configuration, `/api/auth/[...all]` route handler, login/signup UI, and `(dashboard)` route protection (covered by `identity-auth`).

## Capabilities

### New Capabilities
- `database`: PostgreSQL schema, Drizzle ORM persistence, migrations, transactional `UnitOfWork` boundary, shared application ports (`Clock`, `UserSeederPort`), idempotent starter-dataset seeding, Composition Root wiring, and local Docker PostgreSQL setup.

### Modified Capabilities
<!-- None — this capability establishes the persistence layer referenced by upcoming feature changes. -->

## Impact

- **New code & config**: `docker-compose.yml`, `.env.example`, `drizzle.config.ts`, `drizzle/`, `src/shared/application/ports/`, `src/shared/tests/fakes/`, `src/infrastructure/` (`db/`, `seed/`, `container.ts`), and colocated unit/integration tests.
- **Dependencies**: Adds `drizzle-orm` and `pg` (runtime), plus `drizzle-kit`, `@types/pg`, and `tsx` (dev).
- **Documentation**: Updates `ARCHITECTURE.md` and `README.md` ORM references from Prisma to Drizzle.
- **Downstream consumers**: `balance-domain`, `identity-auth`, and all subsequent Phase 3–5 features depend on the schema, `TransactionContext`, `UnitOfWork`, `UserSeederPort`, and `container.ts` established here.
