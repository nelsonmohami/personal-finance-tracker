# Design

## Context

See `proposal.md` for motivation and scope. The `identity` bounded context already has:
- `users` table with `id`, `name`, `email`, `image`, `currency`, `createdAt`, `updatedAt` and `ON DELETE CASCADE` on all child tables (`sessions`, `accounts`, `account_balances`, `transactions`, `budgets`, `pots`).
- `UpdateCurrencyPreferenceUseCase`, `LogoutUserUseCase`, `UserRepository.updateCurrency`, and `UserRepository.deleteById`.
- `BetterAuthAdapter` implementing `AuthServicePort` and `SessionServicePort`.
- `sonner` toasts, `Dialog`, `Input`, `Select`, `Avatar`, `NavigationProgressBar`, and global `cursor: pointer`.

## Goals / Non-Goals

**Goals:**
- Keep all profile, currency, password, and account deletion logic strictly inside `src/features/identity/` following Clean Architecture & `eslint-plugin-boundaries`.
- Enforce the Demo Account guard (`demo@finance.app`) at **both** the application use-case layer (server-side authoritative) and the UI layer (clear notice + disabled controls).
- Revalidate all dashboard routes (`/`, `/transactions`, `/budgets`, `/pots`, `/recurring-bills`, `/profile`) whenever currency or profile details change.

**Non-Goals:**
- Email change / email verification flow.
- Binary image file uploads or external blob storage.

## Decisions

### 1. Module Layout Inside `src/features/identity/`
```text
src/features/identity/
├── domain/
│   ├── entities/user.ts                      # + image, USER_MAX_NAME_LENGTH=60, rename(), changeImage()
│   └── repositories/user.repository.ts       # + updateProfile()
├── application/
│   ├── ports/auth-service.port.ts            # + changePassword()
│   ├── dtos/profile.dto.ts                   # UserProfileDto, UpdateProfileInput, ChangePasswordInput, DeleteAccountInput
│   └── use-cases/
│       ├── get-user-profile.use-case.ts
│       ├── update-profile.use-case.ts
│       ├── change-password.use-case.ts
│       └── delete-account.use-case.ts
├── infrastructure/
│   ├── mappers/user.mapper.ts                # + image field mapping
│   ├── drizzle-user.repository.ts            # + updateProfile()
│   └── auth-adapter.ts                       # + changePassword() via auth.api.changePassword
└── presentation/
    ├── schemas/profile.schema.ts
    ├── actions/profile.actions.ts
    └── components/
        ├── profile-view.tsx
        ├── profile-details-card.tsx
        ├── currency-preference-card.tsx
        ├── security-card.tsx
        └── delete-account-dialog.tsx
```

### 2. Curated Avatar Presets + Initials Fallback
- Reuse existing avatar assets under `/assets/images/avatars/` (or `"initials"` / `null` for initials-only avatar) so no external image hosts or file uploads are needed, validated against an allowlist in `profile.schema.ts` and `User.changeImage`.

### 3. Demo Account Guard
- Inject `demoEmail` (from `DEFAULT_DEMO_ACCOUNT.email`, `"demo@finance.app"`) into `ChangePasswordUseCase`, `DeleteAccountUseCase`, and `GetUserProfileUseCase` (which returns `isDemoAccount: boolean` in `UserProfileDto`).
- If `user.email.value === demoEmail`, `ChangePasswordUseCase` and `DeleteAccountUseCase` throw `ValidationError` (`"This action is disabled for the shared demo account."`).

### 4. Account Deletion Ordering
- `DeleteAccountUseCase` verifies `confirmationEmail.trim().toLowerCase() === user.email.value`, checks demo-account guard, calls `authService.signOut()` (best-effort to clear session cookie), and calls `userRepository.deleteById(user.id)` (PostgreSQL cascades all child rows). `deleteAccountAction` then redirects to `/login`.

### 5. Navigation Integration
- **Desktop (`Sidebar`)**: Add a `Profile` link (`/profile`) with a `User` icon (`lucide-react`) in the sidebar footer right above `logoutSlot`, respecting minimized state (`aria-label` + `title`).
- **Mobile / Tablet (`BottomNav`)**: Pass a `Profile` link in place of the standalone `LogoutButton` on `BottomNav` so the bottom bar stays at 6 evenly spaced items (`grid-cols-6`), with Sign Out prominently placed in the Security card on `/profile`.

## Risks / Trade-offs

- **Better Auth `changePassword` error shape** → Wrap `this.auth.api.changePassword({ body: { currentPassword, newPassword, revokeOtherSessions }, headers: await headers() })` and map `APIError` (`INVALID_PASSWORD` / `400` / `401`) to `ValidationError` with `fieldErrors: { currentPassword: "Current password is incorrect." }`.
- **Session staleness after name/currency update** → Better Auth reads user fields from the DB session lookup; calling `revalidatePath("/", "layout")` refreshes all Server Components immediately.
