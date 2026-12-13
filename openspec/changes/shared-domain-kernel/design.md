# Design

## Context

See `proposal.md` for motivation and scope. Currently `src/shared/` contains only `src/shared/presentation/` (layout shell, shadcn/ui button, `cn()` helper); `src/shared/domain/` and `src/shared/tests/domain/` do not yet exist.

Repository constraints shaping this design:
- `eslint.config.mjs` enforces Clean Architecture boundaries via `eslint-plugin-boundaries` (`shared-domain` may only import `shared-domain`) and bans React, Next.js, Zod, Drizzle ORM, database drivers, and auth libraries in `src/shared/domain/**`.
- `vitest.config.mts` runs unit tests matching `src/**/*.{test,spec}.{ts,tsx}` in the Node environment with `@/shared/*`, `@/features/*`, and `@/*` path aliases.
- `src/app/globals.css` defines the 15 canonical palette custom properties (`--green` through `--orange`) and their exact hex values.
- `ARCHITECTURE.md` places shared kernel primitives in `src/shared/domain/` (`errors/`, `value-objects/`, `services/`) and feature-specific domain errors in their respective bounded contexts (`balance`, `budgets`, `pots`).

## Goals / Non-Goals

**Goals:**
- Provide immutable, framework-free TypeScript value objects (`Money`, `Currency`, `TransactionCategory`, `ThemeColor`), domain service (`ReferenceDatePolicy`), and error hierarchy (`DomainError` + shared subclasses) with zero runtime dependencies.
- Eliminate floating-point representation and rounding errors across construction, decimal parsing, arithmetic, and display formatting.
- Guarantee deterministic formatting (`<symbol>X,XXX.XX`) independent of host OS/Node ICU locale data.
- Establish clear module boundaries and barrel exports (`@/shared/domain`) consumable by all downstream bounded contexts and presentation layers.

**Non-Goals:**
- Defining application ports (`UnitOfWork`, `Clock`, `UserSeederPort`) or `Pagination` VO.
- Implementing feature-specific errors (`DuplicateBudgetCategoryError`, `InsufficientFundsError`, `InsufficientPotFundsError`) — these belong in `budgets`, `balance`, and `pots` per `ARCHITECTURE.md`.
- Building React UI components (currency picker, money input, theme color select) or Zod presentation schemas.
- Supporting 0-decimal or 3-decimal currencies (e.g., `JPY`, `KWD`) or multi-currency FX conversion.

## Decisions

### 1. Module Layout & Barrel Exports
Organize `src/shared/domain/` into focused subdirectories matching `ARCHITECTURE.md`:

```text
src/shared/domain/
├── errors/
│   ├── domain.error.ts
│   ├── validation.error.ts
│   ├── not-found.error.ts
│   ├── conflict.error.ts
│   ├── unauthorized.error.ts
│   └── index.ts
├── value-objects/
│   ├── currency.ts
│   ├── money.ts
│   ├── transaction-category.ts
│   ├── theme-color.ts
│   └── index.ts
├── services/
│   ├── reference-date.ts
│   └── index.ts
└── index.ts
```

- **Rationale**: Mirrors `ARCHITECTURE.md` Section 5 & 6 (including `services/reference-date.ts`), keeps each primitive small and independently testable, and allows consumers to import from `@/shared/domain` or subpath barrels without violating `eslint-plugin-boundaries`.
- **Alternative considered**: Putting all value objects in a single file — rejected because it hurts readability, tree-shaking, and 1:1 test colocation.

### 2. Shared Error Hierarchy vs Feature-Specific Errors
Define an abstract `DomainError` base class with `readonly code: string`, optional `readonly details?: Readonly<Record<string, unknown>>`, `this.name = new.target.name`, and explicit `Object.setPrototypeOf(this, new.target.prototype)`. Provide four concrete shared subclasses:
- `ValidationError` (`code: "VALIDATION_ERROR"`, optional `readonly fieldErrors?: Readonly<Record<string, string>>`)
- `NotFoundError` (`code: "NOT_FOUND"`)
- `ConflictError` (`code: "CONFLICT"`)
- `UnauthorizedError` (`code: "UNAUTHORIZED"`)

- **Rationale**: Respects bounded-context ownership from `ARCHITECTURE.md` (keeping `DuplicateBudgetCategoryError` in `budgets`, `InsufficientFundsError` in `balance`, and `InsufficientPotFundsError` in `pots`), while giving shared presentation error mappers a stable `DomainError` base class and machine-readable `code` without importing feature domains.
- **Alternative considered**: Placing all 7 errors from `SPEC.md` Section 2.5 in `src/shared/domain/errors/` — rejected because it leaks feature-specific concepts (`Pot`, `Budget`) into the shared kernel and contradicts `ARCHITECTURE.md` Section 5.

