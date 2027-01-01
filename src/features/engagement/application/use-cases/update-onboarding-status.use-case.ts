import type { Clock } from "@/shared/application/ports";
import {
  EngagementPreferences,
  type EngagementPreferencesRepository,
} from "@/features/engagement/domain";
import type {
  EngagementPreferencesDto,
  UpdateOnboardingStatusInput,
} from "../dtos/engagement.dto";
import { toEngagementPreferencesDto } from "./get-engagement-summary.use-case";

export class UpdateOnboardingStatusUseCase {
  constructor(
    private readonly preferencesRepository: EngagementPreferencesRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    input: UpdateOnboardingStatusInput,
  ): Promise<EngagementPreferencesDto> {
    const now = this.clock.now();
    const existing = await this.preferencesRepository.findByUserId(
      input.userId,
    );
    const preferences =
      existing ?? EngagementPreferences.createDefault(input.userId, now);

    preferences.setOnboardingStatus(input.status, now);
    await this.preferencesRepository.save(preferences);
    return toEngagementPreferencesDto(preferences);
  }
}
