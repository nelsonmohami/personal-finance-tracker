import {
  NotFoundError,
  assertValidFinancialMonthStartDay,
} from "@/shared/domain";
import type { Clock } from "@/shared/application/ports";
import type { UserRepository } from "@/features/identity/domain";
import type {
  UpdateFinancialMonthStartDayInput,
  UserProfileDto,
} from "../dtos/profile.dto";
import { toUserProfileDto } from "./get-user-profile.use-case";

export class UpdateFinancialMonthStartDayUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly clock: Clock,
    private readonly demoEmail: string,
  ) {}

  async execute(
    input: UpdateFinancialMonthStartDayInput,
  ): Promise<UserProfileDto> {
    const validStartDay = assertValidFinancialMonthStartDay(
      input.financialMonthStartDay,
    );

    const existing = await this.userRepository.findById(input.userId);
    if (!existing) {
      throw new NotFoundError("User account not found.", {
        userId: input.userId,
      });
    }

    const updated = await this.userRepository.updateFinancialMonthStartDay(
      existing.id,
      validStartDay,
      this.clock.now(),
    );

    return toUserProfileDto(updated, this.demoEmail);
  }
}
