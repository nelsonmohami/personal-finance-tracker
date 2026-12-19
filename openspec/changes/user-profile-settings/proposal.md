# Proposal

## Why

Users currently have no UI to view or manage their account profile, switch their preferred display currency (`UpdateCurrencyPreferenceUseCase` is implemented but unexposed), change their password, or permanently delete their account. Adding a dedicated `/profile` page inside the `identity` bounded context exposes all configurable user settings in one accessible, cohesive workspace.

## What Changes

- Extend the `identity` domain layer (`src/features/identity/domain/`):
  - Extend `User` entity with optional `image` (`string | null`), `USER_MAX_NAME_LENGTH = 60`, `rename(name, now)`, and `changeImage(image, now)` invariants.
  - Extend `UserRepository` port with `updateProfile(userId, { name, image }, updatedAt, tx?)`.
- Extend the `identity` application layer (`src/features/identity/application/`):
  - Extend `AuthServicePort` with `changePassword(input)` (current password, new password, revoke other sessions).
  - Implement `GetUserProfileUseCase`, `UpdateProfileUseCase`, `ChangePasswordUseCase`, and `DeleteAccountUseCase` (with shared demo-account guard blocking password changes and account deletion for `demo@finance.app`).
  - Register the new use cases in `src/infrastructure/container.ts`.
- Extend the `identity` infrastructure layer (`src/features/identity/infrastructure/`):
  - Implement `DrizzleUserRepository.updateProfile(...)` and update `UserMapper` to round-trip `image`.
  - Implement `BetterAuthAdapter.changePassword(...)` wrapping `auth.api.changePassword` with clean error mapping for wrong current password.
- Implement `/profile` UI, Server Actions, and navigation links (`src/features/identity/presentation/`, `src/app/(dashboard)/profile/page.tsx`, `src/shared/presentation/components/layout/`):
  - `profile.schema.ts` and `profile.actions.ts` (`updateProfileAction`, `updateCurrencyAction`, `changePasswordAction`, `deleteAccountAction`) with `requireSession()`, inline Zod/domain error mapping, `revalidatePath(...)` across dashboard routes, and `sonner` toast feedback.
  - Four settings cards on `/profile`: **Profile Details** (avatar picker + initials preview, editable display name, read-only email, member-since date), **Display Currency** (`ZAR`, `USD`, `EUR`, `GBP` with no-FX-conversion note), **Security** (Change Password form + Sign Out action + Demo Account notice), and **Danger Zone** (Delete Account confirmation dialog requiring matching email + Demo Account guard).
  - Add **Profile** (`/profile`) navigation link to `Sidebar` footer (above Logout) and `BottomNav` (replacing the standalone Logout slot on tablet/mobile so the bottom bar stays at 6 items).
- Add colocated unit & integration tests under `src/features/identity/tests/` covering `User` profile invariants, `UpdateProfileUseCase`, `ChangePasswordUseCase`, `DeleteAccountUseCase` (including demo-account guard), and `DrizzleUserRepository.updateProfile` / `deleteById` cascading.

### Out of Scope

- Changing account email address or email verification flows.
- Uploading custom binary avatar files to object storage (v1 uses curated avatar presets + initials fallback).
- Resetting starter dataset from `/profile`.

## Capabilities

### New Capabilities
- `user-profile-settings`: Authenticated `/profile` workspace for managing display name and avatar, switching display currency (`ZAR`/`USD`/`EUR`/`GBP`), changing passwords and signing out, and permanently deleting non-demo accounts, integrated into desktop and mobile navigation.

### Modified Capabilities
<!-- None -->

## Impact

- **New code**: `src/features/identity/application/use-cases/{get-user-profile,update-profile,change-password,delete-account}.use-case.ts`, `src/features/identity/presentation/{schemas/profile.schema.ts,actions/profile.actions.ts,components/profile-*.tsx,components/delete-account-dialog.tsx}`, `src/app/(dashboard)/profile/page.tsx`, and tests under `src/features/identity/tests/`.
- **Modified code**: `src/features/identity/{domain,application,infrastructure,tests}/**`, `src/infrastructure/container.ts`, `src/shared/presentation/components/layout/{sidebar.tsx,bottom-nav.tsx}`, `src/app/(dashboard)/layout.tsx`, `SPEC.md`, `ARCHITECTURE.md`.
- **Database**: No schema migration required — `users.name`, `users.image`, `users.currency`, and `ON DELETE CASCADE` foreign keys already exist in PostgreSQL.
