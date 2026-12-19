# Design

## Context

See `proposal.md` for motivation and scope. `pots` builds on:
- `shared-domain-kernel` (`Money`, `Currency`, `ThemeColor`, `DomainError`, `ValidationError`, `NotFoundError`)
- `database-infrastructure` (`pots` table with `varchar(30)`, `CHECK(target_cents > 0)`, `CHECK(total_cents >= 0)`, `DrizzleUnitOfWork`, `resolveDbClient`, `Clock`, `container.ts`)
- `balance-domain` (`AccountBalanceRepository`, `InsufficientFundsError`, `InMemoryAccountBalanceRepository`) — already merged on `main`
- `identity-auth` (`SessionServicePort.requireSession()`) — already merged on `main`

Repository constraints shaping this design:
- `eslint.config.mjs` enforces `eslint-plugin-boundaries`:
  - `src/features/pots/domain` may import `shared-domain` and own `feature-domain` only.
  - `src/features/pots/application` is explicitly permitted to import `balance/domain` (`AccountBalanceRepository`, `InsufficientFundsError`).
  - `src/features/pots/presentation` may import `shared-domain`, `shared-presentation`, `container`, and own `feature-*`.
- `next.config.ts` sets `cacheComponents: true`: `/pots/page.tsx` keeps `PageHeader` in the static shell and wraps `<PotsContent />` in `<Suspense>` with a `Skeleton` fallback.

## Goals / Non-Goals

**Goals:**
- Enforce `Pot` aggregate invariants (`name` trimmed `1..30`, `target > 0`, `total >= 0`, canonical `ThemeColor`) and pure `previewProgress()` calculations in `pots/domain`.
- Guarantee strict atomic consistency between `Pot` and `AccountBalance` across `DepositToPotUseCase`, `WithdrawFromPotUseCase`, and `DeletePotUseCase` via `UnitOfWork` (verified by both fake rollback tests and PostgreSQL `DrizzleUnitOfWork` integration tests).
- Deliver accessible, Figma-token-styled `/pots` cards and dialogs (`PotFormDialog`, `PotMoneyDialog` with two-tone live preview, `DeletePotDialog`) with currency-aware prefixes and inline validation.

**Non-Goals:**
- Overview `PotsWidget` composition (`overview`, Phase 5).
- Scheduled/automatic pot transfers.

## Decisions

### 1. Module Layout Matching `ARCHITECTURE.md` & `eslint-plugin-boundaries`
```text
src/features/pots/
├── domain/
│   ├── entities/pot.ts
│   ├── errors/insufficient-pot-funds.error.ts
│   ├── repositories/pot.repository.ts
│   └── index.ts
├── application/
│   ├── dtos/pot.dto.ts
│   ├── use-cases/
│   │   ├── list-pots.use-case.ts
│   │   ├── create-pot.use-case.ts
│   │   ├── update-pot.use-case.ts
│   │   ├── delete-pot.use-case.ts
│   │   ├── deposit-to-pot.use-case.ts
│   │   └── withdraw-from-pot.use-case.ts
│   └── index.ts
├── infrastructure/
│   ├── mappers/pot.mapper.ts
│   ├── drizzle-pot.repository.ts
│   └── index.ts
├── presentation/
│   ├── schemas/pot.schema.ts
│   ├── actions/pot.actions.ts
│   └── components/
│       ├── pot-card.tsx
│       ├── pot-form-dialog.tsx
│       ├── pot-money-dialog.tsx
│       ├── delete-pot-dialog.tsx
│       └── pots-view.tsx
└── tests/
    ├── fakes/in-memory-pot.repository.ts
    ├── domain/pot.test.ts
    ├── application/{pot-crud,pot-transfers}.use-case.test.ts
    └── infrastructure/drizzle-pot.repository.test.ts
```

### 2. Pure `Pot.previewProgress()` Domain Helper
`Pot.previewProgress(mode: "deposit" | "withdraw", amount: Money)` computes deterministic percentages (`0..100`) for the two-tone progress bar:
- **Deposit preview**:
  - `projectedTotal = total.add(amount)`
  - `basePercent = Math.min(100, total.percentageOf(target))`
  - `deltaPercent = Math.max(0, Math.min(100, projectedTotal.percentageOf(target)) - basePercent)` (rendered in `--green`)
- **Withdraw preview**:
  - `clampedWithdraw = amount.greaterThan(total) ? total : amount`
  - `projectedTotal = total.subtract(clampedWithdraw)`
  - `basePercent = Math.min(100, projectedTotal.percentageOf(target))`
  - `deltaPercent = Math.max(0, Math.min(100, total.percentageOf(target)) - basePercent)` (rendered in `--red`)
- **Rationale**: Keeps progress math 100% integer-cent-backed, unit-testable in `tests/domain/pot.test.ts`, and identical between domain and `PotMoneyDialog`.

### 3. Atomic `UnitOfWork` Workflows
- `DepositToPotUseCase`: Inside `unitOfWork.execute(async (tx) => ...)`, loads `pot` (`NotFoundError` if missing or wrong `userId`) and `balance` (`NotFoundError` if missing), calls `balance.debit(amount, now)` (throws `InsufficientFundsError`) and `pot.deposit(amount, now)`, then persists both with `tx`.
- `WithdrawFromPotUseCase`: Inside `unitOfWork.execute(async (tx) => ...)`, loads `pot` and `balance`, calls `pot.withdraw(amount, now)` (throws `InsufficientPotFundsError`) and `balance.credit(amount, now)`, then persists both with `tx`.
- `DeletePotUseCase`: Inside `unitOfWork.execute(async (tx) => ...)`, loads `pot`, if `pot.total.isPositive()` loads `balance`, calls `balance.credit(pot.total, now)` and `accountBalanceRepository.save(balance, tx)`, then deletes `pot` via `potRepository.deleteById(pot.id, userId, tx)`.

### 4. Responsive `/pots` UI & Server Actions
- `src/app/(dashboard)/pots/page.tsx` renders static `PageHeader` and `<Suspense>`-wrapped `<PotsContent />` loading `ListPotsUseCase` + `GetAccountBalanceUseCase` in parallel (so `PotMoneyDialog` knows `availableBalanceCents` for client-side validation and error hints).
- Thin Server Actions (`createPotAction`, `updatePotAction`, `deletePotAction`, `depositToPotAction`, `withdrawFromPotAction`) verify session via `requireSession()`, validate payloads via Zod (`pot.schema.ts`), map `InsufficientFundsError` / `InsufficientPotFundsError` / `ValidationError` / `NotFoundError` to inline field errors, and call `revalidatePath("/pots")` and `revalidatePath("/")`.
- 2-column card grid on desktop (`grid-cols-1 lg:grid-cols-2 gap-space-300`), each card displaying theme dot + name + `DropdownMenu` (`Edit Pot` / `Delete Pot`), `Total Saved`, progress bar, percentage & target, and `+ Add Money` / `Withdraw` secondary buttons.

## Risks / Trade-offs

- **Shared `shadcn/ui` `Dialog` / `DropdownMenu` primitives**: Both `budgets` and `pots` need `dialog.tsx` and `dropdown-menu.tsx` under `src/shared/presentation/components/ui/`; whichever branch merges first introduces them and the second reuses them cleanly.
- **Concurrent deposits against the same `AccountBalance`**: Serialized by PostgreSQL row locks inside `DrizzleUnitOfWork` and protected by `CHECK(current_cents >= 0)` and `CHECK(total_cents >= 0)`.
