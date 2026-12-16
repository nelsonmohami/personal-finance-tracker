import type {
  TransactionContext,
  UnitOfWork,
} from "@/shared/application/ports/unit-of-work";

export interface InMemoryUnitOfWorkOptions {
  readonly onCommit?: () => void | Promise<void>;
  readonly onRollback?: (error: unknown) => void | Promise<void>;
}

export class InMemoryUnitOfWork implements UnitOfWork {
  private _executedCount = 0;
  private _committedCount = 0;
  private _rolledBackCount = 0;
  private readonly options: InMemoryUnitOfWorkOptions;

  constructor(options: InMemoryUnitOfWorkOptions = {}) {
    this.options = options;
  }

  get executedCount(): number {
    return this._executedCount;
  }

  get committedCount(): number {
    return this._committedCount;
  }

  get rolledBackCount(): number {
    return this._rolledBackCount;
  }

  async execute<T>(work: (tx: TransactionContext) => Promise<T>): Promise<T> {
    this._executedCount += 1;
    const tx: TransactionContext = {};

    try {
      const result = await work(tx);
      await this.options.onCommit?.();
      this._committedCount += 1;
      return result;
    } catch (error) {
      await this.options.onRollback?.(error);
      this._rolledBackCount += 1;
      throw error;
    }
  }

  reset(): void {
    this._executedCount = 0;
    this._committedCount = 0;
    this._rolledBackCount = 0;
  }
}
