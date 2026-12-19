# Spec Delta

## Purpose

Defines the recurring bills capability: deduplicating recurring vendor transactions into monthly bills, classifying Paid, Upcoming, and 5-day Due Soon statuses against the active reference date, aggregating summary totals, and supporting URL-synced search and sorting.

## ADDED Requirements

### Requirement: Monthly Recurring Bill Deduplication
The system SHALL derive recurring bills exclusively from the authenticated user's transactions marked as recurring, deduplicated to one entry per vendor name using the latest occurrence to determine the current positive bill amount and monthly due day (`1..31`).

#### Scenario: Deduplicating multiple months of the same recurring bill
- **WHEN** a user has recurring transactions for `"Spark Electric Solutions"` on June 2, July 2, and August 2 with varying or identical amounts
- **THEN** the recurring bills ledger produces a single bill for `"Spark Electric Solutions"` displaying `Monthly - 2nd` and the positive magnitude of the August 2 amount.

#### Scenario: User with no recurring transactions
- **WHEN** an authenticated user has zero transactions marked as recurring
- **THEN** the system returns an empty bill list with zero counts and zero monetary totals formatted in the user's active currency.

### Requirement: Recurring Bill Due-Status Classification
The system SHALL classify each deduplicated bill relative to the active reference day (`dayOfMonth` of the user's latest transaction, or the current clock if none exist) as Paid (`dueDay <= referenceDay`), Due Soon (`referenceDay < dueDay <= referenceDay + 5`), or Upcoming (`dueDay > referenceDay + 5`).

#### Scenario: Five-day Due Soon boundary classification
- **WHEN** the active reference day is `19` and deduplicated bills fall on days `19`, `20`, `24`, and `25`
- **THEN** day `19` is classified as Paid, days `20` and `24` are classified as Due Soon, and day `25` is classified as Upcoming.

#### Scenario: Latest non-recurring transaction drives reference date
- **WHEN** a user's newest transaction overall is non-recurring on August 19 while their newest recurring transaction is on August 15
- **THEN** bill status evaluation uses day `19` rather than day `15` as the active reference day.

### Requirement: Recurring Bills Summary Aggregation
The system SHALL compute Total Bills plus separate counts and monetary sums for Paid Bills, Total Upcoming (inclusive of Due Soon bills), and Due Soon across all deduplicated bills in the user's configured currency, unaffected by table search filters.

#### Scenario: Aggregating summary counts and totals
- **WHEN** deduplicated recurring bills include Paid, Due Soon, and later Upcoming bills
- **THEN** Total Bills equals the sum of all deduplicated bills, Paid Bills sums only Paid bills, Total Upcoming counts and sums both Due Soon and later Upcoming bills, and Due Soon counts and sums only bills in the 5-day Due Soon window.

#### Scenario: Preserving summary totals during vendor search
- **WHEN** a user filters the recurring bills table by entering a search query
- **THEN** the table displays only matching vendors while Total Bills and Summary totals continue reflecting all deduplicated recurring bills.

### Requirement: URL-Synced Search, Sort, and Accessible Presentation
The system SHALL filter visible recurring bills by case-insensitive vendor name search and sort by `latest` (`dueDay` ascending, default), `oldest` (`dueDay` descending), `atoz`, `ztoa`, `highest`, and `lowest` synced to URL query parameters across responsive, keyboard-accessible views.

#### Scenario: Searching and sorting recurring bills via URL parameters
- **WHEN** a user enters search text or chooses `oldest`, `atoz`, `ztoa`, `highest`, or `lowest` on `/recurring-bills`
- **THEN** the visible rows filter by vendor name and order accordingly (`latest` by `dueDay` ascending `1..31`, `oldest` by `dueDay` descending `31..1`, `atoz`/`ztoa` alphabetically, `highest`/`lowest` by bill amount) while updating URL query parameters.

#### Scenario: Status indicators and responsive accessibility
- **WHEN** Paid, Due Soon, and Upcoming bills render on desktop, tablet, or mobile viewports
- **THEN** Paid rows show a green check indicator, Due Soon rows show a red alert indicator and red amount text, empty search matches show a clear-search prompt, and all controls remain keyboard operable with visible focus rings.

#### Scenario: In-button active sort indicator on mobile
- **WHEN** a mobile user selects a non-default sort order on `/recurring-bills`
- **THEN** the compact mobile Sort icon button displays an active visual indicator inside the button and exposes the active sort label in its accessible name.
