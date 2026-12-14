import type {
  TransactionContext,
  UnitOfWork,
} from "@/shared/application/ports/unit-of-work";
import type { Database, DatabaseTransaction, DbExecutor } from "./client";

const transactionMap = new WeakMap<TransactionContext, DatabaseTransaction>();

export function resolveDbClient(
  db: Database,
  tx?: TransactionContext,
): DbExecutor {
  if (!tx) {
    return db;
  }

  const resolved = transactionMap.get(tx);
  if (!resolved) {
    throw new Error(
      "Invalid TransactionContext supplied to Drizzle repository. Expected context created by DrizzleUnitOfWork.",
    );
  }

  return resolved;
}

export class DrizzleUnitOfWork implements UnitOfWork {
  constructor(private readonly db: Database) {}

  async execute<T>(work: (tx: TransactionContext) => Promise<T>): Promise<T> {
    return this.db.transaction(async (drizzleTx) => {
      const token: TransactionContext = {};
      transactionMap.set(token, drizzleTx);

      try {
        return await work(token);
      } finally {
        transactionMap.delete(token);
      }
    });
  }
}
