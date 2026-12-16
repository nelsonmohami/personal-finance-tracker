import { describe, expect, it } from "vitest";
import {
  FakeUserSeeder,
  FixedClock,
  InMemoryUnitOfWork,
} from "@/shared/tests/fakes";
import { LoginDemoUseCase } from "@/features/identity/application";
import {
  FakeAuthService,
  InMemoryUserRepository,
} from "@/features/identity/tests/fakes";

describe("LoginDemoUseCase", () => {
  it("provisions and seeds the demo account on first use and signs in idempotently on subsequent uses", async () => {
    const clock = new FixedClock();
    const userRepo = new InMemoryUserRepository();
    const authService = new FakeAuthService(userRepo, clock);
    const userSeeder = new FakeUserSeeder();
    const unitOfWork = new InMemoryUnitOfWork();

    const useCase = new LoginDemoUseCase(
      userRepo,
      authService,
      userSeeder,
      unitOfWork,
      {
        name: "Demo User",
        email: "demo@finance.app",
        password: "DemoPassword123!",
      },
    );

    const first = await useCase.execute();
    expect(first.email).toBe("demo@finance.app");
    expect(first.currency).toBe("ZAR");
    expect(userRepo.count()).toBe(1);
    expect(userSeeder.hasSeeded(first.id)).toBe(true);

    await authService.signOut();
    const second = await useCase.execute();
    expect(second.id).toBe(first.id);
    expect(userRepo.count()).toBe(1);
    expect(authService.currentUserId).toBe(first.id);
    expect(unitOfWork.committedCount).toBe(2);
  });
});
