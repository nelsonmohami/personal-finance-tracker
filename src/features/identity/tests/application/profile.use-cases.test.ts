import { describe, expect, it } from "vitest";
import { ValidationError } from "@/shared/domain";
import { FixedClock } from "@/shared/tests/fakes";
import {
  ChangePasswordUseCase,
  DeleteAccountUseCase,
  GetUserProfileUseCase,
  UpdateProfileUseCase,
} from "@/features/identity/application";
import { FakeAuthService, InMemoryUserRepository } from "../fakes";

const DEMO_EMAIL = "demo@finance.app";
const NOW = new Date("2024-08-19T14:23:11.000Z");

describe("Profile & settings use cases", () => {
  it("loads and updates user profile name and avatar preset", async () => {
    const clock = new FixedClock(NOW);
    const userRepo = new InMemoryUserRepository();
    const authService = new FakeAuthService(userRepo, clock);

    const { user } = await authService.registerWithEmailPassword({
      name: "Ada Lovelace",
      email: "ada@example.com",
      password: "Password123!",
      currency: "ZAR",
    });

    const getProfile = new GetUserProfileUseCase(userRepo, DEMO_EMAIL);
    const updateProfile = new UpdateProfileUseCase(userRepo, clock, DEMO_EMAIL);

    const initial = await getProfile.execute(user.id);
    expect(initial.name).toBe("Ada Lovelace");
    expect(initial.image).toBeNull();
    expect(initial.isDemoAccount).toBe(false);
    expect(initial.formattedMemberSince).toBe("19 Aug 2024");

    clock.advanceByMs(60_000);
    const updated = await updateProfile.execute({
      userId: user.id,
      name: "Augusta Ada",
      image: "preset:#277c78",
    });

    expect(updated.name).toBe("Augusta Ada");
    expect(updated.image).toBe("preset:#277c78");

    await expect(
      updateProfile.execute({
        userId: user.id,
        name: "   ",
        image: null,
      }),
    ).rejects.toThrowError(ValidationError);

    await expect(
      updateProfile.execute({
        userId: user.id,
        name: "Valid Name",
        image: "https://evil.example/avatar.png",
      }),
    ).rejects.toThrowError(ValidationError);
  });

  it("changes password for non-demo accounts and rejects wrong current password", async () => {
    const clock = new FixedClock(NOW);
    const userRepo = new InMemoryUserRepository();
    const authService = new FakeAuthService(userRepo, clock);

    const { user } = await authService.registerWithEmailPassword({
      name: "Grace Hopper",
      email: "grace@example.com",
      password: "OldPassword1!",
      currency: "ZAR",
    });

    const changePassword = new ChangePasswordUseCase(
      userRepo,
      authService,
      DEMO_EMAIL,
    );

    await expect(
      changePassword.execute({
        userId: user.id,
        currentPassword: "WrongPassword!",
        newPassword: "NewPassword2!",
        confirmPassword: "NewPassword2!",
      }),
    ).rejects.toThrowError(ValidationError);

    await changePassword.execute({
      userId: user.id,
      currentPassword: "OldPassword1!",
      newPassword: "NewPassword2!",
      confirmPassword: "NewPassword2!",
    });

    const signedIn = await authService.signInWithEmailPassword({
      email: "grace@example.com",
      password: "NewPassword2!",
    });
    expect(signedIn.user.id).toBe(user.id);
  });

  it("deletes non-demo account after email confirmation and signs out", async () => {
    const clock = new FixedClock(NOW);
    const userRepo = new InMemoryUserRepository();
    const authService = new FakeAuthService(userRepo, clock);

    const { user } = await authService.registerWithEmailPassword({
      name: "Alan Turing",
      email: "alan@example.com",
      password: "Password123!",
      currency: "ZAR",
    });

    const deleteAccount = new DeleteAccountUseCase(
      userRepo,
      authService,
      DEMO_EMAIL,
    );

    await expect(
      deleteAccount.execute({
        userId: user.id,
        confirmationEmail: "wrong@example.com",
      }),
    ).rejects.toThrowError(ValidationError);

    await deleteAccount.execute({
      userId: user.id,
      confirmationEmail: "ALAN@EXAMPLE.COM",
    });

    expect(await userRepo.findById(user.id)).toBeNull();
    expect(authService.signOutCalls).toBe(1);
  });

  it("blocks password change and account deletion for the shared demo account", async () => {
    const clock = new FixedClock(NOW);
    const userRepo = new InMemoryUserRepository();
    const authService = new FakeAuthService(userRepo, clock);

    const { user } = await authService.registerWithEmailPassword({
      name: "Demo User",
      email: DEMO_EMAIL,
      password: "DemoFinance2024!",
      currency: "ZAR",
    });

    const getProfile = new GetUserProfileUseCase(userRepo, DEMO_EMAIL);
    const changePassword = new ChangePasswordUseCase(
      userRepo,
      authService,
      DEMO_EMAIL,
    );
    const deleteAccount = new DeleteAccountUseCase(
      userRepo,
      authService,
      DEMO_EMAIL,
    );

    expect((await getProfile.execute(user.id)).isDemoAccount).toBe(true);

    await expect(
      changePassword.execute({
        userId: user.id,
        currentPassword: "DemoFinance2024!",
        newPassword: "NewPassword2!",
        confirmPassword: "NewPassword2!",
      }),
    ).rejects.toThrowError(ValidationError);

    await expect(
      deleteAccount.execute({
        userId: user.id,
        confirmationEmail: DEMO_EMAIL,
      }),
    ).rejects.toThrowError(ValidationError);

    expect(await userRepo.findById(user.id)).not.toBeNull();
  });

  it("reports hasPassword accurately for credential and OAuth-only accounts", async () => {
    const clock = new FixedClock(NOW);
    const userRepo = new InMemoryUserRepository();
    const authService = new FakeAuthService(userRepo, clock);

    const { user: credentialUser } = await authService.registerWithEmailPassword(
      {
        name: "Password User",
        email: "pw@example.com",
        password: "Password123!",
        currency: "ZAR",
      },
    );

    const { user: oauthUser } = await authService.registerWithEmailPassword({
      name: "Google User",
      email: "google@example.com",
      password: "Password123!",
      currency: "ZAR",
    });
    userRepo.setHasCredentialPassword(oauthUser.id, false);

    const getProfile = new GetUserProfileUseCase(userRepo, DEMO_EMAIL);

    expect((await getProfile.execute(credentialUser.id)).hasPassword).toBe(
      true,
    );
    expect((await getProfile.execute(oauthUser.id)).hasPassword).toBe(false);
  });
});
