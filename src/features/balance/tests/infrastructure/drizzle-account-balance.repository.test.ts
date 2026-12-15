import { randomUUID } from "node:crypto";
import path from "node:path";
import { inArray } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Money } from "@/shared/domain";
import {
  createDatabase,
  createPool,
  type Database,
} from "@/infrastructure/db/client";
import { accountBalances, users } from "@/infrastructure/db/schema";
import { DrizzleUnitOfWork } from "@/infrastructure/db/unit-of-work";
import { AccountBalance } from "@/features/balance/domain";
import {
  AccountBalanceMapper,
  DrizzleAccountBalanceRepository,
} from "@/features/balance/infrastructure";

describe("AccountBalanceMapper", () => {
  it("round-trips between persistence row and AccountBalance domain entity", () => {
    const updatedAt = new Date("2024-08-19T14:23:11.000Z");
    const entity = AccountBalance.create({
      id: "bal-1",
      userId: "user-1",
      current: Money.fromCents(483600),
      income: Money.fromCents(381425),
      expenses: Money.fromCents(170050),
      updatedAt,
    });

    const persistence = AccountBalanceMapper.toPersistence(entity);
    expect(persistence).toEqual({
      id: "bal-1",
      userId: "user-1",
      currentCents: 483600,
      incomeCents: 381425,
      expensesCents: 170050,
      updatedAt,
    });

    const reconstituted = AccountBalanceMapper.toDomain({
      id: persistence.id,
      userId: persistence.userId,
      currentCents: persistence.currentCents,
      incomeCents: persistence.incomeCents,
      expensesCents: persistence.expensesCents,
      updatedAt: persistence.updatedAt ?? updatedAt,
    });

    expect(reconstituted.id).toBe("bal-1");
    expect(reconstituted.userId).toBe("user-1");
    expect(reconstituted.current.cents).toBe(483600);
    expect(reconstituted.income.cents).toBe(381425);
    expect(reconstituted.expenses.cents).toBe(170050);
    expect(reconstituted.updatedAt.toISOString()).toBe(updatedAt.toISOString());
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
  "DrizzleAccountBalanceRepository PostgreSQL integration",
  () => {
    let pool: Pool;
    let db: Database;
    let unitOfWork: DrizzleUnitOfWork;
    let repository: DrizzleAccountBalanceRepository;
    const createdUserIds: string[] = [];

    async function createTestUser() {
      const id = `bal-test-user-${randomUUID()}`;
      createdUserIds.push(id);
      await db.insert(users).values({
        id,
        name: "Balance Test User",
        email: `${id}@example.test`,
      });
      return id;
    }

    beforeAll(async () => {
      assertLocalTestDatabase(LOCAL_TEST_DB_URL);
      pool = createPool(LOCAL_TEST_DB_URL);
      db = createDatabase(pool);
      unitOfWork = new DrizzleUnitOfWork(db);
      repository = new DrizzleAccountBalanceRepository(db);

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

    it("saves, finds by userId, and updates via onConflictDoUpdate", async () => {
      const userId = await createTestUser();
      expect(await repository.findByUserId(userId)).toBeNull();

      const balance = AccountBalance.create({
        id: randomUUID(),
        userId,
        current: Money.fromCents(250000),
        income: Money.fromCents(400000),
        expenses: Money.fromCents(150000),
        updatedAt: new Date("2024-08-19T14:23:11.000Z"),
      });

      await repository.save(balance);

      const loaded = await repository.findByUserId(userId);
      expect(loaded).not.toBeNull();
      expect(loaded?.current.cents).toBe(250000);

      loaded!.debit(Money.fromCents(50000), new Date("2024-08-20T08:00:00.000Z"));
      await repository.save(loaded!);

      const updated = await repository.findByUserId(userId);
      expect(updated?.current.cents).toBe(200000);
      expect(updated?.updatedAt.toISOString()).toBe("2024-08-20T08:00:00.000Z");
    });

    it("rolls back balance updates when DrizzleUnitOfWork throws mid-transaction", async () => {
      const userId = await createTestUser();
      const initial = AccountBalance.create({
        id: randomUUID(),
        userId,
        current: Money.fromCents(100000),
        income: Money.fromCents(100000),
        expenses: Money.zero(),
        updatedAt: new Date("2024-08-19T14:23:11.000Z"),
      });
      await repository.save(initial);

      await expect(
        unitOfWork.execute(async (tx) => {
          const found = await repository.findByUserId(userId, tx);
          found!.debit(Money.fromCents(25000), new Date("2024-08-20T10:00:00.000Z"));
          await repository.save(found!, tx);
          throw new Error("Simulated pot deposit failure");
        }),
      ).rejects.toThrow("Simulated pot deposit failure");

      const reloaded = await repository.findByUserId(userId);
      expect(reloaded?.current.cents).toBe(100000);
    });

    it("enforces PostgreSQL CHECK(current_cents >= 0) constraint", async () => {
      const userId = await createTestUser();

      await expect(
        db.insert(accountBalances).values({
          id: randomUUID(),
          userId,
          currentCents: -100,
          incomeCents: 0,
          expensesCents: 0,
        }),
      ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23514");
    });
  },
);
