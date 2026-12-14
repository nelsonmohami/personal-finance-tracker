import type { Clock, UnitOfWork, UserSeederPort } from "@/shared/application/ports";
import { getDb, type Database } from "@/infrastructure/db/client";
import { SystemClock } from "@/infrastructure/db/system-clock";
import { DrizzleUnitOfWork } from "@/infrastructure/db/unit-of-work";
import { DrizzleUserSeeder } from "@/infrastructure/seed/user-seeder";

export interface AppContainer {
  readonly db: Database;
  readonly unitOfWork: UnitOfWork;
  readonly clock: Clock;
  readonly userSeeder: UserSeederPort;
}

export interface CreateContainerOverrides {
  readonly db?: Database;
  readonly unitOfWork?: UnitOfWork;
  readonly clock?: Clock;
  readonly userSeeder?: UserSeederPort;
}

export function createContainer(
  overrides: CreateContainerOverrides = {},
): AppContainer {
  const db = overrides.db ?? getDb();
  const unitOfWork = overrides.unitOfWork ?? new DrizzleUnitOfWork(db);
  const clock = overrides.clock ?? new SystemClock();
  const userSeeder =
    overrides.userSeeder ?? new DrizzleUserSeeder(db, unitOfWork);

  return {
    db,
    unitOfWork,
    clock,
    userSeeder,
  };
}

let cachedContainer: AppContainer | null = null;

export function getContainer(): AppContainer {
  if (!cachedContainer) {
    cachedContainer = createContainer();
  }
  return cachedContainer;
}
