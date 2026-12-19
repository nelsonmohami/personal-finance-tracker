import { beforeEach, describe, expect, it } from "vitest";
import { NotFoundError, ValidationError } from "@/shared/domain";
import { FixedClock } from "@/shared/tests/fakes";
import {
  CreatePotUseCase,
  ListPotsUseCase,
  UpdatePotUseCase,
} from "@/features/pots/application";
import { InMemoryPotRepository } from "@/features/pots/tests/fakes";

describe("Pot CRUD Use Cases", () => {
  let potRepo: InMemoryPotRepository;
  let clock: FixedClock;
  let listPots: ListPotsUseCase;
  let createPot: CreatePotUseCase;
  let updatePot: UpdatePotUseCase;

  beforeEach(() => {
    potRepo = new InMemoryPotRepository();
    clock = new FixedClock(new Date("2024-08-19T14:23:11.000Z"));
    listPots = new ListPotsUseCase(potRepo);
    createPot = new CreatePotUseCase(potRepo, clock);
    updatePot = new UpdatePotUseCase(potRepo, clock);
  });

  it("creates, lists, and updates pots scoped by userId with currency formatting", async () => {
    const created = await createPot.execute({
      userId: "user-1",
      name: "Rainy Day",
      targetDecimal: "2000.00",
      themeHex: "#277c78",
    });

    expect(created.name).toBe("Rainy Day");
    expect(created.targetCents).toBe(200000);
    expect(created.formattedTarget).toBe("R2,000.00");
    expect(created.totalCents).toBe(0);
    expect(created.formattedTotal).toBe("R0.00");

    const listed = await listPots.execute({
      userId: "user-1",
      currencyCode: "USD",
    });
    expect(listed.pots).toHaveLength(1);
    expect(listed.formattedTotalSaved).toBe("$0.00");
    expect(listed.pots[0]?.formattedTarget).toBe("$2,000.00");

    const updated = await updatePot.execute({
      id: created.id,
      userId: "user-1",
      name: "Emergency Fund",
      targetDecimal: "2500.50",
      themeHex: "#82c9d7",
    });
    expect(updated.name).toBe("Emergency Fund");
    expect(updated.targetCents).toBe(250050);
    expect(updated.themeHex).toBe("#82c9d7");

    await expect(
      updatePot.execute({
        id: created.id,
        userId: "user-2",
        name: "Hijack",
        targetDecimal: "100",
        themeHex: "#277c78",
      }),
    ).rejects.toThrow(NotFoundError);
  });

  it("rejects invalid pot target or name with ValidationError", async () => {
    await expect(
      createPot.execute({
        userId: "user-1",
        name: "",
        targetDecimal: "500",
        themeHex: "#277c78",
      }),
    ).rejects.toThrow(ValidationError);

    await expect(
      createPot.execute({
        userId: "user-1",
        name: "Zero",
        targetDecimal: "0",
        themeHex: "#277c78",
      }),
    ).rejects.toThrow(ValidationError);
  });
});
