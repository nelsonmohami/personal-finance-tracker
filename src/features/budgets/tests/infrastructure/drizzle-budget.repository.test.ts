import { randomUUID } from "node:crypto";
import path from "node:path";
import { inArray } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Money, ThemeColor, TransactionCategory } from "@/shared/domain";
import {
  createDatabase,
  createPool,
  type Database,
} from "@/infrastructure/db/client";
import { budgets, users } from "@/infrastructure/db/schema";
import {
  Budget,
  DuplicateBudgetCategoryError,
} from "@/features/budgets/domain";
import {
  BudgetMapper,
  DrizzleBudgetRepository,
} from "@/features/budgets/infrastructure";

describe("BudgetMapper", () => {
  it("round-trips between persistence row and Budget domain entity", () => {
    const now = new Date("2024-08-19T14:23:11.000Z");
    const entity = Budget.reconstitute({
      id: "budget-map-1",
      userId: "user-1",
      category: TransactionCategory.create("Entertainment"),
      maximum: Money.fromCents(5000),
      theme: ThemeColor.fromHex("#277c78"),
      createdAt: now,
      updatedAt: now,
    });

    const persistence = BudgetMapper.toPersistence(entity);
    const reconstituted = BudgetMapper.toDomain({
      id: persistence.id,
      userId: persistence.userId,
      category: persistence.category,
      maximumCents: persistence.maximumCents,
      theme: persistence.theme,
      createdAt: persistence.createdAt ?? now,
      updatedAt: persistence.updatedAt ?? now,
    });

    expect(reconstituted.id).toBe("budget-map-1");
    expect(reconstituted.userId).toBe("user-1");
    expect(reconstituted.category.value).toBe("Entertainment");
    expect(reconstituted.maximum.cents).toBe(5000);
    expect(reconstituted.theme.hex).toBe("#277c78");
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
  if (err.cause && typeof err.cause === "object") {
    const causeCode = (err.cause as { code?: unknown }).code;
    if (typeof causeCode === "string") {
      return causeCode;
    }
  }
  return undefined;
}

describe.skipIf(process.env.SKIP_DB_TESTS === "true")(
  "DrizzleBudgetRepository (PostgreSQL integration)",
  () => {
    let pool: Pool;
    let db: Database;
    let repository: DrizzleBudgetRepository;
    const createdUserIds: string[] = [];

    beforeAll(async () => {
      assertLocalTestDatabase(LOCAL_TEST_DB_URL);
      pool = createPool(LOCAL_TEST_DB_URL);
      db = createDatabase(pool);
      await migrate(db, {
        migrationsFolder: path.resolve(process.cwd(), "drizzle"),
      });
      repository = new DrizzleBudgetRepository(db);
    });

    afterAll(async () => {
      if (createdUserIds.length > 0) {
        await db.delete(users).where(inArray(users.id, createdUserIds));
      }
      await pool.end();
    });

    async function createTestUser(): Promise<string> {
      const id = `budget-it-user-${randomUUID()}`;
      const now = new Date();
      await db.insert(users).values({
        id,
        name: "Budget Test User",
        email: `${id}@example.com`,
        emailVerified: true,
        currency: "ZAR",
        createdAt: now,
        updatedAt: now,
      });
      createdUserIds.push(id);
      return id;
    }

    it("persists, updates, queries, isolates by user, and deletes budgets", async () => {
      const userA = await createTestUser();
      const userB = await createTestUser();
      const now = new Date("2024-08-19T14:23:11.000Z");

      const entertainment = Budget.create({
        id: `budget-${randomUUID()}`,
        userId: userA,
        category: TransactionCategory.create("Entertainment"),
        maximum: Money.fromCents(5000),
        theme: ThemeColor.fromHex("#277c78"),
        now,
      });

      const bills = Budget.create({
        id: `budget-${randomUUID()}`,
        userId: userA,
        category: TransactionCategory.create("Bills"),
        maximum: Money.fromCents(75000),
        theme: ThemeColor.fromHex("#82c9d7"),
        now: new Date(now.getTime() + 1000),
      });

      await repository.save(entertainment);
      await repository.save(bills);

      const userABudgets = await repository.findAllByUserId(userA);
      expect(userABudgets.map((b) => b.category.value)).toEqual([
        "Entertainment",
        "Bills",
      ]);

      // Cross-user isolation
      expect(await repository.findAllByUserId(userB)).toEqual([]);
      expect(await repository.findById(userB, entertainment.id)).toBeNull();
      expect(await repository.delete(userB, entertainment.id)).toBe(false);

      // existsByCategory respects excludeBudgetId
      expect(
        await repository.existsByCategory(
          userA,
          TransactionCategory.create("Entertainment"),
        ),
      ).toBe(true);
      expect(
        await repository.existsByCategory(
          userA,
          TransactionCategory.create("Entertainment"),
          entertainment.id,
        ),
      ).toBe(false);

      // Update details
      entertainment.updateDetails({
        category: TransactionCategory.create("Dining Out"),
        maximum: Money.fromCents(7500),
        theme: ThemeColor.fromHex("#f2cdac"),
        now: new Date(now.getTime() + 5000),
      });
      await repository.save(entertainment);

      const reloaded = await repository.findById(userA, entertainment.id);
      expect(reloaded?.category.value).toBe("Dining Out");
      expect(reloaded?.maximum.cents).toBe(7500);
      expect(reloaded?.theme.hex).toBe("#f2cdac");

      // Delete
      expect(await repository.delete(userA, entertainment.id)).toBe(true);
      expect(await repository.findById(userA, entertainment.id)).toBeNull();
    });

    it("translates unique (user_id, category) violation to DuplicateBudgetCategoryError", async () => {
      const userId = await createTestUser();
      const now = new Date("2024-08-19T14:23:11.000Z");

      const first = Budget.create({
        id: `budget-${randomUUID()}`,
        userId,
        category: TransactionCategory.create("Groceries"),
        maximum: Money.fromCents(30000),
        theme: ThemeColor.fromHex("#277c78"),
        now,
      });

      const duplicate = Budget.create({
        id: `budget-${randomUUID()}`,
        userId,
        category: TransactionCategory.create("Groceries"),
        maximum: Money.fromCents(40000),
        theme: ThemeColor.fromHex("#626070"),
        now,
      });

      await repository.save(first);
      await expect(repository.save(duplicate)).rejects.toThrowError(
        DuplicateBudgetCategoryError,
      );
    });

    it("enforces CHECK(maximum_cents > 0) at the PostgreSQL layer", async () => {
      const userId = await createTestUser();
      let caught: unknown;
      try {
        await db.insert(budgets).values({
          id: `budget-bad-${randomUUID()}`,
          userId,
          category: "Shopping",
          maximumCents: 0,
          theme: "#277c78",
        });
      } catch (err) {
        caught = err;
      }
      expect(getPgErrorCode(caught)).toBe("23514");
    });
  },
);
