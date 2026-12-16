# Spec Delta

## Purpose

Defines user registration with automatic starter financial seeding, email/password authentication, one-click demo access, currency preference management, and route protection across dashboard and auth views.

## ADDED Requirements

### Requirement: Account Registration with Automatic Seeding
The system SHALL allow new visitors to register at `/signup` with a name, unique email address, password of at least 8 characters, and optional preferred currency (defaulting to `"ZAR"`), automatically provisioning starter financial data scoped to the new user inside an atomic onboarding workflow.

#### Scenario: Successful registration with default currency
- **WHEN** a visitor submits a valid name, unique email address, and password of at least 8 characters without choosing a custom currency
- **THEN** the system creates the account with currency `"ZAR"`, seeds starter balance, transactions, budgets, and savings pots for that user, establishes an authenticated session, and redirects to `/`.

#### Scenario: Successful registration with explicit supported currency
- **WHEN** a visitor selects `"USD"`, `"EUR"`, or `"GBP"` during registration with valid account details
- **THEN** the system persists the chosen currency preference on the user account and seeds starter data without converting minor-unit values.

#### Scenario: Duplicate email registration
- **WHEN** a visitor submits an email address already registered in the system (case-insensitive)
- **THEN** registration fails with a `ConflictError` and displays an inline error without leaking sensitive account details.

#### Scenario: Invalid registration input
- **WHEN** the name is blank, email format is invalid, password is shorter than 8 characters, or currency is unsupported
- **THEN** the system rejects submission and displays inline validation messages per offending field.

#### Scenario: Atomic cleanup if starter seeding fails
- **WHEN** starter data provisioning fails after user creation during registration
- **THEN** the system rolls back seeded records, removes the partially provisioned account/session, and surfaces an error without leaving an unseeded user logged in.

### Requirement: Account Login, Logout, and Demo Access
The system SHALL authenticate existing users at `/login` via email and password, allow authenticated users to sign out, and provide a one-click Demo Account option for immediate exploration.

#### Scenario: Valid email and password login
- **WHEN** an existing user submits valid credentials on `/login`
- **THEN** the system creates an authenticated session and redirects to `/`.

#### Scenario: Invalid login credentials
- **WHEN** a visitor submits an unknown email address or incorrect password
- **THEN** the system rejects authentication with an `UnauthorizedError` and displays a generic invalid-credentials message without revealing whether the email exists.

#### Scenario: One-click demo account access
- **WHEN** a visitor activates the Demo Account action on `/login`
- **THEN** the system idempotently ensures the pre-seeded demo account exists with `"ZAR"` currency, signs the visitor into an authenticated demo session, and redirects to `/`.

#### Scenario: User logout
- **WHEN** an authenticated user triggers the logout action from dashboard navigation
- **THEN** the active session is invalidated and the user is redirected to `/login`.

### Requirement: User Currency Preference
The system SHALL allow authenticated users to view and update their preferred display currency among supported ISO 4217 codes (`ZAR`, `USD`, `EUR`, `GBP`) without performing foreign-exchange conversion on stored minor-unit amounts.

#### Scenario: Updating preferred currency
- **WHEN** an authenticated user updates their currency preference to `"USD"`, `"EUR"`, or `"GBP"`
- **THEN** the new currency code persists on their user record, dashboard routes revalidate, and stored minor-unit amounts remain unchanged.

#### Scenario: Rejecting unsupported currency update
- **WHEN** an authenticated request supplies an unsupported or malformed currency code
- **THEN** the system rejects the update with a `ValidationError` and preserves the existing currency preference.

### Requirement: Two-Layer Route Protection and Responsive Auth Shell
The system SHALL protect all dashboard routes (`/`, `/transactions`, `/budgets`, `/pots`, `/recurring-bills`) and mutating actions behind valid session verification, redirect authenticated users away from `/login` and `/signup`, and present accessible, keyboard-navigable auth forms across desktop, tablet, and mobile viewports.

#### Scenario: Unauthenticated visitor accesses a dashboard route
- **WHEN** an unauthenticated visitor navigates to any route in `(dashboard)`
- **THEN** the system redirects the visitor to `/login`.

#### Scenario: Authenticated user visits an auth route
- **WHEN** an authenticated user navigates to `/login` or `/signup`
- **THEN** the system redirects the user to `/`.

#### Scenario: Unauthenticated mutation request
- **WHEN** a protected server action is invoked without a valid session
- **THEN** the system rejects the operation with `UnauthorizedError` or redirects to `/login` without mutating user data.

#### Scenario: Responsive and keyboard-accessible auth layout
- **WHEN** a visitor interacts with `/login` or `/signup` on desktop, tablet, or mobile viewports using keyboard navigation alone
- **THEN** desktop displays the split brand panel alongside the centered auth card, tablet/mobile display the compact top header above the card, all controls show visible focus rings, and validation errors appear inline near their fields.
