import { describe, expect, it, vi } from "vitest";
import {
  FakeUserSeeder,
  FixedClock,
  InMemoryUnitOfWork,
} from "@/shared/tests/fakes";

describe("InMemoryUnitOfWork", () => {
  it("executes work with a transaction context and increments commit counts", async () => {
    const onCommit = vi.fn();
    const uow = new InMemoryUnitOfWork({ onCommit });

    const result = await uow.execute(async (tx) => {
      expect(tx).toBeDefined();
      return "ok";
    });

    expect(result).toBe("ok");
    expect(uow.executedCount).toBe(1);
    expect(uow.committedCount).toBe(1);
    expect(uow.rolledBackCount).toBe(0);
    expect(onCommit).toHaveBeenCalledTimes(1);
  });

  it("increments rollback count, runs rollback hook, and rethrows on failure", async () => {
    const onRollback = vi.fn();
    const uow = new InMemoryUnitOfWork({ onRollback });
    const failure = new Error("boom");

    await expect(
      uow.execute(async () => {
        throw failure;
      }),
    ).rejects.toThrow("boom");

    expect(uow.executedCount).toBe(1);
    expect(uow.committedCount).toBe(0);
    expect(uow.rolledBackCount).toBe(1);
    expect(onRollback).toHaveBeenCalledWith(failure);
  });
});

describe("FixedClock", () => {
  it("returns defensive copies and supports advancing/setting timestamps", () => {
    const initial = new Date("2024-08-19T14:23:11.000Z");
    const clock = new FixedClock(initial);

    const first = clock.now();
    first.setUTCFullYear(2030);

    expect(clock.now().toISOString()).toBe("2024-08-19T14:23:11.000Z");

    clock.advanceByMs(60_000);
    expect(clock.now().toISOString()).toBe("2024-08-19T14:24:11.000Z");

    clock.set(new Date("2026-01-01T00:00:00.000Z"));
    expect(clock.now().toISOString()).toBe("2026-01-01T00:00:00.000Z");
  });

  it("rejects invalid dates", () => {
    expect(() => new FixedClock(new Date("invalid"))).toThrow();
    const clock = new FixedClock();
    expect(() => clock.set(new Date("invalid"))).toThrow();
  });
});

describe("FakeUserSeeder", () => {
  it("tracks calls idempotently and supports failure injection", async () => {
    const seeder = new FakeUserSeeder();
    const tx = {};

    await seeder.seedStarterData("user-1", tx);
    await seeder.seedStarterData("user-1", tx);

    expect(seeder.hasSeeded("user-1")).toBe(true);
    expect(seeder.seededUserIds).toEqual(["user-1"]);
    expect(seeder.calls).toHaveLength(2);
    expect(seeder.calls[0]?.tx).toBe(tx);

    seeder.failNextWith(new Error("seed failure"));
    await expect(seeder.seedStarterData("user-2")).rejects.toThrow(
      "seed failure",
    );
    expect(seeder.hasSeeded("user-2")).toBe(false);

    await seeder.seedStarterData("user-2");
    expect(seeder.hasSeeded("user-2")).toBe(true);
  });
});
