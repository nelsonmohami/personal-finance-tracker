import type { TransactionContext } from "@/shared/application/ports/unit-of-work";
import type { UserSeederPort } from "@/shared/application/ports/user-seeder.port";

export interface SeedCallRecord {
  readonly userId: string;
  readonly tx?: TransactionContext;
}

export interface EmptyInitCallRecord {
  readonly userId: string;
  readonly initialBalanceCents: number;
  readonly tx?: TransactionContext;
}

export interface ResetCallRecord {
  readonly userId: string;
  readonly tx?: TransactionContext;
}

export class FakeUserSeeder implements UserSeederPort {
  private readonly seededUsers = new Set<string>();
  private readonly emptyInitializedUsers = new Map<string, number>();
  private readonly _calls: SeedCallRecord[] = [];
  private readonly _emptyInitCalls: EmptyInitCallRecord[] = [];
  private readonly _resetCalls: ResetCallRecord[] = [];
  private pendingError: Error | null = null;

  get calls(): readonly SeedCallRecord[] {
    return this._calls;
  }

  get emptyInitCalls(): readonly EmptyInitCallRecord[] {
    return this._emptyInitCalls;
  }

  get resetCalls(): readonly ResetCallRecord[] {
    return this._resetCalls;
  }

  get seededUserIds(): readonly string[] {
    return Array.from(this.seededUsers);
  }

  hasSeeded(userId: string): boolean {
    return this.seededUsers.has(userId);
  }

  hasInitializedEmpty(userId: string): boolean {
    return this.emptyInitializedUsers.has(userId);
  }

  getInitialBalanceCents(userId: string): number | undefined {
    return this.emptyInitializedUsers.get(userId);
  }

  failNextWith(error: Error): void {
    this.pendingError = error;
  }

  async seedStarterData(
    userId: string,
    tx?: TransactionContext,
  ): Promise<void> {
    this._calls.push({ userId, tx });

    if (this.pendingError) {
      const error = this.pendingError;
      this.pendingError = null;
      throw error;
    }

    if (this.seededUsers.has(userId)) {
      return;
    }

    this.seededUsers.add(userId);
  }

  async initializeEmptyAccount(
    userId: string,
    initialBalanceCents = 0,
    tx?: TransactionContext,
  ): Promise<void> {
    this._emptyInitCalls.push({ userId, initialBalanceCents, tx });

    if (this.pendingError) {
      const error = this.pendingError;
      this.pendingError = null;
      throw error;
    }

    if (this.emptyInitializedUsers.has(userId)) {
      return;
    }

    this.emptyInitializedUsers.set(userId, initialBalanceCents);
  }

  async resetAccountData(
    userId: string,
    tx?: TransactionContext,
  ): Promise<void> {
    this._resetCalls.push({ userId, tx });

    if (this.pendingError) {
      const error = this.pendingError;
      this.pendingError = null;
      throw error;
    }

    this.seededUsers.delete(userId);
    this.emptyInitializedUsers.set(userId, 0);
  }

  reset(): void {
    this.seededUsers.clear();
    this.emptyInitializedUsers.clear();
    this._calls.length = 0;
    this._emptyInitCalls.length = 0;
    this._resetCalls.length = 0;
    this.pendingError = null;
  }
}
