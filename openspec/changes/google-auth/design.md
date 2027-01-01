# Design

## Context

See `proposal.md` for motivation. The application already runs Better Auth (`better-auth` with `drizzleAdapter` and `nextCookies`) mounted at `src/app/api/auth/[...all]/route.ts`. The Drizzle schema in `src/infrastructure/db/schema/auth.ts` already includes the full Better Auth `accounts` table (`accountId`, `providerId`, `accessToken`, `refreshToken`, `idToken`, `accessTokenExpiresAt`, `refreshTokenExpiresAt`, `scope`, `password`) and `users.image`. Currently, `createBetterAuth` only enables `emailAndPassword`, and `RegisterUserUseCase` is the only place that initializes a new user's `account_balances` row via `UserSeederPort`.

## Goals / Non-Goals

**Goals:**
- Configure Better Auth's built-in `socialProviders.google` and trusted account linking with zero database migrations.
- Guarantee every first-time Google user gets an initialized `account_balances` row (`0` cents) automatically and idempotently.
- Provide a clean, accessible **"Continue with Google"** button on `/login` and `/signup` that only appears when Google credentials are configured.
- Gracefully handle OAuth-only (passwordless) users in `Profile → Security` without breaking password users or the Demo Account.
- Keep domain layers pure and preserve all ESLint architectural boundaries.

**Non-Goals:**
- Adding other OAuth providers (GitHub, Apple, etc.) in this change.
- Allowing OAuth-only users to set a brand-new local password from Profile (can be added later if needed).
- Adding a separate post-OAuth currency/sample-data wizard screen (users land directly on `/` with default `ZAR` and can change currency/month-start in `/profile` or explore with the onboarding tour).

## Decisions

### 1. Conditional `socialProviders.google` in `createBetterAuth`
- **Decision**: Read `process.env.GOOGLE_CLIENT_ID` and `process.env.GOOGLE_CLIENT_SECRET` via a small helper (`isGoogleAuthConfigured()`). When both are non-empty, pass `socialProviders: { google: { clientId, clientSecret } }` and `account: { accountLinking: { enabled: true, trustedProviders: ["google"] } }` to `betterAuth(...)`.
- **Rationale**: Keeps local dev, CI, and Vitest integration suites working with zero required Google credentials, while enabling Google OAuth automatically as soon as env vars are present.
- **Alternative considered**: Throwing on startup if env vars are missing — rejected because local setups and automated tests should not require Google Cloud credentials.

### 2. Provisioning New Google Users via Better Auth `databaseHooks.user.create.after`
- **Decision**: Pass an optional `onUserCreated?: (userId: string) => Promise<void>` callback into `createBetterAuth(db, { onUserCreated })` wired in `src/infrastructure/container.ts` to call `userSeeder.initializeEmptyAccount(userId, 0)` (which uses `onConflictDoNothing` on `account_balances.userId` so it is 100% idempotent with `RegisterUserUseCase` and `LoginDemoUseCase`).
- **Rationale**: Email/password registration flows through `RegisterUserUseCase`, which initializes `account_balances` inside `UnitOfWork`, whereas Google OAuth creates the user directly inside Better Auth's `/api/auth/callback/google` route. Using `databaseHooks.user.create.after` with an idempotent `onConflictDoNothing` ensures Google users always have a valid balance row without breaking email/password signup's custom `startingBalance` or `includeSampleData` behavior!
- **Wait — verify `initializeEmptyAccount` vs `RegisterUserUseCase`**: When `RegisterUserUseCase` creates an email/password user with `startingBalance = 500` or `includeSampleData = true`, `databaseHooks.user.create.after` fires *during* `auth.api.signUpEmail` BEFORE `RegisterUserUseCase` runs `userSeeder.seedStarterData` or `userSeeder.initializeEmptyAccount(userId, startingBalanceCents)`. Therefore, we should either:
  - Only initialize in `databaseHooks.account.create.after` when `account.providerId !== "credential"` (i.e., OAuth providers like `"google"`!), OR
  - Make `initializeEmptyAccount` / `seedStarterData` upsert cleanly.
  - **Chosen**: Use `databaseHooks.account.create.after` checking `if (account.providerId !== "credential")` → idempotently ensure `account_balances` exists with `0` cents (`onConflictDoNothing`). That way email/password signup and demo seeding are 100% untouched, while Google OAuth users are guaranteed a balance row (and linking Google to an existing user safely no-ops due to `onConflictDoNothing`)!

### 3. Initiating Google OAuth from the Client
- **Decision**: Create a minimal `better-auth/react` client (`createAuthClient()`) in `src/features/identity/infrastructure/auth-client.ts` (exported via `src/features/identity/presentation` or a thin presentation helper) and invoke `authClient.signIn.social({ provider: "google", callbackURL: "/", errorCallbackURL: "/login?error=google_auth_failed" })` from a shared `GoogleAuthButton` component rendered in `LoginForm` and `SignupForm`.
- **Rationale**: Better Auth's `signIn.social` handles PKCE/state cookies and redirect URL generation cleanly in the browser without custom OAuth plumbing. `LoginPage` and `SignupPage` (Server Components) pass `isGoogleAuthEnabled={isGoogleAuthConfigured()}` as a boolean prop so client bundles never inspect server secrets.
- **Alternative considered**: Server Action calling `auth.api.signInSocial` and redirecting — works too, but `better-auth/react` `signIn.social` is the canonical, battle-tested pattern for OAuth state cookies in Next.js App Router.

### 4. Passwordless Detection on Profile (`hasPassword`)
- **Decision**: Add `hasCredentialPassword(userId: string): Promise<boolean>` to `UserRepository` (implemented in `DrizzleUserRepository` by querying `accounts` where `userId = ? AND providerId = 'credential' AND password IS NOT NULL`, and in `InMemoryUserRepository` defaulting to `true` with test override). Include `hasPassword: boolean` on `UserProfileDto` returned by `GetUserProfileUseCase`.
- **Rationale**: Preserves Clean Architecture boundaries (`GetUserProfileUseCase` depends only on `UserRepository`, not Drizzle or Better Auth) and makes `SecurityCard` behavior deterministic and unit-testable.

## Risks / Trade-offs

- **[Risk] Better Auth `baseURL` / callback mismatch in production deployments** → Mitigation: Document `BETTER_AUTH_URL` and the exact Google Cloud Console Authorized Redirect URI (`<BETTER_AUTH_URL>/api/auth/callback/google`) clearly in `.env.example` and `README.md`.
- **[Risk] `eslint-plugin-boundaries` violation if `presentation` imports directly from `infrastructure`** → Mitigation: Keep `createAuthClient()` inside `src/features/identity/presentation/lib/auth-client.ts` (since `better-auth/react` is a browser presentation SDK, not a server/DB adapter) or check existing boundary rules in `eslint.config.mjs`.
- **[Risk] Google user already has an email/password account** → Mitigation: `account.accountLinking: { enabled: true, trustedProviders: ["google"] }` safely links the Google account to the existing user, and `databaseHooks.account.create.after` uses `onConflictDoNothing` so existing balances are never overwritten.
