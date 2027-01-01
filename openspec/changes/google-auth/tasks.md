# Tasks

## 1. Better Auth Google Provider & Account Provisioning

- [x] 1.1 Add `isGoogleAuthConfigured()` helper and configure conditional `socialProviders.google`, `account.accountLinking` (`trustedProviders: ["google"]`), and `databaseHooks.account.create.after` (for non-credential OAuth accounts) in `src/features/identity/infrastructure/better-auth.config.ts`; verify with unit tests covering enabled vs disabled env configurations.
- [x] 1.2 Wire the OAuth provisioning callback in `src/infrastructure/container.ts` to idempotently initialize `account_balances` (`0` cents) via `userSeeder.initializeEmptyAccount` (ensuring `onConflictDoNothing` safety); verify with an integration/unit test that repeat calls do not overwrite existing balances.
- [x] 1.3 Document `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and the `<BETTER_AUTH_URL>/api/auth/callback/google` redirect URI in `.env.example` and `README.md`; verify `.env.example` and `README.md` match the exact env var names read in `better-auth.config.ts`.

## 2. Passwordless Account Detection & Profile Security

- [x] 2.1 Add `hasCredentialPassword(userId: string): Promise<boolean>` to `UserRepository`, `DrizzleUserRepository`, and `InMemoryUserRepository`, and expose `hasPassword: boolean` on `UserProfileDto` via `GetUserProfileUseCase`; verify with updated `profile.use-cases.test.ts` and `drizzle-user.repository.test.ts`.
- [x] 2.2 Update `SecurityCard` (`src/features/identity/presentation/components/security-card.tsx`) to display a clear informational notice for OAuth-only users (`!profile.hasPassword`) instead of the password-change form, while keeping existing Demo Account and credential-user behavior unchanged; verify with `npm run lint` and visual/DOM inspection.

## 3. Login & Sign Up Google OAuth UI

- [x] 3.1 Create a browser Better Auth client helper (`src/features/identity/presentation/lib/auth-client.ts`) and a reusable `GoogleAuthButton` component (Google brand SVG icon, loading state, inline error handling, accessible focus ring, responsive full-width layout); verify ESLint boundary rules pass with `npm run lint`.
- [x] 3.2 Pass `isGoogleAuthEnabled` from `src/app/(auth)/login/page.tsx` and `src/app/(auth)/signup/page.tsx` into `LoginForm` and `SignupForm`, render `GoogleAuthButton` with a clean `"or"` divider when enabled, and display inline OAuth callback error alerts when `?error=` is present on `/login`; verify both enabled and disabled states render cleanly across mobile, tablet, and desktop.

## 4. End-to-End Verification

- [x] 4.1 Run `npm run lint`, full `npm run test` (unit + Drizzle PostgreSQL integration tests), and `npm run build` and verify zero errors across all checks.
