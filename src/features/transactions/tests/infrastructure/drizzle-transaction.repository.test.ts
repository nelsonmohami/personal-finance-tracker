import { randomUUID } from "node:crypto";
import path from "node:path";
import { inArray } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Currency, Money, TransactionCategory } from "@/shared/domain";
import {
  createDatabase,
  createPool,
  type Database,
} from "@/infrastructure/db/client";
import { transactions, users } from "@/infrastructure/db/schema";
import { Transaction, TransactionSort } from "@/features/transactions/domain";
import {
  DrizzleTransactionRepository,
  TransactionMapper,
} from "@/features/transactions/infrastructure";

describe("TransactionMapper", () => {
  it("round-trips between persistence row and Transaction domain entity", () => {
    const date = new Date("2024-08-19T14:23:11.000Z");
    const createdAt = new Date("2024-08-19T14:25:00.000Z");
    const entity = Transaction.create({
      id: "tx-map-1",
      userId: "user-1",
      avatar: "/assets/images/avatars/emma-richardson.jpg",
      name: "Emma Richardson",
      category: TransactionCategory.create("General"),
      date,
      amount: Money.fromCents(7550),
      recurring: false,
      createdAt,
    });

    const persistence = TransactionMapper.toPersistence(entity);
    expect(persistence).toEqual({
      id: "tx-map-1",
      userId: "user-1",
      avatar: "/assets/images/avatars/emma-richardson.jpg",
      name: "Emma Richardson",
      category: "General",
      date,
      amountCents: 7550,
      recurring: false,
      source: "manual",
      externalId: null,
      createdAt,
    });

    const reconstituted = TransactionMapper.toDomain({
      id: persistence.id,
      userId: persistence.userId,
      avatar: persistence.avatar,
      name: persistence.name,
      category: persistence.category,
      date: persistence.date,
      amountCents: persistence.amountCents,
      recurring: persistence.recurring ?? false,
      source: persistence.source ?? "manual",
      externalId: persistence.externalId ?? null,
      createdAt: persistence.createdAt ?? createdAt,
    });

    expect(reconstituted.id).toBe("tx-map-1");
    expect(reconstituted.name).toBe("Emma Richardson");
    expect(reconstituted.category.value).toBe("General");
    expect(reconstituted.amount.cents).toBe(7550);
    expect(reconstituted.date.toISOString()).toBe(date.toISOString());
    expect(reconstituted.createdAt.toISOString()).toBe(createdAt.toISOString());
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

const shouldSkip = process.env.SKIP_DB_INTEGRATION === "true";

describe.skipIf(shouldSkip)(
  "DrizzleTransactionRepository PostgreSQL integration",
  () => {
    let pool: Pool;
    let db: Database;
    let repository: DrizzleTransactionRepository;
    const createdUserIds: string[] = [];

    async function createTestUser() {
      const id = `tx-test-user-${randomUUID()}`;
      createdUserIds.push(id);
      await db.insert(users).values({
        id,
        name: "Transactions Test User",
        email: `${id}@example.test`,
      });
      return id;
    }

    beforeAll(async () => {
      assertLocalTestDatabase(LOCAL_TEST_DB_URL);
      pool = createPool(LOCAL_TEST_DB_URL);
      db = createDatabase(pool);
      repository = new DrizzleTransactionRepository(db);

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

    it("supports search (vendor & formatted amount), category filter, all 6 sorts, clamping, and user isolation", async () => {
      const userId = await createTestUser();
      const otherUserId = await createTestUser();

      await db.insert(transactions).values([
        {
          id: randomUUID(),
          userId,
          avatar: "/assets/images/avatars/emma-richardson.jpg",
          name: "Emma Richardson",
          category: "General",
          date: new Date("2024-08-19T14:23:11.000Z"),
          amountCents: 7550,
          recurring: false,
        },
        {
          id: randomUUID(),
          userId,
          avatar: "/assets/images/avatars/savory-bites-bistro.jpg",
          name: "Savory Bites Bistro",
          category: "Dining Out",
          date: new Date("2024-08-18T11:45:00.000Z"),
          amountCents: -5550,
          recurring: false,
        },
        {
          id: randomUUID(),
          userId,
          avatar: "/assets/images/avatars/spark-electric-solutions.jpg",
          name: "Spark Electric Solutions",
          category: "Bills",
          date: new Date("2024-08-02T08:00:00.000Z"),
          amountCents: -10000,
          recurring: true,
        },
        {
          id: randomUUID(),
          userId,
          avatar: "/assets/images/avatars/acme-payroll.jpg",
          name: "Acme Corp Payroll",
          category: "General",
          date: new Date("2024-08-01T07:00:00.000Z"),
          amountCents: 381425,
          recurring: false,
        },
        {
          id: randomUUID(),
          userId: otherUserId,
          avatar: "/assets/images/avatars/other.jpg",
          name: "Emma Secret Other User",
          category: "General",
          date: new Date("2024-08-25T10:00:00.000Z"),
          amountCents: 999999,
          recurring: true,
        },
      ]);

      const zar = Currency.default();

      const page1 = await repository.findPaginated({
        userId,
        sort: TransactionSort.latest(),
        page: 1,
        pageSize: 2,
        currency: zar,
      });
      expect(page1.totalItems).toBe(4);
      expect(page1.pagination.totalPages).toBe(2);
      expect(page1.items.map((t) => t.name)).toEqual([
        "Emma Richardson",
        "Savory Bites Bistro",
      ]);

      const clamped = await repository.findPaginated({
        userId,
        sort: TransactionSort.latest(),
        page: 99,
        pageSize: 2,
        currency: zar,
      });
      expect(clamped.pagination.page).toBe(2);
      expect(clamped.items.map((t) => t.name)).toEqual([
        "Spark Electric Solutions",
        "Acme Corp Payroll",
      ]);

      const byVendor = await repository.findPaginated({
        userId,
        search: "emma",
        sort: TransactionSort.latest(),
        page: 1,
        pageSize: 10,
        currency: zar,
      });
      expect(byVendor.items.map((t) => t.name)).toEqual(["Emma Richardson"]);

      const byFormattedAmount = await repository.findPaginated({
        userId,
        search: "+R3,814.25",
        sort: TransactionSort.latest(),
        page: 1,
        pageSize: 10,
        currency: zar,
      });
      expect(byFormattedAmount.items.map((t) => t.name)).toEqual([
        "Acme Corp Payroll",
      ]);

      const byCategory = await repository.findPaginated({
        userId,
        category: TransactionCategory.create("Dining Out"),
        sort: TransactionSort.latest(),
        page: 1,
        pageSize: 10,
        currency: zar,
      });
      expect(byCategory.items.map((t) => t.name)).toEqual([
        "Savory Bites Bistro",
      ]);

      const highest = await repository.findPaginated({
        userId,
        sort: TransactionSort.from("highest"),
        page: 1,
        pageSize: 10,
        currency: zar,
      });
      expect(highest.items.map((t) => t.name)).toEqual([
        "Acme Corp Payroll",
        "Emma Richardson",
        "Savory Bites Bistro",
        "Spark Electric Solutions",
      ]);

      const lowest = await repository.findPaginated({
        userId,
        sort: TransactionSort.from("lowest"),
        page: 1,
        pageSize: 10,
        currency: zar,
      });
      expect(lowest.items.map((t) => t.name)).toEqual([
        "Spark Electric Solutions",
        "Savory Bites Bistro",
        "Emma Richardson",
        "Acme Corp Payroll",
      ]);

      const recurring = await repository.findRecurringByUserId(userId);
      expect(recurring.map((t) => t.name)).toEqual([
        "Spark Electric Solutions",
      ]);

      const latestDate = await repository.findLatestTransactionDate(userId);
      expect(latestDate?.toISOString()).toBe("2024-08-19T14:23:11.000Z");

      const byCategories = await repository.findByUserIdAndCategories(userId, [
        TransactionCategory.create("Dining Out"),
        TransactionCategory.create("Bills"),
      ]);
      expect(byCategories.map((t) => t.name)).toEqual([
        "Savory Bites Bistro",
        "Spark Electric Solutions",
      ]);

      expect(await repository.findByUserIdAndCategories(userId, [])).toEqual([]);

      const emptyUserId = await createTestUser();
      expect(await repository.findLatestTransactionDate(emptyUserId)).toBeNull();
    });
  },
);
