import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { schema } from "./schema";

export type Database = NodePgDatabase<typeof schema>;
export type DatabaseTransaction = Parameters<
  Parameters<Database["transaction"]>[0]
>[0];
export type DbExecutor = Database | DatabaseTransaction;

const globalForDb = globalThis as typeof globalThis & {
  __pftPgPool?: Pool;
  __pftDrizzleDb?: Database;
};

export function createPool(connectionString?: string): Pool {
  const url =
    connectionString ??
    process.env.DATABASE_URL_POOLED ??
    process.env.DATABASE_URL;

  if (!url) {
    throw new Error(
      "Database connection string is not configured. Set DATABASE_URL_POOLED or DATABASE_URL.",
    );
  }

  return new Pool({
    connectionString: url,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}

export function createDatabase(pool: Pool): Database {
  return drizzle(pool, { schema });
}

export function getPool(): Pool {
  if (process.env.NODE_ENV !== "production" && globalForDb.__pftPgPool) {
    return globalForDb.__pftPgPool;
  }

  const pool = createPool();
  if (process.env.NODE_ENV !== "production") {
    globalForDb.__pftPgPool = pool;
  }
  return pool;
}

export function getDb(): Database {
  if (process.env.NODE_ENV !== "production" && globalForDb.__pftDrizzleDb) {
    return globalForDb.__pftDrizzleDb;
  }

  const db = createDatabase(getPool());
  if (process.env.NODE_ENV !== "production") {
    globalForDb.__pftDrizzleDb = db;
  }
  return db;
}
