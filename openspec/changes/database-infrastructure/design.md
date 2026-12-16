# Design

## Context

See `proposal.md` for motivation and scope. Currently, the repository contains `src/shared/domain/` (from `shared-domain-kernel`) and `src/app/` shell routes, while `src/shared/application/`, `src/shared/tests/fakes/`, `src/infrastructure/`, `drizzle.config.ts`, and `docker-compose.yml` do not yet exist. `.env` already defines `DATABASE_URL` and `DATABASE_URL_POOLED`.

Repository constraints shaping this design:
- `eslint.config.mjs` enforces `eslint-plugin-boundaries`:
  - `shared-application` (`src/shared/application`) may only import `shared-domain` and `shared-application`.
  - `infra-core` (`src/infrastructure`) may import `shared-domain`, `shared-application`, and `infra-core`.
  - `container` (`src/infrastructure/container.ts`) may import `shared-domain`, `shared-application`, `infra-core`, `feature-domain`, `feature-application`, and `feature-infrastructure`.
  - `no-restricted-imports` forbids `drizzle-orm`, `drizzle-kit`, `pg`, and `@neondatabase/serverless` outside infrastructure layers.
- `ARCHITECTURE.md` and `README.md` currently mention `Prisma (or Drizzle)` and `prisma-*.repository.ts`, whereas `eslint.config.mjs` targets Drizzle ORM.
- Downstream features (`identity-auth` using Better Auth Drizzle adapter, and `balance-domain` + `pots` atomic transfers) depend on a shared `TransactionContext` and `DrizzleUnitOfWork`.

## Goals / Non-Goals

**Goals:**
- Provide a reproducible local PostgreSQL 16 Docker setup (`docker-compose.yml`) and documented `.env.example` without touching local `.env`.
- Define normalized lowercase `snake_case` Drizzle PostgreSQL schemas and initial SQL migrations matching `SPEC.md` Section 4 and Better Auth's Drizzle adapter schema requirements.
- Enforce monetary, category, uniqueness, and non-negativity invariants at the database constraint level in addition to domain validation.
- Keep `src/shared/application/ports/` completely free of Drizzle imports via an opaque `TransactionContext` brand/marker type.
- Provide a deterministic, idempotent `DrizzleUserSeeder` and extensible Composition Root (`src/infrastructure/container.ts`).

**Non-Goals:**
- Implementing `balance`, `identity`, `transactions`, `budgets`, `pots`, `recurring-bills`, or `overview` domain entities, repositories, or use cases.
- Configuring Better Auth runtime handlers or Next.js route protection (handled in `identity-auth`).
- Adding runtime seed execution on app boot without a user (seeding is triggered per user via `UserSeederPort`).

## Decisions

### 1. Drizzle ORM + `node-postgres` (`pg`) with `bigint` Minor-Unit Columns
Use `drizzle-orm` + `pg` (`Pool`) and `drizzle-kit` with `drizzle.config.ts` pointing at `src/infrastructure/db/schema/index.ts` and outputting SQL migrations to `drizzle/`.
- **Column types**:
  - Use `bigint("<col>_cents", { mode: "number" })` for all monetary integer-cent columns (`current_cents`, `income_cents`, `expenses_cents`, `amount_cents`, `maximum_cents`, `target_cents`, `total_cents`) so 64-bit integers accommodate `Money.MAX_SAFE_CENTS` without 32-bit `integer` overflow while hydrating cleanly as JS numbers.
  - Use `timestamp("...", { withTimezone: true })` (`timestamptz`) for all temporal columns, `text` for IDs/emails/categories/themes, `varchar("name", { length: 30 })` for `pots.name`, and lowercase `snake_case` table and column names throughout.
  - Index every foreign key (`user_id`) and add the composite indexes specified in `SPEC.md` Section 4 (`transactions(user_id, date DESC)`, `transactions(user_id, category, date DESC)`, `transactions(user_id, recurring)`).
- **Rationale**: Matches `eslint.config.mjs`, gives full SQL control over PostgreSQL `CHECK` constraints and composite indexes, and preserves exact integer-cent fidelity.
- **Alternative considered**: Prisma ORM — rejected per project preference and because `eslint.config.mjs` already enforces Drizzle boundary rules.

### 2. Reconciling `SPEC.md` Section 4 `User` Table with Better Auth Drizzle Schema
Define four auth tables in `src/infrastructure/db/schema/auth.ts`:
- `users`: `id`, `name`, `email` (`UNIQUE`), `email_verified`, `image`, `currency` (`default 'ZAR'`, `CHECK(currency IN ('ZAR', 'USD', 'EUR', 'GBP'))`), `created_at`, `updated_at`.
- `sessions`: `id`, `user_id` (FK `ON DELETE CASCADE`, indexed), `token` (`UNIQUE`), `expires_at`, `ip_address`, `user_agent`, `created_at`, `updated_at`.
- `accounts`: `id`, `user_id` (FK `ON DELETE CASCADE`, indexed), `account_id`, `provider_id`, tokens/expiry/scope, `password` (nullable `text` where Better Auth stores scrypt password hashes for `provider_id = 'credential'`), `created_at`, `updated_at`.
- `verifications`: `id`, `identifier`, `value`, `expires_at`, `created_at`, `updated_at`.
- **Rationale**: Better Auth's `drizzleAdapter` stores email/password hashes in `accounts.password` rather than `users.password_hash`, and requires `sessions`, `accounts`, and `verifications`. Defining them in Phase 2 avoids breaking schema migrations when `identity-auth` is applied.
- **Alternative considered**: Adding a redundant `password_hash` column on `users` — rejected to avoid dual sources of truth with Better Auth.

