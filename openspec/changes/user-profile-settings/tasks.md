# Tasks

## 1. Identity Domain & Infrastructure Extensions

- [x] 1.1 Extend `User` (`src/features/identity/domain/entities/user.ts`) with optional `image`, `USER_MAX_NAME_LENGTH = 60`, `rename(name, now)`, and `changeImage(image, now)`, extend `UserRepository` (`updateProfile`), update `UserMapper`, `DrizzleUserRepository`, `InMemoryUserRepository`, and `BetterAuthAdapter` (`changePassword` via `auth.api.changePassword`), and add domain/repository unit & integration tests; verify `npx vitest run src/features/identity/tests/domain src/features/identity/tests/infrastructure`, `npx tsc --noEmit`, and `npm run lint` pass.

## 2. Profile Application Use Cases & DI Wiring

- [x] 2.1 Implement `profile.dto.ts`, `GetUserProfileUseCase`, `UpdateProfileUseCase`, `ChangePasswordUseCase`, and `DeleteAccountUseCase` (with shared demo-account guard on password change and deletion), register them in `src/infrastructure/container.ts`, and add unit tests in `src/features/identity/tests/application/profile.use-cases.test.ts` covering profile update, password change, account deletion, and demo-account protection; verify `npx vitest run src/features/identity/tests/application`, `npx tsc --noEmit`, and `npm run lint` pass.

## 3. `/profile` UI, Server Actions & Navigation Integration

- [x] 3.1 Implement `profile.schema.ts` and `profile.actions.ts` (`updateProfileAction`, `updateCurrencyAction`, `changePasswordAction`, `deleteAccountAction`) with `requireSession()`, inline error mapping, and `revalidatePath("/", "layout")` / redirect on deletion; verify `npx tsc --noEmit` and `npm run lint` pass.
- [x] 3.2 Implement `ProfileDetailsCard`, `CurrencyPreferenceCard`, `SecurityCard`, `DeleteAccountDialog`, `ProfileView`, and `src/app/(dashboard)/profile/page.tsx` (`<Suspense>` + `ProfileSkeleton`) with `sonner` toasts, `useNavigationProgress()`, inline validation, and demo-account notices; integrate the **Profile** (`/profile`) link into `Sidebar`, `BottomNav`, and `src/app/(dashboard)/layout.tsx`; verify `npm test`, `npx tsc --noEmit`, `npm run lint`, and `npm run build` all pass.
