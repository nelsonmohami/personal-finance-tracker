declare const TRANSACTION_CONTEXT_BRAND: unique symbol;

/**
 * Opaque transaction handle passed from UnitOfWork to repositories and seeders
 * without coupling application ports to a specific ORM implementation.
 */
export interface TransactionContext {
  readonly [TRANSACTION_CONTEXT_BRAND]?: true;
}

export interface UnitOfWork {
  execute<T>(work: (tx: TransactionContext) => Promise<T>): Promise<T>;
}
