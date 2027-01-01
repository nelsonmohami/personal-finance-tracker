import type { TransactionContext } from "@/shared/domain";
import type { EngagementPreferences } from "../entities/engagement-preferences";

export interface EngagementPreferencesRepository {
  findByUserId(
    userId: string,
    tx?: TransactionContext,
  ): Promise<EngagementPreferences | null>;
  save(
    preferences: EngagementPreferences,
    tx?: TransactionContext,
  ): Promise<void>;
}
