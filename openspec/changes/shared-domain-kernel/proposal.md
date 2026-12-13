# Proposal

## Why

All downstream bounded contexts (`identity`, `balance`, `transactions`, `budgets`, `pots`, `recurring-bills`, and `overview`) depend on a common set of pure domain primitives for exact integer-cent monetary math, multi-currency formatting defaulting to `ZAR`, canonical categories, design-system theme colors, deterministic reference-date resolution, and typed domain errors. Establishing the shared domain kernel first per Section 2 of `SPEC.md` prevents duplicated validation logic, eliminates floating-point drift from day one, and creates a clean, framework-free foundation enforced by `eslint-plugin-boundaries`.

## What Changes

- Introduce the `Currency` value object supporting ISO 4217 2-decimal currencies (`ZAR` default with symbol `R`, plus `USD`, `EUR`, and `GBP`) with extensible catalog metadata and validation.
- Introduce the immutable `Money` value object storing signed integer minor units (cents), providing integer-exact arithmetic, comparison, percentage calculation, non-negative decimal input parsing (up to 2 decimal places), and deterministic standard/signed currency formatting.
- Introduce the `TransactionCategory` value object enforcing the 10 canonical transaction categories (`Entertainment`, `Bills`, `Groceries`, `Dining Out`, `Transportation`, `Personal Care`, `Education`, `Lifestyle`, `Shopping`, `General`).
- Introduce the `ThemeColor` value object enforcing the 15 canonical design-system theme colors mapped to their names, CSS custom property tokens, and hex values in `src/app/globals.css`.
- Introduce the `ReferenceDatePolicy` domain service resolving the active evaluation timestamp from the latest transaction date with fallback to a supplied `now` timestamp.
- Introduce the shared `DomainError` base class and cross-cutting error taxonomy (`ValidationError`, `NotFoundError`, `ConflictError`, `UnauthorizedError`), establishing the typed contract that feature-specific domain errors (`DuplicateBudgetCategoryError`, `InsufficientFundsError`, `InsufficientPotFundsError`) will extend in their respective bounded contexts per `ARCHITECTURE.md`.
- Add colocated Vitest unit tests under `src/shared/tests/domain/` covering invariants, boundary cases, formatting, and error contracts.

### Out of Scope

- Shared application ports (`UnitOfWork`, `Clock`, `UserSeederPort`) and `Pagination` VO (deferred to persistence/transactions changes).
- Feature-specific domain error subclasses (`DuplicateBudgetCategoryError`, `InsufficientFundsError`, `InsufficientPotFundsError`), which belong to `budgets`, `balance`, and `pots` per `ARCHITECTURE.md`.
- Presentation UI components (such as currency selectors, monetary inputs, or `"Already used"` theme dropdowns), which will consume these kernel primitives in later feature changes.

## Capabilities

### New Capabilities
- `shared`: Pure domain kernel value objects (`Money`, `Currency`, `ThemeColor`, `TransactionCategory`), reference-date timeline resolution (`ReferenceDatePolicy`), and the shared `DomainError` hierarchy and taxonomy contract.

### Modified Capabilities
<!-- None — this is the first OpenSpec capability established in this repository. -->

## Impact

- **New code**: Pure TypeScript modules under `src/shared/domain/` (`errors/`, `value-objects/`, `services/`, barrel `index.ts`) and colocated unit tests under `src/shared/tests/domain/`.
- **Dependencies**: Zero new runtime or dev dependencies; strictly pure TypeScript complying with `eslint-plugin-boundaries` and `no-restricted-imports` rules for `src/shared/domain/**`.
- **Downstream consumers**: All upcoming feature bounded contexts (`identity`, `balance`, `transactions`, `budgets`, `pots`, `recurring-bills`, `overview`), persistence mappers, seeders, and presentation formatters/forms will import these shared domain primitives via `@/shared/domain/...`.
