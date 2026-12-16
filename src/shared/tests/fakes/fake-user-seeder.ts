import type { TransactionContext } from "@/shared/application/ports/unit-of-work";
import type { UserSeederPort } from "@/shared/application/ports/user-seeder.port";

export interface SeedCallRecord {
  readonly userId: string;
  readonly tx?: TransactionContext;
}

export class FakeUserSeeder implements UserSeederPort {
  private readonly seededUsers = new Set<string>();
  private readonly _calls: SeedCallRecord[] = [];
  private pendingError: Error | null = null;

  get calls(): readonly SeedCallRecord[] {
    return this._calls;
  }

  get seededUserIds(): readonly string[] {
    return Array.from(this.seededUsers);
  }

  hasSeeded(userId: string): boolean {
    return this.seededUsers.has(userId);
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

  reset(): void {
    this.seededUsers.clear();
    this._calls.length = 0;
    this.pendingError = null;
  }
}
