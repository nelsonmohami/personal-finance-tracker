import type { TransactionContext } from "@/shared/domain";
import {
  EngagementPreferences,
  type EngagementPreferencesRepository,
} from "@/features/engagement/domain";

function clonePrefs(prefs: EngagementPreferences): EngagementPreferences {
  return EngagementPreferences.reconstitute({
    userId: prefs.userId,
    onboardingStatus: prefs.onboardingStatus,
    remindBillsDueSoon: prefs.remindBillsDueSoon,
    remindAddToPot: prefs.remindAddToPot,
    remindUncategorizedTransactions: prefs.remindUncategorizedTransactions,
    notifyBudgetOverspending: prefs.notifyBudgetOverspending,
    notifyUncategorizedTransactions: prefs.notifyUncategorizedTransactions,
    notifyWeeklySpendingReport: prefs.notifyWeeklySpendingReport,
    updatedAt: prefs.updatedAt,
  });
}

export class InMemoryEngagementPreferencesRepository
  implements EngagementPreferencesRepository
{
  private readonly store = new Map<string, EngagementPreferences>();

  async findByUserId(
    userId: string,
    _tx?: TransactionContext,
  ): Promise<EngagementPreferences | null> {
    void _tx;
    const found = this.store.get(userId);
    return found ? clonePrefs(found) : null;
  }

  async save(
    preferences: EngagementPreferences,
    _tx?: TransactionContext,
  ): Promise<void> {
    void _tx;
    this.store.set(preferences.userId, clonePrefs(preferences));
  }
}
