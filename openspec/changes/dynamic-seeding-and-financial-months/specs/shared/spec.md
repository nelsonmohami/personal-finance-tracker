## ADDED Requirements

### Requirement: Financial Month Period Calculation
The system SHALL represent a user's financial month using a configurable start day between `1` and `28` (defaulting to `1`) and compute deterministic UTC half-open boundaries `[startDate, endDateExclusive)` for any given calendar date or `YYYY-MM` period key.

#### Scenario: Standard calendar month when start day is 1
- **WHEN** a financial month is constructed for key `2027-01` with `startDay = 1`
- **THEN** `startDate` is `2027-01-01T00:00:00.000Z`, `endDateExclusive` is `2027-02-01T00:00:00.000Z`, and the display label identifies January 2027.

#### Scenario: Custom payday cycle when start day is greater than 1
- **WHEN** a financial month is resolved for date `2027-01-10T12:00:00.000Z` with `startDay = 25`
- **THEN** the resolved period starts on `2026-12-25T00:00:00.000Z`, ends exclusively on `2027-01-25T00:00:00.000Z`, and formats a range label such as `25 Dec 2026 – 24 Jan 2027`.

#### Scenario: Stepping to previous and next financial months
- **WHEN** `previous()` or `next()` is invoked on a financial month
- **THEN** the system returns the adjacent non-overlapping financial month preserving the configured `startDay` across year boundaries.

#### Scenario: Rejecting invalid start day or malformed period key
- **WHEN** a start day outside `1..28` or a malformed `YYYY-MM` key is supplied
- **THEN** the system rejects the input with a validation error.
