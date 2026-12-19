import { describe, expect, it } from "vitest";
import { NotFoundError, ValidationError } from "@/shared/domain";
import { FixedClock } from "@/shared/tests/fakes";
import { DuplicateBudgetCategoryError } from "@/features/budgets/domain";
import {
  CreateBudgetUseCase,
  DeleteBudgetUseCase,
  UpdateBudgetUseCase,
} from "@/features/budgets/application";
import { InMemoryBudgetRepository } from "../fakes";

const NOW = new Date("2024-08-19T14:23:11.000Z");

describe("Budget CRUD use cases", () => {
  it("creates, updates, and deletes a budget for the authenticated user", async () => {
    const repo = new InMemoryBudgetRepository();
    const clock = new FixedClock(NOW);
    const createUseCase = new CreateBudgetUseCase(repo, clock);
    const updateUseCase = new UpdateBudgetUseCase(repo, clock);
    const deleteUseCase = new DeleteBudgetUseCase(repo);

    const created = await createUseCase.execute({
      userId: "user-1",
      category: "Entertainment",
      maximumDecimal: 50,
      themeHex: "#277C78",
      currencyCode: "ZAR",
    });

    expect(created.category).toBe("Entertainment");
    expect(created.maximumCents).toBe(5000);
    expect(created.formattedMaximum).toBe("R50.00");
    expect(created.themeHex).toBe("#277c78");

    clock.advanceByMs(60_000);
    const updated = await updateUseCase.execute({
      id: created.id,
      userId: "user-1",
      category: "Dining Out",
      maximumDecimal: "75.50",
      themeHex: "#F2CDAC",
      currencyCode: "USD",
    });

    expect(updated.category).toBe("Dining Out");
    expect(updated.maximumCents).toBe(7550);
    expect(updated.formattedMaximum).toBe("$75.50");
    expect(updated.themeHex).toBe("#f2cdac");

    await deleteUseCase.execute({ id: created.id, userId: "user-1" });
    expect(await repo.findAllByUserId("user-1")).toHaveLength(0);
  });

  it("prevents duplicate categories on create and update, while allowing same-budget category keep", async () => {
    const repo = new InMemoryBudgetRepository();
    const clock = new FixedClock(NOW);
    const createUseCase = new CreateBudgetUseCase(repo, clock);
    const updateUseCase = new UpdateBudgetUseCase(repo, clock);

    const first = await createUseCase.execute({
      userId: "user-1",
      category: "Bills",
      maximumDecimal: 750,
      themeHex: "#82C9D7",
    });

    await expect(
      createUseCase.execute({
        userId: "user-1",
        category: "Bills",
        maximumDecimal: 500,
        themeHex: "#626070",
      }),
    ).rejects.toThrowError(DuplicateBudgetCategoryError);

    // Updating the same budget while keeping its own category succeeds
    const kept = await updateUseCase.execute({
      id: first.id,
      userId: "user-1",
      category: "Bills",
      maximumDecimal: 800,
      themeHex: "#82C9D7",
    });
    expect(kept.maximumCents).toBe(80000);

    // Another budget cannot switch to Bills
    const second = await createUseCase.execute({
      userId: "user-1",
      category: "Groceries",
      maximumDecimal: 300,
      themeHex: "#626070",
    });

    await expect(
      updateUseCase.execute({
        id: second.id,
        userId: "user-1",
        category: "Bills",
        maximumDecimal: 300,
        themeHex: "#626070",
      }),
    ).rejects.toThrowError(DuplicateBudgetCategoryError);

    // Another user CAN create a Bills budget
    const otherUserBudget = await createUseCase.execute({
      userId: "user-2",
      category: "Bills",
      maximumDecimal: 400,
      themeHex: "#82C9D7",
    });
    expect(otherUserBudget.category).toBe("Bills");
  });

  it("rejects cross-user update and delete with NotFoundError", async () => {
    const repo = new InMemoryBudgetRepository();
    const clock = new FixedClock(NOW);
    const createUseCase = new CreateBudgetUseCase(repo, clock);
    const updateUseCase = new UpdateBudgetUseCase(repo, clock);
    const deleteUseCase = new DeleteBudgetUseCase(repo);

    const created = await createUseCase.execute({
      userId: "user-1",
      category: "Education",
      maximumDecimal: 200,
      themeHex: "#AF81BA",
    });

    await expect(
      updateUseCase.execute({
        id: created.id,
        userId: "user-2",
        category: "Education",
        maximumDecimal: 250,
        themeHex: "#AF81BA",
      }),
    ).rejects.toThrowError(NotFoundError);

    await expect(
      deleteUseCase.execute({ id: created.id, userId: "user-2" }),
    ).rejects.toThrowError(NotFoundError);

    expect(await repo.findById("user-1", created.id)).not.toBeNull();
  });

  it("rejects non-positive maximums with ValidationError", async () => {
    const repo = new InMemoryBudgetRepository();
    const clock = new FixedClock(NOW);
    const createUseCase = new CreateBudgetUseCase(repo, clock);

    await expect(
      createUseCase.execute({
        userId: "user-1",
        category: "Shopping",
        maximumDecimal: 0,
        themeHex: "#277C78",
      }),
    ).rejects.toThrowError(ValidationError);
  });
});
