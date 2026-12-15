import { describe, expect, it } from "vitest";
import { Currency, NotFoundError, ValidationError } from "@/shared/domain";
import { FixedClock } from "@/shared/tests/fakes";
import { Email, User } from "@/features/identity/domain";
import { UpdateCurrencyPreferenceUseCase } from "@/features/identity/application";
import { InMemoryUserRepository } from "@/features/identity/tests/fakes";

describe("UpdateCurrencyPreferenceUseCase", () => {
  it("updates the user's currency preference without converting monetary amounts", async () => {
    const clock = new FixedClock(new Date("2024-08-25T10:00:00.000Z"));
    const userRepo = new InMemoryUserRepository();
    userRepo.seed(
      User.create({
        id: "user-1",
        name: "Alex",
        email: Email.create("alex@example.com"),
        currency: Currency.fromCode("ZAR"),
        createdAt: new Date("2024-08-19T14:23:11.000Z"),
        updatedAt: new Date("2024-08-19T14:23:11.000Z"),
      }),
    );

    const useCase = new UpdateCurrencyPreferenceUseCase(userRepo, clock);
    const updated = await useCase.execute({
      userId: "user-1",
      currency: "eur",
    });

    expect(updated.currency).toBe("EUR");
    const persisted = await userRepo.findById("user-1");
    expect(persisted?.currency.code).toBe("EUR");
    expect(persisted?.updatedAt.toISOString()).toBe("2024-08-25T10:00:00.000Z");
  });

  it("rejects unsupported currency codes and preserves the existing currency", async () => {
    const clock = new FixedClock();
    const userRepo = new InMemoryUserRepository();
    userRepo.seed(
      User.create({
        id: "user-1",
        name: "Alex",
        email: Email.create("alex@example.com"),
        currency: Currency.fromCode("ZAR"),
        createdAt: new Date("2024-08-19T14:23:11.000Z"),
        updatedAt: new Date("2024-08-19T14:23:11.000Z"),
      }),
    );

    const useCase = new UpdateCurrencyPreferenceUseCase(userRepo, clock);

    await expect(
      useCase.execute({ userId: "user-1", currency: "JPY" }),
    ).rejects.toThrow(ValidationError);

    const persisted = await userRepo.findById("user-1");
    expect(persisted?.currency.code).toBe("ZAR");
  });

  it("throws NotFoundError when the user does not exist", async () => {
    const clock = new FixedClock();
    const userRepo = new InMemoryUserRepository();
    const useCase = new UpdateCurrencyPreferenceUseCase(userRepo, clock);

    await expect(
      useCase.execute({ userId: "missing", currency: "USD" }),
    ).rejects.toThrow(NotFoundError);
  });
});
