import { describe, expect, it } from "vitest";
import { NotFoundError, ValidationError } from "@/shared/domain";
import { FixedClock } from "@/shared/tests/fakes";
import { Email, User } from "@/features/identity/domain";
import { UpdateFinancialMonthStartDayUseCase } from "@/features/identity/application";
import { InMemoryUserRepository } from "../fakes/in-memory-user.repository";

describe("UpdateFinancialMonthStartDayUseCase", () => {
  const fixedNow = new Date("2027-01-10T10:00:00.000Z");

  function setup() {
    const repo = new InMemoryUserRepository();
    const clock = new FixedClock(fixedNow);
    const useCase = new UpdateFinancialMonthStartDayUseCase(
      repo,
      clock,
      "demo@finance.app",
    );
    const user = User.create({
      id: "user-1",
      name: "Alice",
      email: Email.create("alice@example.com"),
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    });
    repo.seed(user);
    return { repo, useCase };
  }

  it("updates financialMonthStartDay and returns updated profile DTO", async () => {
    const { repo, useCase } = setup();

    const result = await useCase.execute({
      userId: "user-1",
      financialMonthStartDay: 25,
    });

    expect(result.financialMonthStartDay).toBe(25);
    const stored = await repo.findById("user-1");
    expect(stored?.financialMonthStartDay).toBe(25);
  });

  it("rejects out-of-range start days with ValidationError", async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({ userId: "user-1", financialMonthStartDay: 0 }),
    ).rejects.toThrow(ValidationError);

    await expect(
      useCase.execute({ userId: "user-1", financialMonthStartDay: 29 }),
    ).rejects.toThrow(ValidationError);
  });

  it("throws NotFoundError when user does not exist", async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({ userId: "missing", financialMonthStartDay: 15 }),
    ).rejects.toThrow(NotFoundError);
  });
});
