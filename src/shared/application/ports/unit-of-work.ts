import type { TransactionContext } from "@/shared/domain";

export type { TransactionContext } from "@/shared/domain";

export interface UnitOfWork {
  execute<T>(work: (tx: TransactionContext) => Promise<T>): Promise<T>;
}
