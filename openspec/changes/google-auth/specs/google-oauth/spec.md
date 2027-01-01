## ADDED Requirements

### Requirement: Conditional Google OAuth Availability
The system SHALL enable Google OAuth authentication only when both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are configured in the server environment, and SHALL continue operating normally with email/password and Demo Account authentication when those variables are absent.

#### Scenario: Google OAuth credentials are configured
- **WHEN** the server starts with non-empty `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` values
- **THEN** the `/login` and `/signup` pages render the "Continue with Google" button and the auth endpoints accept Google OAuth sign-in requests

#### Scenario: Google OAuth credentials are not configured
- **WHEN** either `GOOGLE_CLIENT_ID` or `GOOGLE_CLIENT_SECRET` is missing or empty
- **THEN** the `/login` and `/signup` pages hide the "Continue with Google" button and email/password and Demo Account authentication continue to work without errors

### Requirement: Sign In and Sign Up with Google
The system SHALL allow users on `/login` and `/signup` to initiate a Google OAuth flow that redirects to Google, verifies the callback, creates an authenticated session, and redirects the user to `/` (Overview).

#### Scenario: Returning user signs in with Google
- **WHEN** a user with an existing Google-linked account clicks "Continue with Google" and completes Google authorization
- **THEN** the system creates a valid session for that user and redirects them to `/`

#### Scenario: OAuth authorization is cancelled or fails
- **WHEN** the user cancels Google consent or the OAuth callback returns an error
- **THEN** the system redirects back to `/login` with an error indicator and displays a clear inline error alert without crashing

### Requirement: First-Time Google User Financial Account Provisioning
When a brand-new user authenticates via Google OAuth for the first time, the system MUST automatically initialize their financial account with default currency (`ZAR`), default financial month start day (`1`), a zero-balance account record (`0` cents), and default engagement preferences so the dashboard renders without missing-account errors.

#### Scenario: Brand-new user signs up with Google
- **WHEN** a user whose email has no existing account completes Google OAuth sign-in
- **THEN** the system creates the user and linked Google account record, initializes their account balance to `0` cents, and lands them on `/` with the optional onboarding guide available

#### Scenario: Provisioning is idempotent on repeat sign-in
- **WHEN** an existing user signs in again via Google OAuth
- **THEN** the system does not overwrite or reset their existing balance, transactions, budgets, pots, or preferences

### Requirement: Trusted Account Linking by Email
When a user who previously registered with email and password signs in with Google using the same verified email address, the system SHALL link the Google provider to the existing user account instead of creating a duplicate user or failing with a conflict.

#### Scenario: Existing email/password user signs in with Google
- **WHEN** an existing user with `alex@example.com` completes Google OAuth with verified email `alex@example.com`
- **THEN** the system links the Google OAuth account to the existing user and signs them into their existing financial data

### Requirement: Passwordless OAuth Account Security Handling
The system SHALL detect whether the authenticated user has a password-based credential account and, for OAuth-only users without a local password, SHALL display an informational notice in Profile → Security instead of presenting an unusable password-change form.

#### Scenario: Google-only user views Profile Security section
- **WHEN** a user who registered exclusively via Google OAuth opens `/profile`
- **THEN** the Security card informs them that their sign-in is managed by Google and hides or disables the current/new password change form

#### Scenario: Email/password or linked user views Profile Security section
- **WHEN** a user with a credential password (including a user who later linked Google) opens `/profile`
- **THEN** the Security card displays the standard password update form as before
