import { randomUUID } from "node:crypto";
import path from "node:path";
import { inArray } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Money, ThemeColor } from "@/shared/domain";
import { FixedClock } from "@/shared/tests/fakes";
import { createContainer } from "@/infrastructure/container";
import {
  createDatabase,
  createPool,
  type Database,
} from "@/infrastructure/db/client";
import { accountBalances, pots, users } from "@/infrastructure/db/schema";
import { DrizzleUnitOfWork } from "@/infrastructure/db/unit-of-work";
import { Pot } from "@/features/pots/domain";
import {
  DrizzlePotRepository,
  PotMapper,
} from "@/features/pots/infrastructure";

describe("PotMapper", () => {
  it("round-trips between persistence row and Pot domain entity", () => {
    const now = new Date("2024-08-19T14:23:11.000Z");
    const entity = Pot.reconstitute({
      id: "pot-map-1",
      userId: "user-1",
      name: "Holiday",
      target: Money.fromCents(144000),
      total: Money.fromCents(53100),
      theme: ThemeColor.fromHex("#826cb0"),
      createdAt: now,
      updatedAt: now,
    });

    const persistence = PotMapper.toPersistence(entity);
    const reconstituted = PotMapper.toDomain({
      id: persistence.id,
      userId: persistence.userId,
      name: persistence.name,
      targetCents: persistence.targetCents,
      totalCents: persistence.totalCents ?? 0,
      theme: persistence.theme,
      createdAt: persistence.createdAt ?? now,
      updatedAt: persistence.updatedAt ?? now,
    });

    expect(reconstituted.id).toBe("pot-map-1");
    expect(reconstituted.name).toBe("Holiday");
    expect(reconstituted.target.cents).toBe(144000);
    expect(reconstituted.total.cents).toBe(53100);
    expect(reconstituted.theme.hex).toBe("#826cb0");
  });
});

const LOCAL_TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5432/personal_finance_tracker";

function assertLocalTestDatabase(connectionString: string): void {
  const parsed = new URL(connectionString);
  const isLocalHost =
    parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";

  if (!isLocalHost && process.env.ALLOW_REMOTE_TEST_DB !== "true") {
    throw new Error(
      `Refusing to run integration tests against non-local host "${parsed.hostname}".`,
    );
  }
}

function getPgErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object") {
    return undefined;
  }
  const err = error as { code?: unknown; cause?: unknown };
  if (typeof err.code === "string") {
    return err.code;
  }
  return getPgErrorCode(err.cause);
}

const shouldSkip = process.env.SKIP_DB_INTEGRATION === "true";

describe.skipIf(shouldSkip)(
  "DrizzlePotRepository PostgreSQL integration",
  () => {
    let pool: Pool;
    let db: Database;
    let unitOfWork: DrizzleUnitOfWork;
    let potRepo: DrizzlePotRepository;
    const createdUserIds: string[] = [];

    async function createTestUserWithBalance(currentCents = 100000) {
      const id = `pot-test-user-${randomUUID()}`;
      createdUserIds.push(id);
      await db.insert(users).values({
        id,
        name: "Pot Test User",
        email: `${id}@example.test`,
      });
      await db.insert(accountBalances).values({
        id: randomUUID(),
        userId: id,
        currentCents,
        incomeCents: currentCents,
        expensesCents: 0,
      });
      return id;
    }

    beforeAll(async () => {
      assertLocalTestDatabase(LOCAL_TEST_DB_URL);
      pool = createPool(LOCAL_TEST_DB_URL);
      db = createDatabase(pool);
      unitOfWork = new DrizzleUnitOfWork(db);
      potRepo = new DrizzlePotRepository(db);

      await migrate(db, {
        migrationsFolder: path.resolve(process.cwd(), "drizzle"),
      });
    });

    afterAll(async () => {
      if (createdUserIds.length > 0 && db) {
        await db.delete(users).where(inArray(users.id, createdUserIds));
      }
      if (pool) {
        await pool.end();
      }
    });

    it("supports CRUD, atomic deposit/withdraw/delete-refund, rollback on failure, and CHECK constraints", async () => {
      const userId = await createTestUserWithBalance(100000);
      const clock = new FixedClock(new Date("2024-08-19T14:23:11.000Z"));
      const container = createContainer({ db, unitOfWork, clock, potRepository: potRepo });
      const {
        accountBalanceRepository: balanceRepo,
        depositToPotUseCase: deposit,
        withdrawFromPotUseCase: withdraw,
        deletePotUseCase: remove,
      } = container;

      const pot = Pot.create({
        id: randomUUID(),
        userId,
        name: "New Laptop",
        target: Money.fromCents(200000),
        theme: ThemeColor.fromHex("#277c78"),
        now: clock.now(),
      });
      await potRepo.save(pot);

      await deposit.execute({
        id: pot.id,
        userId,
        amountDecimal: "300.00",
      });
      expect((await potRepo.findById(pot.id, userId))?.total.cents).toBe(30000);
      expect((await balanceRepo.findByUserId(userId))?.current.cents).toBe(
        70000,
      );

      await withdraw.execute({
        id: pot.id,
        userId,
        amountDecimal: "100.00",
      });
      expect((await potRepo.findById(pot.id, userId))?.total.cents).toBe(20000);
      expect((await balanceRepo.findByUserId(userId))?.current.cents).toBe(
        80000,
      );

      // Verify DrizzleUnitOfWork rollback leaves both pot and balance untouched
      await expect(
        unitOfWork.execute(async (tx) => {
          const loadedPot = (await potRepo.findById(pot.id, userId, tx))!;
          const loadedBalance = (await balanceRepo.findByUserId(userId, tx))!;
          loadedBalance.debit(Money.fromCents(5000), clock.now());
          loadedPot.deposit(Money.fromCents(5000), clock.now());
          await balanceRepo.save(loadedBalance, tx);
          await potRepo.save(loadedPot, tx);
          throw new Error("Simulated transfer crash");
        }),
      ).rejects.toThrow("Simulated transfer crash");

      expect((await potRepo.findById(pot.id, userId))?.total.cents).toBe(20000);
      expect((await balanceRepo.findByUserId(userId))?.current.cents).toBe(
        80000,
      );

      // Refund on delete
      await remove.execute({ id: pot.id, userId });
      expect(await potRepo.findById(pot.id, userId)).toBeNull();
      expect((await balanceRepo.findByUserId(userId))?.current.cents).toBe(
        100000,
      );

      // Verify CHECK constraints
      await expect(
        db.insert(pots).values({
          id: randomUUID(),
          userId,
          name: "Bad Target",
          targetCents: 0,
          totalCents: 0,
          theme: "#277c78",
        }),
      ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23514");
    });
  },
);
