# Tasks

## 1. Domain Error Hierarchy

- [x] 1.1 Implement abstract `DomainError` base class (`src/shared/domain/errors/domain.error.ts`) with `code`, optional `details`, `name`, and prototype chain restoration, plus shared subclasses `ValidationError` (with optional `fieldErrors`), `NotFoundError`, `ConflictError`, and `UnauthorizedError` and barrel `src/shared/domain/errors/index.ts`; verify all files compile with `npx tsc --noEmit`.
- [x] 1.2 Add unit tests in `src/shared/tests/domain/domain-errors.test.ts` covering `instanceof Error`, `instanceof DomainError`, subclass identity, `name`, canonical `code`, `fieldErrors`, and custom downstream subclass inheritance; verify `npx vitest run src/shared/tests/domain/domain-errors.test.ts` passes.

## 2. Currency Value Object

- [x] 2.1 Implement `Currency` value object (`src/shared/domain/value-objects/currency.ts`) with `ZAR` default (`South African Rand`, `R`), initial catalog (`ZAR`, `USD`, `EUR`, `GBP`, 2 minor units), `Currency.default()`, `Currency.fromCode()`, `Currency.isSupported()`, `Currency.all()`, and `equals()`, throwing `ValidationError` on unsupported/malformed codes; verify `npx tsc --noEmit`.
- [x] 2.2 Add unit tests in `src/shared/tests/domain/currency.test.ts` verifying default `ZAR`, case/whitespace normalization, catalog metadata/ordering, equality, and `ValidationError` on invalid codes (`"JPY"`, `"XYZ"`, `""`); verify `npx vitest run src/shared/tests/domain/currency.test.ts` passes.

## 3. Money Value Object

- [x] 3.1 Implement immutable `Money` value object (`src/shared/domain/value-objects/money.ts`) storing integer `cents` (`fromCents`, `zero`, `fromDecimal` with string-based non-negative default and optional `allowNegative`, overflow-checked `add`/`subtract`/`negate`/`abs`, predicates, comparisons, `percentageOf`, and deterministic `format(currency, { showSign })` defaulting to `ZAR`); verify `npx tsc --noEmit`.
- [x] 3.2 Add unit tests in `src/shared/tests/domain/money.test.ts` covering exact integer arithmetic, immutability, `-0` normalization, safe-integer overflow rejection, decimal parsing without floating-point drift (`"19.99"`, `"125.5"`, `"0"`, `"4836.00"`), invalid decimal rejection (`"-10.00"`, `"12.345"`, `"abc"`, `""`, `"NaN"`, out-of-bounds), `percentageOf` (normal and zero/negative target), standard/signed `ZAR` formatting (`R4,836.00`, `R0.00`, `+R75.50`, `-R55.50`), and multi-currency formatting (`USD`, `EUR`, `GBP`) without FX conversion; verify `npx vitest run src/shared/tests/domain/money.test.ts` passes.

## 4. Canonical Transaction Category & Theme Color Value Objects

- [x] 4.1 Implement `TransactionCategory` (`src/shared/domain/value-objects/transaction-category.ts`) enforcing the 10 canonical categories in Section 2.2 order (`create`, `isValid`, `all`, `equals`, `toString`) and `ThemeColor` (`src/shared/domain/value-objects/theme-color.ts`) enforcing the 15 canonical colors aligned with `src/app/globals.css` (`fromHex`, `fromName`, `isValidHex`, `all`, `equals`, `toString`), plus barrel `src/shared/domain/value-objects/index.ts`; verify `npx tsc --noEmit`.
- [x] 4.2 Add unit tests in `src/shared/tests/domain/transaction-category.test.ts` and `src/shared/tests/domain/theme-color.test.ts` verifying all 10 categories, all 15 theme names/CSS tokens/hex values, case-insensitive hex normalization, canonical ordering, value equality, and `ValidationError` rejection on unknown or mis-cased inputs; verify `npx vitest run src/shared/tests/domain/transaction-category.test.ts src/shared/tests/domain/theme-color.test.ts` passes.

## 5. Reference Date Policy & Shared Domain Barrel

- [x] 5.1 Implement `ReferenceDatePolicy.resolve(latestTransactionDate, now)` in `src/shared/domain/services/reference-date.ts` with `ValidationError` checks for invalid `Date` inputs and defensive cloning, plus `src/shared/domain/services/index.ts` and root barrel `src/shared/domain/index.ts`; verify `npx tsc --noEmit`.
- [x] 5.2 Add unit tests in `src/shared/tests/domain/reference-date.test.ts` verifying latest-transaction resolution (`2024-08-19`), `null`/`undefined` fallback to `now`, defensive-copy isolation against mutation, and `ValidationError` on invalid `Date` inputs; verify `npx vitest run src/shared/tests/domain/reference-date.test.ts` passes.

## 6. Cross-Cutting Verification

- [x] 6.1 Run full unit test suite (`npm test`), TypeScript strict check (`npx tsc --noEmit`), and ESLint boundary/restricted-import check (`npm run lint`) to verify zero errors and strict Clean Architecture compliance across `src/shared/domain/**` and `src/shared/tests/domain/**`.
