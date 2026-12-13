# Spec Delta

## Purpose

Defines the shared domain kernel contracts for integer-exact monetary values, ISO 4217 currency metadata and formatting, canonical transaction categories, design-system theme colors, reference-date resolution, and typed domain errors used across all bounded contexts.

## ADDED Requirements

### Requirement: Integer Minor-Unit Monetary Representation
The system MUST represent and calculate all monetary values as immutable signed integer minor units (cents) without floating-point arithmetic, rejecting non-integer, `NaN`, non-finite, or unsafe-integer amounts with a validation error.

#### Scenario: Creating and computing exact integer-cent amounts
- **WHEN** monetary values of `12550` cents (`R125.50`) and `-5550` cents (`-R55.50`) are constructed and added together
- **THEN** the resulting monetary value equals `7000` cents (`R70.00`) and both original monetary instances remain unchanged.

#### Scenario: Rejecting non-integer or non-finite minor units
- **WHEN** a caller attempts to construct a monetary value from `12.5`, `NaN`, `Infinity`, or a value exceeding safe integer bounds
- **THEN** the system rejects the operation with a `ValidationError`.

#### Scenario: Arithmetic overflow beyond safe integer bounds
- **WHEN** adding or subtracting two monetary values would exceed JavaScript safe integer bounds
- **THEN** the system rejects the operation with a `ValidationError`.

#### Scenario: Computing percentage of a positive target
- **WHEN** the percentage of `15900` cents against a target of `200000` cents is calculated
- **THEN** the system returns the accurate non-negative ratio (`7.95`) without mutating either monetary value, and returns `0` when the target is zero or negative.

### Requirement: Monetary Decimal Input Parsing
The system MUST parse user-entered non-negative monetary decimal inputs with up to 2 decimal places into exact integer cents without floating-point drift, rejecting negative numbers, `NaN`, more than 2 decimal places, malformed strings, or values exceeding supported bounds with a validation error.

#### Scenario: Parsing valid decimal inputs without floating-point drift
- **WHEN** non-negative decimal inputs `"0"`, `"19.99"`, `"125.5"`, and `"4836.00"` are parsed
- **THEN** they convert to exact integer minor units `0`, `1999`, `12550`, and `483600` respectively.

#### Scenario: Rejecting invalid monetary decimal inputs
- **WHEN** inputs `"-10.00"`, `"12.345"`, `"abc"`, `""`, `"NaN"`, or an amount exceeding supported minor-unit bounds are parsed
- **THEN** the system rejects each input with a `ValidationError`.

### Requirement: Supported Currency Catalog and Default
The system MUST represent each account's currency as a validated ISO 4217 2-decimal currency value defaulting to `ZAR` (South African Rand, symbol `R`) and initially supporting `ZAR` (`R`), `USD` (`$`), `EUR` (`€`), and `GBP` (`£`).

#### Scenario: Resolving default currency
- **WHEN** the default currency is requested
- **THEN** the system returns `ZAR` with name `"South African Rand"`, symbol `"R"`, and `2` minor-unit decimal places.

#### Scenario: Resolving supported currencies
- **WHEN** codes `"ZAR"`, `"USD"`, `"EUR"`, or `"GBP"` (including case-insensitive or whitespace-padded variants) are parsed
- **THEN** the system returns the corresponding canonical uppercase currency with its configured symbol (`R`, `$`, `€`, `£`) and display name.

#### Scenario: Rejecting unsupported or malformed currency codes
- **WHEN** an unsupported or malformed currency code such as `"JPY"`, `"XYZ"`, or `""` is parsed
- **THEN** the system rejects the code with a `ValidationError`.

### Requirement: Deterministic Currency Formatting
The system MUST format monetary values deterministically from integer minor units using the active currency symbol (defaulting to `ZAR`), `,` thousands separators, and exactly 2 decimal places, supporting both standard and explicitly signed display modes without converting underlying amounts.

#### Scenario: Formatting standard monetary values
- **WHEN** amounts `483600`, `0`, and `-5550` cents are formatted with default currency `ZAR` in standard mode
- **THEN** they render as `"R4,836.00"`, `"R0.00"`, and `"-R55.50"` respectively.

#### Scenario: Formatting signed transaction amounts
- **WHEN** amounts `7550`, `-5550`, and `0` cents are formatted with `showSign` enabled for `ZAR`
- **THEN** they render as `"+R75.50"`, `"-R55.50"`, and `"R0.00"` respectively.

