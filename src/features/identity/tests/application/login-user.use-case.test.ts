import { describe, expect, it } from "vitest";
import { UnauthorizedError, ValidationError } from "@/shared/domain";
import { FixedClock } from "@/shared/tests/fakes";
import { LoginUserUseCase } from "@/features/identity/application";
import {
  FakeAuthService,
  InMemoryUserRepository,
} from "@/features/identity/tests/fakes";

describe("LoginUserUseCase", () => {
  async function setupRegisteredUser() {
    const clock = new FixedClock();
    const userRepo = new InMemoryUserRepository();
    const authService = new FakeAuthService(userRepo, clock);
    await authService.registerWithEmailPassword({
      name: "Alex",
      email: "alex@example.com",
      password: "password123",
      currency: "ZAR",
    });
    await authService.signOut();

    return {
      authService,
      useCase: new LoginUserUseCase(authService),
    };
  }

  it("authenticates an existing user with normalized email", async () => {
    const { authService, useCase } = await setupRegisteredUser();

    const user = await useCase.execute({
      email: "  ALEX@Example.com ",
      password: "password123",
    });

    expect(user.email).toBe("alex@example.com");
    expect(authService.currentUserId).toBe(user.id);
  });

  it("throws generic UnauthorizedError for unknown email or wrong password", async () => {
    const { useCase } = await setupRegisteredUser();

    await expect(
      useCase.execute({
        email: "unknown@example.com",
        password: "password123",
      }),
    ).rejects.toThrow(UnauthorizedError);

    await expect(
      useCase.execute({
        email: "alex@example.com",
        password: "wrong-password",
      }),
    ).rejects.toThrow(UnauthorizedError);
  });

  it("rejects malformed email or empty password with ValidationError", async () => {
    const { useCase } = await setupRegisteredUser();

    await expect(
      useCase.execute({
        email: "invalid",
        password: "",
      }),
    ).rejects.toThrow(ValidationError);
  });
});
