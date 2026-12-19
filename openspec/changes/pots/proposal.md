# Proposal

## Why

Authenticated users currently see a placeholder shell at `/pots`, and the Overview dashboard needs total saved and pot summary data. Implementing the `pots` bounded context delivers goal-based savings pots with CRUD management, atomic `UnitOfWork` deposit/withdrawal transfers synchronized with `AccountBalance`, live two-tone progress previews, and automatic refund to `AccountBalance` on pot deletion.

## What Changes

- Implement the `pots` domain layer (`src/features/pots/domain/`) in pure TypeScript:
  - `InsufficientPotFundsError` extending `DomainError` (`code = "INSUFFICIENT_POT_FUNDS"`, `{ availableCents, requestedCents }`).
  - `Pot` aggregate enforcing trimmed `name` length `1..30`, strictly positive `target` (`Money` > 0), non-negative `total` (`Money` >= 0, defaulting to `0`), valid canonical `ThemeColor`, `deposit()`, `withdraw()`, `updateDetails()`, and pure `previewProgress()` helper for two-tone add/withdraw progress bars.
  - `PotRepository` port supporting optional `TransactionContext` participation for atomic `UnitOfWork` transfers.
- Implement the `pots` application layer (`src/features/pots/application/`):
  - `PotDto`, `PotsListDto`, `ListPotsUseCase`, `CreatePotUseCase`, `UpdatePotUseCase`, `DeletePotUseCase` (atomically refunds `pot.total` to `AccountBalance` inside `UnitOfWork`), `DepositToPotUseCase` (atomically debits `AccountBalance` and deposits to `Pot`), and `WithdrawFromPotUseCase` (atomically withdraws from `Pot` and credits `AccountBalance`).
- Implement the `pots` infrastructure layer (`src/features/pots/infrastructure/`):
  - `PotMapper`, `DrizzlePotRepository` using `resolveDbClient` for `DrizzleUnitOfWork` transaction participation, and container wiring in `src/infrastructure/container.ts`.
- Implement `/pots` UI and Server Actions (`src/features/pots/presentation/`, `src/app/(dashboard)/pots/page.tsx`):
  - Zod schemas (`pot.schema.ts`), thin Server Actions (`pot.actions.ts` revalidating `/pots` and `/`), `PotCard` (progress bar, percentage, target, `+ Add Money` and `Withdraw` triggers, edit/delete menu), `PotFormDialog` (live `"X characters left"` counter, currency prefix, `"Already used"` theme selector), `PotMoneyDialog` (live projected total, percentage, two-tone green addition / red withdrawal progress preview, inline `InsufficientFundsError` / `InsufficientPotFundsError` feedback), and `DeletePotDialog`.
- Add colocated tests and test doubles under `src/features/pots/tests/` (`fakes/in-memory-pot.repository.ts`, `domain/`, `application/`, `infrastructure/`).

### Out of Scope

- Overview `PotsWidget` composition (`overview`, Phase 5).
- Automatic recurring transfers into pots.

## Capabilities

### New Capabilities
- `pots`: Per-user savings pot CRUD, atomic balance-to-pot deposits and withdrawals via `UnitOfWork`, automatic refund to `AccountBalance` on pot deletion, pure two-tone progress previews, and accessible `/pots` UI.

### Modified Capabilities
<!-- None -->

## Impact

- **New code**: `src/features/pots/{domain,application,infrastructure,presentation,tests}/**`, plus `shadcn/ui` `dialog.tsx` and `dropdown-menu.tsx` under `src/shared/presentation/components/ui/` if not yet merged from `budgets`.
- **Modified code**: `src/infrastructure/container.ts` and `src/app/(dashboard)/pots/page.tsx`.
- **Prerequisites**: Depends on `shared-domain-kernel` (`Money`, `Currency`, `ThemeColor`, `DomainError`), `database-infrastructure` (`pots` table, `UnitOfWork`, `Clock`, `container.ts`), `balance-domain` (`AccountBalanceRepository`, `InsufficientFundsError`, `InMemoryAccountBalanceRepository`), and `identity-auth` (`SessionServicePort`).
- **Downstream consumers**: `overview` calls `ListPotsUseCase` to populate the Overview Pots widget.
