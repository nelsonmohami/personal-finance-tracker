# Tasks

## 1. Pots Domain Layer

- [ ] 1.1 Implement `InsufficientPotFundsError` (`src/features/pots/domain/errors/insufficient-pot-funds.error.ts`), `Pot` aggregate (`src/features/pots/domain/entities/pot.ts` with `name` `1..30` trimmed, `target > 0`, `total >= 0`, `deposit()`, `withdraw()`, `updateDetails()`, and `previewProgress()`), `PotRepository` port (`src/features/pots/domain/repositories/pot.repository.ts` with optional `TransactionContext`), and barrel `src/features/pots/domain/index.ts`; verify `npx tsc --noEmit` and `npm run lint` pass with zero framework or ORM imports.
- [ ] 1.2 Add domain unit tests in `src/features/pots/tests/domain/pot.test.ts` covering name length bounds (`0`, `1`, `30`, `31`), non-positive target rejection, negative total rejection, `deposit()`, `withdraw()`, `InsufficientPotFundsError` without state mutation, and `previewProgress()` two-tone clamping; verify `npx vitest run src/features/pots/tests/domain` passes.

## 2. Pots Application Layer & Test Fakes

- [ ] 2.1 Implement `PotDto` / `PotsListDto` (`src/features/pots/application/dtos/pot.dto.ts`), `ListPotsUseCase`, `CreatePotUseCase`, `UpdatePotUseCase`, `DeletePotUseCase` (atomic refund to `AccountBalance`), `DepositToPotUseCase`, `WithdrawFromPotUseCase`, and barrel `src/features/pots/application/index.ts`; verify `npx tsc --noEmit` and `npm run lint` pass.
- [ ] 2.2 Implement `InMemoryPotRepository` (`src/features/pots/tests/fakes/in-memory-pot.repository.ts`) and application unit tests under `src/features/pots/tests/application/` reusing `InMemoryAccountBalanceRepository`, `InMemoryUnitOfWork`, and `FixedClock` covering CRUD, atomic deposit/withdraw, `InsufficientFundsError`, `InsufficientPotFundsError`, refund-on-delete, and cross-user isolation; verify `npx vitest run src/features/pots/tests/application` passes.

## 3. Drizzle Pot Repository & Container Wiring

- [ ] 3.1 Implement `PotMapper`, `DrizzlePotRepository` (using `resolveDbClient` for `DrizzleUnitOfWork` participation), and barrel `src/features/pots/infrastructure/index.ts`; register `potRepository` and all 6 pot use cases in `src/infrastructure/container.ts` and verify `npx tsc --noEmit` and `npm run lint` pass.
- [ ] 3.2 Add mapper and PostgreSQL integration tests in `src/features/pots/tests/infrastructure/drizzle-pot.repository.test.ts` verifying round-trips, CRUD, atomic deposit/withdraw/delete-refund with `DrizzleUnitOfWork` rollback on failure, and PostgreSQL `CHECK` constraints (`name`, `target_cents > 0`, `total_cents >= 0`); verify `npx vitest run src/features/pots/tests/infrastructure` passes.

## 4. `/pots` Server Actions, Dialogs & Page Integration

- [ ] 4.1 Ensure `shadcn/ui` `dialog.tsx` and `dropdown-menu.tsx` primitives exist under `src/shared/presentation/components/ui/` (aligned to `@/shared/presentation/lib/utils`); implement `pot.schema.ts` and `pot.actions.ts` (`createPotAction`, `updatePotAction`, `deletePotAction`, `depositToPotAction`, `withdrawFromPotAction` with `requireSession()`, domain error mapping, and `revalidatePath("/pots")` + `revalidatePath("/")`); verify `npx tsc --noEmit` and `npm run lint` pass.
- [ ] 4.2 Implement `PotCard`, `PotFormDialog` (live `"X characters left"` counter, currency prefix, `"Already used"` theme selector), `PotMoneyDialog` (live two-tone green/red progress preview via `Pot.previewProgress()`), `DeletePotDialog`, `PotsView`, and `src/app/(dashboard)/pots/page.tsx` (`<Suspense>` + `Skeleton` fallback); verify `npm test`, `npx tsc --noEmit`, `npm run lint`, and `npm run build` all pass.
