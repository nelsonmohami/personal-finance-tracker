import { describe, expect, it } from "vitest";
import { Currency, NotFoundError, ValidationError } from "@/shared/domain";
import { FakeUserSeeder, InMemoryUnitOfWork } from "@/shared/tests/fakes";
import { Email, User } from "@/features/identity/domain";
import { ResetAccountDataUseCase } from "@/features/identity/application";
import { InMemoryUserRepository } from "@/features/identity/tests/fakes";

const DEMO_EMAIL = "demo@finance.app";

function createSetup() {
  const userRepository = new InMemoryUserRepository();
  const userSeeder = new FakeUserSeeder();
  const unitOfWork = new InMemoryUnitOfWork();
  const useCase = new ResetAccountDataUseCase(
    userRepository,
    userSeeder,
    unitOfWork,
    DEMO_EMAIL,
  );

  return { userRepository, userSeeder, unitOfWork, useCase };
}

describe("ResetAccountDataUseCase", () => {
  it("resets financial data atomically inside UnitOfWork for a regular user", async () => {
    const { userRepository, userSeeder, unitOfWork, useCase } = createSetup();
    const now = new Date("2026-03-01T00:00:00.000Z");

    userRepository.seed(
      User.reconstitute({
        id: "user-1",
        name: "Regular User",
        email: Email.create("user@example.com"),
        currency: Currency.default(),
        image: null,
        createdAt: now,
        updatedAt: now,
      }),
    );

    await useCase.execute({ userId: "user-1" });

    expect(unitOfWork.committedCount).toBe(1);
    expect(userSeeder.resetCalls).toHaveLength(1);
    expect(userSeeder.resetCalls[0]?.userId).toBe("user-1");
    expect(userSeeder.resetCalls[0]?.tx).toBeDefined();
  });

  it("rejects resetting financial data for the shared demo account", async () => {
    const { userRepository, userSeeder, useCase } = createSetup();
    const now = new Date("2026-03-01T00:00:00.000Z");

    userRepository.seed(
      User.reconstitute({
        id: "demo-1",
        name: "Demo User",
        email: Email.create(DEMO_EMAIL),
        currency: Currency.default(),
        image: null,
        createdAt: now,
        updatedAt: now,
      }),
    );

    await expect(useCase.execute({ userId: "demo-1" })).rejects.toThrow(
      ValidationError,
    );
    expect(userSeeder.resetCalls).toHaveLength(0);
  });

  it("throws NotFoundError when user does not exist", async () => {
    const { useCase } = createSetup();

    await expect(useCase.execute({ userId: "missing-user" })).rejects.toThrow(
      NotFoundError,
    );
  });
});
