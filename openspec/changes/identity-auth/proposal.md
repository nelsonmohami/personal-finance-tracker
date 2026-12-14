# Proposal

## Why

Every personal finance ledger in this application must be isolated to an authenticated user, new signups must automatically receive starter financial data in their chosen currency (defaulting to `ZAR`), and dashboard routes (`/`, `/transactions`, `/budgets`, `/pots`, `/recurring-bills`) must be protected against unauthenticated access. Implementing the `identity` bounded context backed by Better Auth and the Drizzle PostgreSQL adapter establishes secure session management, registration with automatic seeding, demo exploration, and Next.js 16 route protection.

## What Changes

- Implement the `identity` domain layer (`src/features/identity/domain/`) in pure TypeScript:
  - `Email` value object (trimmed, lowercased, validated format) and `User` entity (`id`, `name`, `email`, `currency` defaulting to `ZAR`, `changeCurrency()`).
  - `UserRepository` port for user lookup, currency preference persistence, and compensating cleanup.
- Implement the `identity` application layer (`src/features/identity/application/`):
  - `AuthServicePort`, `SessionServicePort`, and DTOs (`RegisterUserInput`, `LoginUserInput`, `UpdateCurrencyPreferenceInput`, `AuthSession`, `AuthenticatedUserDto`).
  - Use cases: `RegisterUserUseCase` (auto-seeds starter data via `UserSeederPort` inside `UnitOfWork` with compensating cleanup on failure), `LoginUserUseCase`, `LoginDemoUseCase` (idempotent demo provisioning + sign-in), `LogoutUserUseCase`, and `UpdateCurrencyPreferenceUseCase`.
- Implement the `identity` infrastructure layer (`src/features/identity/infrastructure/`):
  - Configure `better-auth` (`drizzleAdapter` over `users`/`sessions`/`accounts`/`verifications`, `emailAndPassword` with `minPasswordLength: 8`, `currency` additional field defaulting to `"ZAR"`, `session.cookieCache`, and `nextCookies()` plugin last).
  - `BetterAuthAdapter` implementing `AuthServicePort` and `SessionServicePort`, plus `UserMapper` and `DrizzleUserRepository`.
  - Wire identity repositories, adapter, use cases, and `authRouteHandlers` in `src/infrastructure/container.ts`, and mount `src/app/api/auth/[...all]/route.ts`.
- Implement presentation, auth pages, and two-layer route protection:
  - Zod schemas (`auth.schema.ts`), thin Server Actions (`auth.actions.ts`), split responsive `(auth)` layout, `/login` (`LoginForm` with one-click Demo Account), `/signup` (`SignupForm` with optional currency defaulting to `ZAR`), and dashboard Logout controls in `Sidebar` / `BottomNav`.
  - Two-layer route protection via `src/proxy.ts` (`getSessionCookie` optimistic redirects) and authoritative `<Suspense>`-wrapped server-side session guards in `(dashboard)` and `(auth)` layouts compatible with `cacheComponents: true`.
- Add colocated tests and test doubles under `src/features/identity/tests/` (`fakes/`, `domain/`, `application/`, `infrastructure/`).

### Out of Scope

- Password reset emails, OAuth/social login providers, and multi-factor authentication (2FA).
- Dedicated user profile / account settings UI page (this change delivers `UpdateCurrencyPreferenceUseCase` and `updateCurrencyPreferenceAction` for downstream settings UI).

## Capabilities

### New Capabilities
- `identity`: User registration with automatic starter seeding, email/password login, one-click demo access, currency preference updates (`ZAR` default), session lifecycle, and two-layer `(dashboard)` / `(auth)` route protection.

### Modified Capabilities
<!-- None -->

## Impact

- **New code**: `src/features/identity/{domain,application,infrastructure,presentation,tests}/**`, `src/app/(auth)/**`, `src/app/api/auth/[...all]/route.ts`, and `src/proxy.ts`.
- **Modified code**: `src/infrastructure/container.ts`, `src/app/(dashboard)/layout.tsx`, and dashboard navigation components (`Sidebar` / `BottomNav`) for logout support.
- **Dependencies**: Adds `better-auth`, `zod`, `react-hook-form`, and `@hookform/resolvers`.
- **Prerequisites**: Depends on `shared-domain-kernel` (`Currency`, `DomainError`, `ValidationError`, `ConflictError`, `UnauthorizedError`, `NotFoundError`) and `database-infrastructure` (`users`/`sessions`/`accounts`/`verifications` schema, `DrizzleUnitOfWork`, `DrizzleUserSeeder`, `SystemClock`, `container.ts`).