### 3. Opaque `TransactionContext` & `DrizzleUnitOfWork`
In `src/shared/application/ports/unit-of-work.ts`, declare an opaque `TransactionContext` interface/branded marker type with zero ORM imports:
```ts
export interface TransactionContext {
  readonly __brand?: "TransactionContext";
}
export interface UnitOfWork {
  execute<T>(work: (tx: TransactionContext) => Promise<T>): Promise<T>;
}
```
In `src/infrastructure/db/unit-of-work.ts`, `DrizzleUnitOfWork.execute()` calls `this.db.transaction(async (tx) => work(tx as unknown as TransactionContext))`, and exports `resolveDbClient(db, tx?)` for infrastructure repositories and `DrizzleUserSeeder` to transparently use the active transaction client when supplied or fall back to the root `db`.
- **Rationale**: Allows `pots`, `balance`, and `identity` application use cases to pass `tx` across repositories inside `unitOfWork.execute(...)` without leaking `drizzle-orm` types into `src/shared/application` or `src/features/*/application`.
- **Alternative considered**: AsyncLocalStorage implicit transaction propagation — rejected as harder to trace in unit tests with `InMemoryUnitOfWork`.

### 4. Connection Pool & Runtime URL Resolution
In `src/infrastructure/db/client.ts`:
- Cache the `pg.Pool` singleton on `globalThis` in non-production environments to prevent connection exhaustion across Next.js HMR reloads.
- Runtime app queries use `process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL`, while `drizzle.config.ts` uses `process.env.DATABASE_URL` (direct non-pooled connection for DDL migrations).
- Configure conservative pool bounds (`max`, `idleTimeoutMillis`, `connectionTimeoutMillis`) and fail fast if neither connection string is set when initializing the pool.

### 5. Deterministic Starter Dataset & Idempotent `DrizzleUserSeeder`
Place canonical starter data in `src/infrastructure/seed/starter-dataset.ts` validated against shared domain rules (`TransactionCategory.create`, `ThemeColor.fromHex`, `Money.fromCents`):
- Initial balance: `currentCents: 483600` (`R4,836.00`), `incomeCents: 381425` (`R3,814.25`), `expensesCents: 170050` (`R1,700.50`).
- 4 starter budgets (`Entertainment`, `Bills`, `Dining Out`, `Personal Care`) and 5 starter pots (`Savings`, `Concert Ticket`, `Gift`, `New Laptop`, `Holiday`) using distinct canonical `ThemeColor` hex values.
- Starter transactions spanning June–August 2024 across all 10 canonical categories, ending on `2024-08-19T14:23:11Z` (aligning with `ReferenceDatePolicy` in `SPEC.md` Section 2.4), including multi-month recurring bills (e.g., `"Spark Electric Solutions"` on June 2, July 2, August 2 plus Paid, Due Soon, and Upcoming due days relative to day `19`).
- `DrizzleUserSeeder.seedStarterData(userId, tx?)` checks whether an `account_balances` row already exists for `userId` (returning early if present) and inserts balance, budgets, pots, and transactions in batch inside the active `tx` (or a new transaction via `unitOfWork`).

### 6. Local Docker Compose & Documentation Alignment
- `docker-compose.yml` defines a `postgres` service (`postgres:16-alpine`, `5432:5432`, `postgres_data` volume, `pg_isready` healthcheck, default user/password/db `postgres`/`postgres`/`personal_finance_tracker` overridable via env vars).
- `.env.example` documents `DATABASE_URL`, `DATABASE_URL_POOLED`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL`.
- Update `ARCHITECTURE.md` and `README.md` to replace `Prisma` / `prisma-*.repository.ts` references with `Drizzle` / `drizzle-*.repository.ts` so docs match the implemented ORM.

## Risks / Trade-offs

- **`bigint` mode `"number"` range** → JavaScript safe integers cover up to `±90 trillion` major currency units (`Money.MAX_SAFE_CENTS`), enforced by `Money.fromCents()` before persistence.
- **Integration tests require a running PostgreSQL instance** → Gate DB integration tests gracefully (or run via `docker compose up -d` in CI/local setup) while keeping shared fake unit tests and starter-dataset invariant tests runnable with zero DB dependency.
- **Next.js `globalThis` pool caching** → Restrict `globalThis` caching to `NODE_ENV !== "production"` and keep `drizzle.config.ts` pointed at direct `DATABASE_URL` for migrations.
