import type { Clock } from "@/shared/application/ports";
import {
  EngagementPreferences,
  type EngagementPreferencesRepository,
} from "@/features/engagement/domain";
import type {
  EngagementPreferencesDto,
  UpdateEngagementPreferencesInput,
} from "../dtos/engagement.dto";
import { toEngagementPreferencesDto } from "./get-engagement-summary.use-case";

export class UpdateEngagementPreferencesUseCase {
  constructor(
    private readonly preferencesRepository: EngagementPreferencesRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    input: UpdateEngagementPreferencesInput,
  ): Promise<EngagementPreferencesDto> {
    const now = this.clock.now();
    const existing = await this.preferencesRepository.findByUserId(
      input.userId,
    );
    const preferences =
      existing ?? EngagementPreferences.createDefault(input.userId, now);

    preferences.updateToggles(
      {
        remindBillsDueSoon: input.remindBillsDueSoon,
        remindAddToPot: input.remindAddToPot,
        remindUncategorizedTransactions: input.remindUncategorizedTransactions,
        notifyBudgetOverspending: input.notifyBudgetOverspending,
        notifyUncategorizedTransactions: input.notifyUncategorizedTransactions,
        notifyWeeklySpendingReport: input.notifyWeeklySpendingReport,
      },
      now,
    );

    await this.preferencesRepository.save(preferences);
    return toEngagementPreferencesDto(preferences);
  }
}
