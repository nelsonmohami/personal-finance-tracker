import { describe, expect, it } from "vitest";
import { ConflictError, ValidationError } from "@/shared/domain";
import {
  FakeUserSeeder,
  FixedClock,
  InMemoryUnitOfWork,
} from "@/shared/tests/fakes";
import { RegisterUserUseCase } from "@/features/identity/application";
import {
  FakeAuthService,
  InMemoryUserRepository,
} from "@/features/identity/tests/fakes";

function createTestSetup() {
  const clock = new FixedClock(new Date("2024-08-19T14:23:11.000Z"));
  const userRepository = new InMemoryUserRepository();
  const authService = new FakeAuthService(userRepository, clock);
  const userSeeder = new FakeUserSeeder();
  const unitOfWork = new InMemoryUnitOfWork();
  const useCase = new RegisterUserUseCase(
    userRepository,
    authService,
    userSeeder,
    unitOfWork,
  );

  return { userRepository, authService, userSeeder, unitOfWork, useCase };
}

describe("RegisterUserUseCase", () => {
  it("registers a new user with default ZAR currency and a clean slate inside UnitOfWork", async () => {
    const { authService, userSeeder, unitOfWork, useCase } = createTestSetup();

    const result = await useCase.execute({
      name: "  Alex Mercer ",
      email: "Alex@Example.com",
      password: "password123",
    });

    expect(result).toEqual({
      id: "user-1",
      name: "Alex Mercer",
      email: "alex@example.com",
      currency: "ZAR",
    });
    expect(authService.currentUserId).toBe("user-1");
    expect(unitOfWork.committedCount).toBe(1);
    expect(userSeeder.hasInitializedEmpty("user-1")).toBe(true);
    expect(userSeeder.getInitialBalanceCents("user-1")).toBe(0);
    expect(userSeeder.hasSeeded("user-1")).toBe(false);
    expect(userSeeder.emptyInitCalls[0]?.tx).toBeDefined();
  });

  it("initializes an empty account with the user-provided starting balance", async () => {
    const { userSeeder, useCase } = createTestSetup();

    await useCase.execute({
      name: "Naledi",
      email: "naledi@example.com",
      password: "password123",
      startingBalanceDecimal: "2500.75",
    });

    expect(userSeeder.hasInitializedEmpty("user-1")).toBe(true);
    expect(userSeeder.getInitialBalanceCents("user-1")).toBe(250075);
    expect(userSeeder.hasSeeded("user-1")).toBe(false);
  });

  it("seeds starter sample data when includeSampleData is true", async () => {
    const { userSeeder, unitOfWork, useCase } = createTestSetup();

    await useCase.execute({
      name: "Sample Explorer",
      email: "sample@example.com",
      password: "password123",
      includeSampleData: true,
    });

    expect(unitOfWork.committedCount).toBe(1);
    expect(userSeeder.hasSeeded("user-1")).toBe(true);
    expect(userSeeder.hasInitializedEmpty("user-1")).toBe(false);
    expect(userSeeder.calls[0]?.tx).toBeDefined();
  });

  it("registers a new user with an explicit supported currency", async () => {
    const { useCase } = createTestSetup();

    const result = await useCase.execute({
      name: "Maya",
      email: "maya@example.com",
      password: "password123",
      currency: "usd",
    });

    expect(result.currency).toBe("USD");
  });

  it("rejects duplicate email registration with ConflictError", async () => {
    const { useCase, userSeeder } = createTestSetup();

    await useCase.execute({
      name: "First User",
      email: "dup@example.com",
      password: "password123",
    });

    await expect(
      useCase.execute({
        name: "Second User",
        email: "DUP@example.com",
        password: "password123",
      }),
    ).rejects.toThrow(ConflictError);

    expect(userSeeder.emptyInitCalls).toHaveLength(1);
  });

  it("rejects invalid fields including negative starting balance with ValidationError", async () => {
    const { useCase } = createTestSetup();

    let caught: unknown;
    try {
      await useCase.execute({
        name: "   ",
        email: "bad-email",
        password: "short",
        currency: "JPY",
        startingBalanceDecimal: "-100",
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ValidationError);
    const err = caught as ValidationError;
    expect(err.fieldErrors?.name).toBeDefined();
    expect(err.fieldErrors?.email).toBeDefined();
    expect(err.fieldErrors?.password).toBeDefined();
    expect(err.fieldErrors?.currency).toBeDefined();
    expect(err.fieldErrors?.startingBalance).toBeDefined();
  });

  it("performs compensating signOut and user deletion when provisioning fails", async () => {
    const { userRepository, authService, userSeeder, unitOfWork, useCase } =
      createTestSetup();

    userSeeder.failNextWith(new Error("DB seed failed"));

    await expect(
      useCase.execute({
        name: "Broken Seed",
        email: "broken@example.com",
        password: "password123",
      }),
    ).rejects.toThrow("DB seed failed");

    expect(unitOfWork.rolledBackCount).toBe(1);
    expect(authService.currentUserId).toBeNull();
    expect(authService.signOutCalls).toBe(1);
    expect(userRepository.count()).toBe(0);
  });
});
