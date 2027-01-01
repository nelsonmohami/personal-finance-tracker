import { randomUUID } from "node:crypto";
import path from "node:path";
import { eq, inArray } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Currency, NotFoundError } from "@/shared/domain";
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
  users,
} from "@/infrastructure/db/schema";
import { DrizzleUnitOfWork } from "@/infrastructure/db/unit-of-work";
import { DrizzleUserSeeder } from "@/infrastructure/seed/user-seeder";
import { Email } from "@/features/identity/domain";
import {
  DrizzleUserRepository,
  UserMapper,
  isGoogleAuthConfigured,
} from "@/features/identity/infrastructure";

describe("isGoogleAuthConfigured", () => {
  it("returns true only when both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are non-empty", () => {
    expect(isGoogleAuthConfigured({})).toBe(false);
    expect(
      isGoogleAuthConfigured({ GOOGLE_CLIENT_ID: "id-only", GOOGLE_CLIENT_SECRET: "" }),
    ).toBe(false);
    expect(
      isGoogleAuthConfigured({ GOOGLE_CLIENT_ID: "  ", GOOGLE_CLIENT_SECRET: "secret" }),
    ).toBe(false);
    expect(
      isGoogleAuthConfigured({
        GOOGLE_CLIENT_ID: "client-id",
        GOOGLE_CLIENT_SECRET: "client-secret",
      }),
    ).toBe(true);
  });
});

describe("UserMapper", () => {
  it("maps a database user row to a User domain entity", () => {
    const createdAt = new Date("2024-08-19T14:23:11.000Z");
    const updatedAt = new Date("2024-08-20T09:00:00.000Z");

    const user = UserMapper.toDomain({
      id: "user-1",
      name: "Alex Mercer",
      email: "alex@example.com",
      emailVerified: false,
      image: null,
      currency: "ZAR",
      financialMonthStartDay: 1,
      createdAt,
      updatedAt,
    });

    expect(user.id).toBe("user-1");
    expect(user.name).toBe("Alex Mercer");
    expect(user.email.value).toBe("alex@example.com");
    expect(user.currency.code).toBe("ZAR");
    expect(user.financialMonthStartDay).toBe(1);
    expect(user.createdAt.toISOString()).toBe(createdAt.toISOString());
    expect(user.updatedAt.toISOString()).toBe(updatedAt.toISOString());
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
  "DrizzleUserRepository PostgreSQL integration",
  () => {
    let pool: Pool;
    let db: Database;
    let repository: DrizzleUserRepository;
    let seeder: DrizzleUserSeeder;
    const createdUserIds: string[] = [];

    async function insertTestUser(currency = "ZAR") {
      const id = `id-test-user-${randomUUID()}`;
      const email = `${id}@example.test`;
      createdUserIds.push(id);

      await db.insert(users).values({
        id,
        name: "Identity Test User",
        email,
        currency,
      });

      return { id, email };
    }

    beforeAll(async () => {
      assertLocalTestDatabase(LOCAL_TEST_DB_URL);
      pool = createPool(LOCAL_TEST_DB_URL);
      db = createDatabase(pool);
      const uow = new DrizzleUnitOfWork(db);
      repository = new DrizzleUserRepository(db);
      seeder = new DrizzleUserSeeder(db, uow);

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

    it("finds users by id and normalized email, and updates currency", async () => {
      const { id, email } = await insertTestUser();

      const byId = await repository.findById(id);
      expect(byId?.currency.code).toBe("ZAR");

      const byEmail = await repository.findByEmail(
        Email.create(email.toUpperCase()),
      );
      expect(byEmail?.id).toBe(id);

      const updatedAt = new Date("2024-08-21T12:00:00.000Z");
      const updated = await repository.updateCurrency(
        id,
        Currency.fromCode("USD"),
        updatedAt,
      );
      expect(updated.currency.code).toBe("USD");
      expect(updated.updatedAt.toISOString()).toBe(updatedAt.toISOString());

      const profileUpdatedAt = new Date("2024-08-22T10:00:00.000Z");
      const profileUpdated = await repository.updateProfile(
        id,
        { name: "Updated Name", image: "preset:#277c78" },
        profileUpdatedAt,
      );
      expect(profileUpdated.name).toBe("Updated Name");
      expect(profileUpdated.image).toBe("preset:#277c78");
      expect(profileUpdated.updatedAt.toISOString()).toBe(
        profileUpdatedAt.toISOString(),
      );

      await expect(
        repository.updateCurrency(
          "non-existent-user",
          Currency.fromCode("EUR"),
          updatedAt,
        ),
      ).rejects.toThrow(NotFoundError);
    });

    it("enforces unique email and valid currency check constraints", async () => {
      const { email } = await insertTestUser();

      await expect(
        db.insert(users).values({
          id: `dup-${randomUUID()}`,
          name: "Dup",
          email,
        }),
      ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23505");

      await expect(
        db.insert(users).values({
          id: `bad-curr-${randomUUID()}`,
          name: "Bad Currency",
          email: `bad-curr-${randomUUID()}@example.test`,
          currency: "JPY",
        }),
      ).rejects.toSatisfy((err) => getPgErrorCode(err) === "23514");
    });

    it("cascades deleteById across sessions, accounts, and seeded financial records", async () => {
      const { id } = await insertTestUser();
      await seeder.seedStarterData(id);

      await db.insert(sessions).values({
        id: randomUUID(),
        userId: id,
        token: `tok-${randomUUID()}`,
        expiresAt: new Date(Date.now() + 3_600_000),
      });
      await db.insert(accounts).values({
        id: randomUUID(),
        userId: id,
        accountId: id,
        providerId: "credential",
        password: "hash",
      });

      await repository.deleteById(id);

      expect(await repository.findById(id)).toBeNull();
      expect(
        await db.select().from(sessions).where(eq(sessions.userId, id)),
      ).toHaveLength(0);
      expect(
        await db.select().from(accounts).where(eq(accounts.userId, id)),
      ).toHaveLength(0);
      expect(
        await db
          .select()
          .from(accountBalances)
          .where(eq(accountBalances.userId, id)),
      ).toHaveLength(0);
      expect(
        await db.select().from(budgets).where(eq(budgets.userId, id)),
      ).toHaveLength(0);
      expect(
        await db.select().from(pots).where(eq(pots.userId, id)),
      ).toHaveLength(0);
      expect(
        await db
          .select()
          .from(transactions)
          .where(eq(transactions.userId, id)),
      ).toHaveLength(0);
    });

    it("detects credential passwords vs Google OAuth-only accounts and keeps empty-account provisioning idempotent", async () => {
      const { id } = await insertTestUser();

      await db.insert(accounts).values({
        id: randomUUID(),
        userId: id,
        accountId: `google-sub-${randomUUID()}`,
        providerId: "google",
      });

      expect(await repository.hasCredentialPassword(id)).toBe(false);

      await seeder.initializeEmptyAccount(id, 50_000);
      await seeder.initializeEmptyAccount(id, 0);

      const balances = await db
        .select()
        .from(accountBalances)
        .where(eq(accountBalances.userId, id));
      expect(balances).toHaveLength(1);
      expect(balances[0]?.currentCents).toBe(50_000);

      await db.insert(accounts).values({
        id: randomUUID(),
        userId: id,
        accountId: id,
        providerId: "credential",
        password: "hashed-password",
      });

      expect(await repository.hasCredentialPassword(id)).toBe(true);
    });
  },
);