#### Scenario: Switching display currency without FX conversion
- **WHEN** the same `12550`-cent monetary value is formatted with `USD`, `EUR`, and `GBP`
- **THEN** it renders as `"$125.50"`, `"€125.50"`, and `"£125.50"` while the underlying minor-unit value remains `12550`.

### Requirement: Canonical Transaction Categories
The system MUST enforce the exact set of 10 canonical transaction categories (`Entertainment`, `Bills`, `Groceries`, `Dining Out`, `Transportation`, `Personal Care`, `Education`, `Lifestyle`, `Shopping`, `General`) and reject any unrecognized value with a validation error.

#### Scenario: Accepting a canonical category
- **WHEN** any of the 10 canonical category names (such as `"Dining Out"` or `"Personal Care"`) is validated
- **THEN** the system returns an immutable category value object matching that canonical name and exposes all 10 categories in canonical order.

#### Scenario: Rejecting a non-canonical category
- **WHEN** an unknown, blank, or mis-cased category value such as `"Utilities"` or `"groceries"` is validated
- **THEN** the system rejects it with a `ValidationError`.

### Requirement: Canonical Design-System Theme Colors
The system MUST enforce the 15 canonical design-system theme colors mapped to their exact names, CSS custom property tokens, and lowercase hex values from `src/app/globals.css`, rejecting unrecognized colors with a validation error.

#### Scenario: Resolving canonical theme colors by hex or name
- **WHEN** a canonical theme color is resolved by hex (such as `"#277c78"` or `"#277C78"`) or canonical name (such as `"Army Green"`)
- **THEN** the system returns an immutable theme color carrying its canonical name, CSS token (`--green`, `--army-green`), and normalized lowercase hex (`#277c78`, `#7f9161`), and exposes all 15 colors in canonical order.

#### Scenario: Rejecting a non-canonical theme color
- **WHEN** a non-palette hex such as `"#000000"` or an unknown name such as `"Crimson"` is validated
- **THEN** the system rejects it with a `ValidationError`.

### Requirement: Reference Date Resolution Policy
The system MUST resolve the active evaluation reference date from the user's latest transaction timestamp when present, falling back to the supplied current clock timestamp when no transactions exist, and rejecting invalid dates with a validation error.

#### Scenario: User has at least one transaction
- **WHEN** the reference date policy is resolved with a latest transaction date of `2024-08-19T14:23:11Z` and a current timestamp of `2026-12-13T10:00:00Z`
- **THEN** the resolved reference date equals `2024-08-19T14:23:11Z` and mutating the returned `Date` does not mutate the input `Date`.

#### Scenario: User has no transactions
- **WHEN** the reference date policy is resolved with `null` or `undefined` as the latest transaction date and a current timestamp of `2026-12-13T10:00:00Z`
- **THEN** the resolved reference date equals `2026-12-13T10:00:00Z` as a defensive copy.

#### Scenario: Rejecting invalid date inputs
- **WHEN** either a non-null latest transaction date or the fallback `now` timestamp is an invalid `Date` (`NaN` time value)
- **THEN** the system rejects the call with a `ValidationError`.

### Requirement: Shared Domain Error Hierarchy
The system MUST provide a pure-TypeScript base `DomainError` contract with a stable machine-readable `code` and concrete shared error subclasses (`ValidationError`, `NotFoundError`, `ConflictError`, `UnauthorizedError`) that preserve `instanceof` checks and optional structured field-level validation details.

#### Scenario: Throwing and catching typed domain errors
- **WHEN** `ValidationError`, `NotFoundError`, `ConflictError`, or `UnauthorizedError` is instantiated and thrown
- **THEN** each instance is both `instanceof Error` and `instanceof DomainError`, preserves its own subclass `instanceof` identity and `name`, and exposes its canonical `code` (`VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `UNAUTHORIZED`).

#### Scenario: Preserving field-level validation metadata
- **WHEN** a `ValidationError` is created with field-specific errors (such as `{ currency: "Unsupported currency" }`)
- **THEN** consumers can read those structured `fieldErrors` alongside the error message for inline form display.

#### Scenario: Extending the base contract in feature domains
- **WHEN** a downstream bounded context defines a feature-specific error subclass extending `DomainError` or `ConflictError`
- **THEN** it inherits the `DomainError` prototype chain, machine-readable `code`, and optional structured metadata without introducing cross-feature imports.
