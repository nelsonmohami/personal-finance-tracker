# Proposal

## Why

Users currently can only authenticate with email and password (or the shared Demo Account), which adds friction during sign-up and returning sign-in. Integrating Google OAuth via the existing Better Auth stack lets users sign up and log in with one click while reusing the existing Drizzle `accounts` schema, account-linking, and dashboard onboarding flow.

## What Changes

- Enable Google OAuth as a social provider in Better Auth when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` environment variables are configured, with trusted email account linking for existing users.
- Automatically provision a valid empty financial account (`account_balances` initialized to `0` cents) when a brand-new user is created via Google OAuth so they land directly on the Overview dashboard with the optional onboarding guide ready.
- Add a **"Continue with Google"** button (with Google brand icon, loading state, and OAuth error feedback) to both `/login` and `/signup`, rendered only when Google OAuth is configured on the server.
- Detect passwordless (OAuth-only) accounts in the user profile and display a clear informational note in Profile → Security instead of the password-change form.
- Document Google OAuth environment variables and Google Cloud Console callback URI setup in `.env.example` and `README.md`.

## Capabilities

### New Capabilities
- `google-oauth`: Google OAuth sign-in, first-time user account provisioning, trusted email account linking, OAuth callback error handling, and passwordless account security UX.

### Modified Capabilities
<!-- No existing main specs under openspec/specs/ are modified by this change. -->

## Impact

- **Auth & Identity Infrastructure**: `src/features/identity/infrastructure/better-auth.config.ts`, `src/features/identity/infrastructure/auth-adapter.ts`, `src/infrastructure/container.ts`, and a new Better Auth client helper for initiating social sign-in.
- **Identity Application & Presentation**: `UserProfileDto`, `GetUserProfileUseCase`, `UserRepository` / `DrizzleUserRepository` (checking whether a user has a credential password), `LoginForm`, `SignupForm`, `SecurityCard`, `/login`, and `/signup`.
- **Database**: No schema migration required — `accounts` table in `src/infrastructure/db/schema/auth.ts` already supports OAuth provider tokens and account IDs.
- **Environment & Docs**: `.env.example`, `README.md`, and `SPEC.md` (already lists Google Auth under v1).
