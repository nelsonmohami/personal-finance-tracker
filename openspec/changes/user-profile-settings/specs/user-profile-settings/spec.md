# Spec Delta

## Purpose

Defines the `/profile` user profile and configurable settings workspace: profile details editing, display currency selection, password change and sign-out security, permanent account deletion with demo-account protection, and desktop/mobile navigation integration.

## ADDED Requirements

### Requirement: Profile Details Management
The system SHALL allow authenticated users at `/profile` to view their display name, read-only email, member-since date, and avatar, and to update their display name (`1..60` trimmed characters) and avatar selection.

#### Scenario: Updating display name and avatar
- **WHEN** an authenticated user updates their display name or chooses an avatar preset on `/profile` and saves
- **THEN** the `User` record persists the updated name and avatar, `/profile` and dashboard layouts revalidate, and a success toast is shown.

#### Scenario: Rejecting invalid display name
- **WHEN** a user submits an empty display name or a name longer than 60 characters
- **THEN** the system rejects the mutation with a validation error, displays an inline field error, and leaves stored profile data unchanged.

### Requirement: Display Currency Preference UI
The system SHALL allow authenticated users at `/profile` to view and switch their preferred display currency among `ZAR`, `USD`, `EUR`, and `GBP`, updating formatting and input prefixes across all dashboard routes without converting stored minor-unit values.

#### Scenario: Switching preferred currency from /profile
- **WHEN** an authenticated user selects `USD` on `/profile` and saves
- **THEN** `currency = "USD"` persists on their `User` record, all dashboard routes revalidate to render `$` prefixes and symbols, underlying integer-cent values remain unchanged, and a success toast is shown.

### Requirement: Password Security, Sign-Out, and Demo Account Guard
The system SHALL allow authenticated non-demo users to change their password on `/profile` by providing their current password and a matching new password (`>= 8` characters), and SHALL block password changes and account deletion for the shared demo account (`demo@finance.app`).

#### Scenario: Changing password with valid current password
- **WHEN** a non-demo user submits their correct current password and a valid matching new password (`>= 8` characters)
- **THEN** the password updates via the auth provider, form fields reset, and a success toast is displayed.

#### Scenario: Rejecting incorrect current password
- **WHEN** a user submits an incorrect current password
- **THEN** the system rejects the change and displays an inline error on the current password field.

#### Scenario: Protecting the shared demo account
- **WHEN** the authenticated user is `demo@finance.app`
- **THEN** password change and account deletion controls display an explanatory notice, are disabled in the UI, and are rejected server-side if invoked directly.

### Requirement: Permanent Account Deletion and Profile Navigation
The system SHALL allow authenticated non-demo users to permanently delete their account from `/profile` after typing their account email in a confirmation dialog, cascading deletion across all user-owned data and redirecting to `/login`, and SHALL expose a `/profile` link in desktop and mobile navigation.

#### Scenario: Confirming permanent account deletion
- **WHEN** a non-demo user types their exact account email in the Delete Account dialog and confirms
- **THEN** the system deletes the `User` record (cascading sessions, accounts, balance, transactions, budgets, and pots), clears the session, and redirects to `/login`.

#### Scenario: Navigating to /profile on desktop and mobile
- **WHEN** an authenticated user views the app on desktop (`Sidebar`) or tablet/mobile (`BottomNav`)
- **THEN** a keyboard-accessible **Profile** link navigates to `/profile` with active route styling (`aria-current="page"`).
