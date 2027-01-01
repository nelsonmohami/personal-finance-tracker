import { randomUUID } from "node:crypto";
import path from "node:path";
import { eq, inArray } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createDatabase,
  createPool,
  type Database,
} from "@/infrastructure/db/client";
import {
  accountBalances,
  accounts,
  budgets,
  pots,
  sessions,
  transactions,
  userEngagementPreferences,
  users,
} from "@/infrastructure/db/schema";
import {
  DrizzleUnitOfWork,
  resolveDbClient,
} from "@/infrastructure/db/unit-of-work";
import {
  STARTER_BALANCE,
  STARTER_BUDGETS,
  STARTER_POTS,
  STARTER_TRANSACTION_COUNT,
} from "@/infrastructure/seed/starter-dataset";
import { DrizzleUserSeeder } from "@/infrastructure/seed/user-seeder";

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

describe.skipIf(shouldSkip)("database-infrastructure PostgreSQL integration", () => {
  let pool: Pool;
  let db: Database;
  let unitOfWork: DrizzleUnitOfWork;
  let userSeeder: DrizzleUserSeeder;
  const createdUserIds: string[] = [];

  async function createTestUser(currency?: string) {
    const id = `test-user-${randomUUID()}`;
    const email = `${id}@example.test`;
    createdUserIds.push(id);

    const [inserted] = await db
      .insert(users)
      .values({
        id,
        name: "Integration Test User",
        email,
        ...(currency ? { currency } : {}),
      })
      .returning();

    return inserted!;
  }

  beforeAll(async () => {
    assertLocalTestDatabase(LOCAL_TEST_DB_URL);
    pool = createPool(LOCAL_TEST_DB_URL);
    db = createDatabase(pool);
    unitOfWork = new DrizzleUnitOfWork(db);
    userSeeder = new DrizzleUserSeeder(db, unitOfWork);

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

  it("defaults users.currency to ZAR and financial_month_start_day to 1, and enforces check & unique constraints", async () => {
    const user = await createTestUser();
    expect(user.currency).toBe("ZAR");
    expect(user.financialMonthStartDay).toBe(1);

    await expect(
      db.insert(users).values({
        id: `test-user-${randomUUID()}`,
        name: "Duplicate Email",
        email: user.email,
      }),
    ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23505");

    await expect(
      db.insert(users).values({
        id: `test-user-${randomUUID()}`,
        name: "Invalid Currency",
        email: `invalid-curr-${randomUUID()}@example.test`,
        currency: "JPY",
      }),
    ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23514");

    await expect(
      db.insert(users).values({
        id: `test-user-${randomUUID()}`,
        name: "Invalid Start Day Low",
        email: `invalid-day-low-${randomUUID()}@example.test`,
        financialMonthStartDay: 0,
      }),
    ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23514");

    await expect(
      db.insert(users).values({
        id: `test-user-${randomUUID()}`,
        name: "Invalid Start Day High",
        email: `invalid-day-high-${randomUUID()}@example.test`,
        financialMonthStartDay: 29,
      }),
    ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23514");
  });

  it("enforces account_balances unique user and non-negative check constraints", async () => {
    const user = await createTestUser();

    await db.insert(accountBalances).values({
      id: randomUUID(),
      userId: user.id,
      currentCents: 1000,
      incomeCents: 2000,
      expensesCents: 500,
    });

    await expect(
      db.insert(accountBalances).values({
        id: randomUUID(),
        userId: user.id,
        currentCents: 500,
        incomeCents: 0,
        expensesCents: 0,
      }),
    ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23505");

    const user2 = await createTestUser();
    await expect(
      db.insert(accountBalances).values({
        id: randomUUID(),
        userId: user2.id,
        currentCents: -1,
        incomeCents: 0,
        expensesCents: 0,
      }),
    ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23514");
  });

  it("enforces budgets unique (user_id, category), canonical category, and positive maximum constraints", async () => {
    const user = await createTestUser();

    await db.insert(budgets).values({
      id: randomUUID(),
      userId: user.id,
      category: "Groceries",
      maximumCents: 50000,
      theme: "#277c78",
    });

    await expect(
      db.insert(budgets).values({
        id: randomUUID(),
        userId: user.id,
        category: "Groceries",
        maximumCents: 60000,
        theme: "#82c9d7",
      }),
    ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23505");

    await expect(
      db.insert(budgets).values({
        id: randomUUID(),
        userId: user.id,
        category: "Utilities",
        maximumCents: 50000,
        theme: "#277c78",
      }),
    ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23514");

    await expect(
      db.insert(budgets).values({
        id: randomUUID(),
        userId: user.id,
        category: "Bills",
        maximumCents: 0,
        theme: "#277c78",
      }),
    ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23514");
  });

  it("enforces pots name bounds, positive target, and non-negative total constraints", async () => {
    const user = await createTestUser();

    await expect(
      db.insert(pots).values({
        id: randomUUID(),
        userId: user.id,
        name: "   ",
        targetCents: 10000,
        totalCents: 0,
        theme: "#277c78",
      }),
    ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23514");

    await expect(
      db.insert(pots).values({
        id: randomUUID(),
        userId: user.id,
        name: "Emergency",
        targetCents: 0,
        totalCents: 0,
        theme: "#277c78",
      }),
    ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23514");

    await expect(
      db.insert(pots).values({
        id: randomUUID(),
        userId: user.id,
        name: "Emergency",
        targetCents: 10000,
        totalCents: -10,
        theme: "#277c78",
      }),
    ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23514");
  });

  it("commits on success and rolls back all writes on failure inside DrizzleUnitOfWork", async () => {
    const user = await createTestUser();

    await expect(
      unitOfWork.execute(async (tx) => {
        const exec = resolveDbClient(db, tx);
        await exec.insert(pots).values({
          id: randomUUID(),
          userId: user.id,
          name: "Rolled Back Pot",
          targetCents: 50000,
          totalCents: 1000,
          theme: "#277c78",
        });
        throw new Error("Simulated mid-transaction failure");
      }),
    ).rejects.toThrow("Simulated mid-transaction failure");

    const afterRollback = await db
      .select()
      .from(pots)
      .where(eq(pots.userId, user.id));
    expect(afterRollback).toHaveLength(0);

    await unitOfWork.execute(async (tx) => {
      const exec = resolveDbClient(db, tx);
      await exec.insert(pots).values({
        id: randomUUID(),
        userId: user.id,
        name: "Committed Pot",
        targetCents: 50000,
        totalCents: 1000,
        theme: "#277c78",
      });
    });

    const afterCommit = await db
      .select()
      .from(pots)
      .where(eq(pots.userId, user.id));
    expect(afterCommit).toHaveLength(1);
    expect(afterCommit[0]?.name).toBe("Committed Pot");
  });

  it("seeds starter dataset idempotently via DrizzleUserSeeder", async () => {
    const user = await createTestUser();

    await userSeeder.seedStarterData(user.id);
    await userSeeder.seedStarterData(user.id);

    const userBalances = await db
      .select()
      .from(accountBalances)
      .where(eq(accountBalances.userId, user.id));
    const userBudgets = await db
      .select()
      .from(budgets)
      .where(eq(budgets.userId, user.id));
    const userPots = await db
      .select()
      .from(pots)
      .where(eq(pots.userId, user.id));
    const userTransactions = await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, user.id));

    expect(userBalances).toHaveLength(1);
    expect(userBalances[0]?.currentCents).toBe(STARTER_BALANCE.currentCents);
    expect(userBalances[0]?.incomeCents).toBe(STARTER_BALANCE.incomeCents);
    expect(userBalances[0]?.expensesCents).toBe(STARTER_BALANCE.expensesCents);
    expect(userBudgets).toHaveLength(STARTER_BUDGETS.length);
    expect(userPots).toHaveLength(STARTER_POTS.length);
    expect(userTransactions).toHaveLength(STARTER_TRANSACTION_COUNT);
  });

  it("cascades deletion from users to sessions, accounts, balances, transactions, budgets, and pots", async () => {
    const user = await createTestUser();
    await userSeeder.seedStarterData(user.id);

    await db.insert(sessions).values({
      id: randomUUID(),
      userId: user.id,
      token: `tok-${randomUUID()}`,
      expiresAt: new Date(Date.now() + 3_600_000),
    });
    await db.insert(accounts).values({
      id: randomUUID(),
      userId: user.id,
      accountId: user.id,
      providerId: "credential",
      password: "hashed-password",
    });
    await db.insert(userEngagementPreferences).values({
      userId: user.id,
      onboardingStatus: "completed",
    });

    await expect(
      db.insert(userEngagementPreferences).values({
        userId: (await createTestUser()).id,
        onboardingStatus: "invalid_status",
      }),
    ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23514");

    await db.delete(users).where(eq(users.id, user.id));

    expect(
      await db
        .select()
        .from(userEngagementPreferences)
        .where(eq(userEngagementPreferences.userId, user.id)),
    ).toHaveLength(0);

    expect(
      await db.select().from(sessions).where(eq(sessions.userId, user.id)),
    ).toHaveLength(0);
    expect(
      await db.select().from(accounts).where(eq(accounts.userId, user.id)),
    ).toHaveLength(0);
    expect(
      await db
        .select()
        .from(accountBalances)
        .where(eq(accountBalances.userId, user.id)),
    ).toHaveLength(0);
    expect(
      await db
        .select()
        .from(transactions)
        .where(eq(transactions.userId, user.id)),
    ).toHaveLength(0);
    expect(
      await db.select().from(budgets).where(eq(budgets.userId, user.id)),
    ).toHaveLength(0);
    expect(
      await db.select().from(pots).where(eq(pots.userId, user.id)),
    ).toHaveLength(0);
  });
});
