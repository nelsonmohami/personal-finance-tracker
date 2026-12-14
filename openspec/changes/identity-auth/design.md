# Design

## Context

See `proposal.md` for motivation and scope. `identity` builds on `shared-domain-kernel` (`Currency`, `DomainError`, `ValidationError`, `ConflictError`, `UnauthorizedError`, `NotFoundError`) and `database-infrastructure` (`users`, `sessions`, `accounts`, `verifications`, `DrizzleUnitOfWork`, `DrizzleUserSeeder`, `SystemClock`, `container.ts`).

Repository constraints shaping this design:
- `eslint.config.mjs` enforces `eslint-plugin-boundaries`:
  - `src/features/identity/domain` may only import `shared-domain` and own `feature-domain`.
  - `src/features/identity/application` may only import `shared-domain`, `shared-application`, and own `feature-domain`/`feature-application`.
  - `no-restricted-imports` forbids `better-auth`, `drizzle-orm`, `zod`, `react`, and `next/*` inside `domain/` and `application/`.
  - `src/app/**` (`app`) may import `container` (`src/infrastructure/container.ts`) and `feature-presentation`/`feature-application`, **never** `feature-infrastructure`.
- `next.config.ts` enables `cacheComponents: true`, meaning any Server Component that reads `headers()` or `cookies()` must be wrapped in `<Suspense>` (or use `"use cache: private"` behind `<Suspense>`), and Next.js 16 uses `src/proxy.ts` (exporting `proxy()`) rather than `middleware.ts`.
- `src/app/globals.css` provides Figma color/spacing/radius tokens (`--grey-900`, `--beige-100`, `--beige-500`, `--white`, `--red`, `text-preset-*`), and `public/assets/images/logo-large.svg` is already present.

## Goals / Non-Goals

**Goals:**
- Keep `identity` domain and application use cases decoupled from `better-auth` and `next/headers` via `AuthServicePort` and `SessionServicePort`.
- Integrate `better-auth` with Drizzle (`drizzleAdapter`), email/password auth, `currency` additional user field defaulting to `"ZAR"`, `session.cookieCache`, and `nextCookies()` plugin.
- Guarantee every newly registered user and the demo user receive starter financial data atomically (with compensating cleanup if seeding fails after Better Auth creates a user).
- Enforce two-layer route protection (`src/proxy.ts` cookie gate + authoritative `<Suspense>`-wrapped server session verification) compatible with Next.js 16.5 `cacheComponents: true`.
- Deliver accessible, Figma-token-styled `/login` and `/signup` pages with inline validation and one-click demo access.

**Non-Goals:**
- OAuth/social login providers, magic links, password reset emails, or 2FA.
- Building a dedicated account settings UI page (`UpdateCurrencyPreferenceUseCase` and `updateCurrencyPreferenceAction` are exposed for future UI wiring).

## Decisions

### 1. Module Layout & Composition Root Boundary Compliance
```text
src/features/identity/
├── domain/
│   ├── entities/user.ts
│   ├── value-objects/email.ts
│   ├── repositories/user.repository.ts
│   └── index.ts
├── application/
│   ├── dtos/auth.dto.ts
│   ├── ports/auth-service.port.ts
│   ├── ports/session-service.port.ts
│   ├── use-cases/
│   │   ├── register-user.use-case.ts
│   │   ├── login-user.use-case.ts
│   │   ├── login-demo.use-case.ts
│   │   ├── logout-user.use-case.ts
│   │   └── update-currency-preference.use-case.ts
│   └── index.ts
├── infrastructure/
│   ├── better-auth.config.ts
│   ├── auth-adapter.ts
│   ├── mappers/user.mapper.ts
│   ├── drizzle-user.repository.ts
│   └── index.ts
├── presentation/
│   ├── schemas/auth.schema.ts
│   ├── actions/auth.actions.ts
│   └── components/
│       ├── login-form.tsx
│       ├── signup-form.tsx
│       ├── session-guard.tsx
│       └── logout-button.tsx
└── tests/
    ├── fakes/
    │   ├── in-memory-user.repository.ts
    │   ├── fake-auth.service.ts
    │   └── fake-session.service.ts
    ├── domain/{email,user}.test.ts
    ├── application/{register-user,login-user,login-demo,update-currency-preference}.use-case.test.ts
    └── infrastructure/drizzle-user.repository.test.ts
```
Because `src/app/**` is forbidden from importing `src/features/identity/infrastructure/**`, `src/infrastructure/container.ts` exports `authRouteHandlers` (`toNextJsHandler(auth)`), `sessionService`, and all identity use cases (`registerUserUseCase`, `loginUserUseCase`, `loginDemoUseCase`, `logoutUserUseCase`, `updateCurrencyPreferenceUseCase`). `src/app/api/auth/[...all]/route.ts` simply re-exports `GET` and `POST` from `container.authRouteHandlers`.
- **Rationale**: Preserves strict Clean Architecture boundaries enforced by `eslint-plugin-boundaries` while keeping `app/` thin.

### 2. Better Auth Drizzle Configuration (`better-auth.config.ts`)
Configure `betterAuth(...)` with:
- `database: drizzleAdapter(db, { provider: "pg", schema: { user: users, session: sessions, account: accounts, verification: verifications } })`
- `emailAndPassword: { enabled: true, minPasswordLength: 8 }`
- `user: { additionalFields: { currency: { type: "string", required: true, defaultValue: "ZAR", input: true } } }`
- `session: { cookieCache: { enabled: true, maxAge: 5 * 60 } }`
- `plugins: [nextCookies()]` (kept **last** so Server Actions set cookies properly).
- **Rationale**: Uses Better Auth's built-in scrypt hashing, session rotation, cookie caching, and Next.js Server Action cookie handling while mapping directly to the tables from `database-infrastructure`.
- **Alternative considered**: Hand-rolled `scrypt` + custom session table — rejected per user choice in favor of Better Auth.

