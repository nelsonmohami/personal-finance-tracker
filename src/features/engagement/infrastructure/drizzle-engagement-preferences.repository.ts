import { eq } from "drizzle-orm";
import type { TransactionContext } from "@/shared/domain";
import type { Database } from "@/infrastructure/db/client";
import { userEngagementPreferences } from "@/infrastructure/db/schema";
import { resolveDbClient } from "@/infrastructure/db/unit-of-work";
import {
  EngagementPreferences,
  assertValidOnboardingStatus,
  type EngagementPreferencesRepository,
} from "@/features/engagement/domain";

export class DrizzleEngagementPreferencesRepository
  implements EngagementPreferencesRepository
{
  constructor(private readonly db: Database) {}

  async findByUserId(
    userId: string,
    tx?: TransactionContext,
  ): Promise<EngagementPreferences | null> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .select()
      .from(userEngagementPreferences)
      .where(eq(userEngagementPreferences.userId, userId))
      .limit(1);

    const row = rows[0];
    if (!row) {
      return null;
    }

    return EngagementPreferences.reconstitute({
      userId: row.userId,
      onboardingStatus: assertValidOnboardingStatus(row.onboardingStatus),
      remindBillsDueSoon: row.remindBillsDueSoon,
      remindAddToPot: row.remindAddToPot,
      remindUncategorizedTransactions: row.remindUncategorizedTransactions,
      notifyBudgetOverspending: row.notifyBudgetOverspending,
      notifyUncategorizedTransactions: row.notifyUncategorizedTransactions,
      notifyWeeklySpendingReport: row.notifyWeeklySpendingReport,
      updatedAt: row.updatedAt,
    });
  }

  async save(
    preferences: EngagementPreferences,
    tx?: TransactionContext,
  ): Promise<void> {
    const executor = resolveDbClient(this.db, tx);

    await executor
      .insert(userEngagementPreferences)
      .values({
        userId: preferences.userId,
        onboardingStatus: preferences.onboardingStatus,
        remindBillsDueSoon: preferences.remindBillsDueSoon,
        remindAddToPot: preferences.remindAddToPot,
        remindUncategorizedTransactions:
          preferences.remindUncategorizedTransactions,
        notifyBudgetOverspending: preferences.notifyBudgetOverspending,
        notifyUncategorizedTransactions:
          preferences.notifyUncategorizedTransactions,
        notifyWeeklySpendingReport: preferences.notifyWeeklySpendingReport,
        updatedAt: preferences.updatedAt,
      })
      .onConflictDoUpdate({
        target: userEngagementPreferences.userId,
        set: {
          onboardingStatus: preferences.onboardingStatus,
          remindBillsDueSoon: preferences.remindBillsDueSoon,
          remindAddToPot: preferences.remindAddToPot,
          remindUncategorizedTransactions:
            preferences.remindUncategorizedTransactions,
          notifyBudgetOverspending: preferences.notifyBudgetOverspending,
          notifyUncategorizedTransactions:
            preferences.notifyUncategorizedTransactions,
          notifyWeeklySpendingReport: preferences.notifyWeeklySpendingReport,
          updatedAt: preferences.updatedAt,
        },
      });
  }
}