### 3. Integer-Cent `Money` with String-Based Decimal Parsing & Manual Formatting
`Money` wraps an immutable `readonly cents: number` (normalizing `-0` to `0`, validated via `Number.isSafeInteger`):
- **Factories**: `Money.fromCents(cents)`, `Money.zero()`, and `Money.fromDecimal(input: string | number, options?: { allowNegative?: boolean })` (defaulting `allowNegative: false` to match form-input rules in `SPEC.md` Section 2.1).
- **Decimal parsing**: Normalize numeric/string input and parse with regex (`/^([+-])?(\d+)(?:\.(\d{1,2}))?$/` when `allowNegative` is true, `/^(\d+)(?:\.(\d{1,2}))?$/` otherwise). Convert `whole * 100 + paddedFraction` using integer arithmetic and verify `Number.isSafeInteger` against a defined maximum bound (`MAX_SAFE_CENTS`). Reject `NaN`, `Infinity`, scientific notation (`1e5`), negative values (when disallowed), empty strings, and inputs with >2 decimal places with `ValidationError`.
- **Operations**: Immutable `add`, `subtract`, `negate`, `abs`, `isZero`, `isPositive`, `isNegative`, `equals`, `greaterThan`, `greaterThanOrEqual`, `lessThan`, `lessThanOrEqual`, and `percentageOf(target: Money): number` (returning `0` when `this.cents <= 0` or `target.cents <= 0`, otherwise `(this.cents * 100) / target.cents` without mutating either value).
- **Formatting**: `format(currency: Currency = Currency.default(), options?: { showSign?: boolean }): string` decomposes `Math.abs(cents)` with integer division (`Math.trunc(absCents / 100)`) and remainder (`absCents % 100`), inserts `,` every 3 digits via regex, and prepends `-` for negative values or `+` for positive values when `showSign` is true (never signing `0`).
- **Rationale**: Eliminates JavaScript float bugs (`19.99 * 100 === 1998.9999999999998`) and avoids `Intl.NumberFormat` inconsistencies across runtimes (for instance, `en-ZA` formats thousands with spaces rather than `,`, violating `SPEC.md`'s `<symbol>X,XXX.XX` format).
- **Alternative considered**: `Intl.NumberFormat` or `BigInt` cents — `Intl.NumberFormat` breaks deterministic `,` grouping across locales/ICU builds; `BigInt` adds JSON/ORM serialization friction where `Number.MAX_SAFE_INTEGER` cents (~90 trillion major units) is far above personal finance bounds.

### 4. Catalog-Driven `Currency` Defaulting to `ZAR`
Define an immutable `CURRENCY_CATALOG` record for `ZAR` (`South African Rand`, `R`), `USD` (`US Dollar`, `$`), `EUR` (`Euro`, `€`), and `GBP` (`British Pound`, `£`), each with `minorUnits: 2`.
- `Currency.DEFAULT_CODE = "ZAR"` and `Currency.default()` returns the canonical `ZAR` instance.
- `Currency.fromCode(code: string)` trims and uppercases the input, validates membership in `CURRENCY_CATALOG`, and throws `ValidationError` if unsupported.
- `Currency.all()` returns the catalog entries in deterministic order (`ZAR`, `USD`, `EUR`, `GBP`) for preference selectors; `Currency.isSupported(code)` acts as a TypeScript type guard.
- **Rationale**: Adding future 2-decimal ISO 4217 currencies is a single catalog entry without changing `Money` or persistence schemas.
- **Alternative considered**: Plain string union type without a value object — rejected because it cannot encapsulate symbol/name metadata or runtime validation at domain boundaries.

### 5. Canonical `ThemeColor` and `TransactionCategory` Value Objects
- **`ThemeColor`**: Backed by a frozen ordered catalog of the 15 canonical entries from `SPEC.md` Section 2.3 and `src/app/globals.css`, storing `{ name, cssToken, hex }` with lowercase `#rrggbb` as the canonical persisted representation. Exposes `ThemeColor.fromHex(hex)` (case-insensitive after trimming), `ThemeColor.fromName(name)` (trimmed exact canonical name), `ThemeColor.isValidHex(hex)`, `ThemeColor.all()`, and value equality via `equals()`.
- **`TransactionCategory`**: Backed by a frozen ordered tuple of the 10 canonical categories from `SPEC.md` Section 2.2. Exposes `TransactionCategory.create(value)` (strict canonical match), `TransactionCategory.isValid(value)`, `TransactionCategory.all()`, and `equals()`.
- **Rationale**: Keeps `ThemeColor` aligned 1:1 with Figma tokens in `src/app/globals.css` and enforces strict category values before persistence or spending aggregation.
- **Alternative considered**: Case-insensitive category matching — rejected because canonical display strings (`"Dining Out"`, `"Personal Care"`) are stored and compared directly in queries and URL params; rejecting mis-cased values catches bugs early.

### 6. Pure `ReferenceDatePolicy` with Defensive Date Cloning
`ReferenceDatePolicy.resolve(latestTransactionDate: Date | null | undefined, now: Date): Date`:
- Validates `now` (and `latestTransactionDate` when non-null/non-undefined) using `date instanceof Date && !Number.isNaN(date.getTime())`, throwing `ValidationError` on invalid dates.
- Returns `new Date((latestTransactionDate ?? now).getTime())`.
- **Rationale**: JavaScript `Date` objects are mutable; returning a defensive copy guarantees domain policies cannot corrupt caller-held timestamps, and requiring explicit `now` prevents hidden `new Date()` calls inside domain logic.

## Risks / Trade-offs

- **Manual currency formatting assumes `,` thousands and `.` decimal separators** → Aligns directly with `SPEC.md` Section 2.1 (`<symbol>X,XXX.XX`); if locale-specific separators are ever introduced later, formatting can be swapped internally inside `Money.format()` without changing callers.
- **Palette drift between `ThemeColor` and `src/app/globals.css`** → Unit tests assert all 15 names, CSS tokens, and hex values against the canonical specification; future palette edits must update both files together.
- **`Money` integer bounds (`Number.MAX_SAFE_INTEGER`)** → Guarded on construction, decimal parsing, and arithmetic (`add`, `subtract`, `negate`, `abs`) so overflow fails fast with `ValidationError` instead of silently losing precision.
- **`Money.fromDecimal` with JavaScript `number` input** → Numbers like `1e21` or precision-lost floats cannot be reliably recovered; `fromDecimal` converts finite numbers via `String(input)` and rejects non-decimal/scientific notation or >2 decimal places, and presentation forms should pass raw strings whenever possible.
