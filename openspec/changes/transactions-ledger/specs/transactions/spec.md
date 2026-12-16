# Spec Delta

## Purpose

Defines the per-user transactions ledger capability: fixed-size pagination, search across vendor names and amounts, canonical category filtering, multi-mode sorting synced to URL parameters, strict user isolation, and currency-aware responsive presentation.

## ADDED Requirements

### Requirement: Fixed-Size Transaction Ledger Pagination
The system SHALL paginate each user's transaction history at a fixed size of 10 items per page, clamping out-of-range page numbers to valid bounds and resetting to page 1 whenever search, category, or sort criteria change.

#### Scenario: Navigating across multiple pages of transactions
- **WHEN** a user has more than 10 matching transactions and views `/transactions`
- **THEN** page 1 renders 10 transactions with Previous disabled and Next enabled, and navigating to the final page renders the remaining items with Previous enabled and Next disabled.

#### Scenario: Clamping an out-of-range page parameter
- **WHEN** a user requests a page number below 1 or above the total available page count
- **THEN** the system clamps the active page to valid bounds without throwing an error or returning an empty overflow slice.

#### Scenario: Resetting pagination when filters or sort change
- **WHEN** a user is viewing page 3 and updates the search query, selected category, or sort option
- **THEN** the active page resets to 1 and the URL query parameters update to reflect the new criteria.

#### Scenario: Smooth scroll to top on pagination click
- **WHEN** a user clicks Previous, Next, or a numbered page button in the pagination bar
- **THEN** the viewport smoothly scrolls back to the top of the page as the target page loads.

### Requirement: Transaction Search and Category Filtering
The system SHALL filter transactions using a case-insensitive substring match against vendor name and formatted monetary amount, combined with optional filtering across `"All Transactions"` or any canonical transaction category.

#### Scenario: Searching by vendor name or formatted amount
- **WHEN** a user enters a substring matching a vendor name or a displayed monetary amount in the search box
- **THEN** only transactions whose vendor name or formatted amount in the user's active currency matches that substring are returned.

#### Scenario: Category deep-linking from external views
- **WHEN** a user navigates directly to `/transactions?category=Dining%20Out`
- **THEN** the category selector initializes to `"Dining Out"` and only `"Dining Out"` transactions are displayed.

#### Scenario: Empty search or filter results
- **WHEN** the active search text and category filter match zero transactions
- **THEN** the system displays an informative empty state prompting the user to adjust or clear active filters.

### Requirement: Transaction Sorting
The system SHALL support sorting transactions by `latest`, `oldest`, `atoz`, `ztoa`, `highest`, and `lowest` persisted in URL query parameters, defaulting to `latest` and using deterministic tie-breaking across pages.

#### Scenario: Default and chronological sorting
- **WHEN** a user visits `/transactions` without a `sort` parameter or selects `oldest`
- **THEN** `latest` orders transactions newest first by timestamp by default, and `oldest` orders transactions earliest first.

#### Scenario: Alphabetical and monetary amount sorting
- **WHEN** a user selects `atoz`, `ztoa`, `highest`, or `lowest`
- **THEN** transactions order by vendor name ascending/descending or signed monetary amount descending/ascending respectively, updating the `sort` URL parameter.

### Requirement: Scoped Ledger Access and Responsive Currency Presentation
The system SHALL restrict all transaction queries to the authenticated user, reject invalid canonical categories or non-integer amounts, and display signed amounts in the user's active currency across accessible desktop, tablet, and mobile layouts.

#### Scenario: Strict per-user transaction isolation
- **WHEN** an authenticated user queries transactions or reads recurring and latest transaction summaries
- **THEN** only records owned by that authenticated user are accessible or returned.

#### Scenario: Currency-aware signed formatting and responsive accessibility
- **WHEN** positive and negative transactions are rendered on desktop, tablet, or mobile viewports
- **THEN** positive amounts display with `+` in green and negative amounts display with `-` in dark grey using the user's configured currency symbol, tablet and desktop padding leaves filter/sort/category controls uncrowded, and all controls remain keyboard operable with visible focus indicators.

#### Scenario: In-button active filter and sort indicators on mobile
- **WHEN** a mobile user has a non-default category filter or non-default sort applied on `/transactions`
- **THEN** the corresponding mobile Sort or Category icon button displays an active visual indicator inside the button and exposes the active selection in its accessible label.

### Requirement: Content-Scoped Loading Progress Indicator
The system SHALL display a thin top progress bar scoped to the main content area (never overlapping the desktop sidebar) during dynamic navigations and actions, and SHALL suppress it when data is served instantaneously from cache.

#### Scenario: Progress bar appears on dynamic navigation or filter action without overlapping sidebar
- **WHEN** a user triggers a route navigation, pagination change, filter/sort update, or server action that awaits non-cached data
- **THEN** a thin progress bar animates along the top edge of the main content region to the right of the desktop sidebar and completes once the update settles.

#### Scenario: Progress bar stays hidden on instant cached reads
- **WHEN** a navigation or transition resolves instantaneously from cache within the reveal delay threshold
- **THEN** the top progress bar does not flash or appear.