### 3. Registration Atomicity & Compensating Rollback with `UnitOfWork`
Better Auth's `auth.api.signUpEmail(...)` executes on its internal Drizzle adapter outside our `DrizzleUnitOfWork` transaction handle. To guarantee no unseeded user persists if `UserSeederPort.seedStarterData()` fails:
1. `RegisterUserUseCase` validates `name`, `Email`, password (`>= 8`), and `Currency` first, then checks `userRepository.findByEmail(email)` to fail fast with `ConflictError`.
2. Calls `authService.registerWithEmailPassword(...)` to create the user + credential account + session cookie.
3. Executes `unitOfWork.execute((tx) => userSeeder.seedStarterData(created.user.id, tx))`.
4. If step 3 throws, catches the error, calls `authService.signOut()` and `userRepository.deleteById(created.user.id)` (which cascades to `sessions`, `accounts`, and any partial data) as compensating cleanup, then rethrows.
- **Rationale**: Gives the exact atomic guarantee required by `SPEC.md` Section 5.3 even though Better Auth's HTTP/API signup runs its own DB writes.
- **Alternative considered**: Skipping cleanup and asking users to re-seed lazily on dashboard load — rejected because an unseeded user could observe empty balances or inconsistent state.

### 4. Idempotent One-Click Demo Login (`LoginDemoUseCase`)
`LoginDemoUseCase` uses deterministic demo credentials (`demo@finance.app`, name `"Demo User"`, currency `"ZAR"`, server-side password sourced from `DEMO_USER_PASSWORD` env var with a secure dev fallback so credentials are never exposed in client bundles or forms):
1. Looks up `demo@finance.app` via `UserRepository.findByEmail`.
2. If missing, registers the demo account via `authService.ensureDemoAccount(...)`; otherwise signs in via `authService.signInWithEmailPassword(...)`.
3. Runs `unitOfWork.execute((tx) => userSeeder.seedStarterData(demoUserId, tx))` — safe on every login because `DrizzleUserSeeder` is idempotent.
- **Rationale**: Works out-of-the-box on a fresh database without requiring a separate manual DB seed CLI step before clicking "Demo Account" on `/login`.

### 5. Two-Layer Route Protection with Next.js 16.5 `cacheComponents: true`
1. **Layer 1 (`src/proxy.ts`)**: Exports `proxy(request)` using `getSessionCookie(request)` from `better-auth/cookies` (edge-safe, zero DB queries) with a `matcher` covering dashboard routes (`/`, `/transactions/:path*`, `/budgets/:path*`, `/pots/:path*`, `/recurring-bills/:path*`) and auth routes (`/login`, `/signup`). Redirects cookie-less dashboard requests to `/login` and cookie-bearing `/login` or `/signup` requests to `/`.
2. **Layer 2 (Authoritative Server Verification)**:
   - `SessionServicePort.getCurrentSession()` / `requireSession()` reads `headers()` via `auth.api.getSession({ headers: await headers() })` and returns `{ userId, email, name, currency }`.
   - Because `next.config.ts` sets `cacheComponents: true`, awaiting session reads directly at the top of a layout without `<Suspense>` causes a Next.js 16 build error (`Uncached data was accessed outside of <Suspense>`). Therefore `src/app/(dashboard)/layout.tsx` and `src/app/(auth)/layout.tsx` render `<Suspense>` around an async `SessionGuard` / `GuestGuard` Server Component (backed by a `"use cache: private"` DAL helper) that redirects to `/login` or `/` on invalid/stale cookies.
   - Every mutating Server Action also calls `requireSession()` at entry.
- **Rationale**: Follows Next.js 16.5 `authentication-with-cache-components.md` and `auth` skill guidance (`getSessionCookie()` in `proxy.ts`, authoritative `auth.api.getSession()` in Server Components/Actions).

### 6. Auth Pages & Figma Design System Alignment
- `src/app/(auth)/layout.tsx`: Split desktop (`lg`+) layout with left `--grey-900` rounded container featuring `/assets/images/logo-large.svg` and finance tagline, and right centered `--white` `rounded-xl` auth card on `--beige-100`; `< lg` renders a compact `--grey-900` top bar with the logo above the centered card.
- `LoginForm` and `SignupForm` use React Hook Form + `@hookform/resolvers/zod` + Server Actions, visible focus rings (`focus-visible:ring-2`), password visibility toggles with `aria-label`, and inline field/form errors.
- Dashboard `Sidebar` and `BottomNav` add an accessible Sign Out button invoking `logoutAction`.

## Risks / Trade-offs

- **Better Auth `getSessionCookie` cookie-cache vs revoked DB sessions** → `proxy.ts` performs an optimistic cookie presence check only; `SessionGuard` and every Server Action call `auth.api.getSession()` to enforce DB-authoritative validity.
- **Client-side `cacheComponents` build strictness** → Wrapping `SessionGuard` and `GuestGuard` in `<Suspense>` prevents Next.js 16.5 `dynamic-server-error` build failures; verified explicitly by running `npm run build`.
- **Demo account shared state across concurrent visitors in single-tenant local dev** → Acceptable for v1 per `SPEC.md` Section 3.1 ("authenticates into a pre-seeded demo account"); visitors wanting isolated state can sign up in one step at `/signup`.
