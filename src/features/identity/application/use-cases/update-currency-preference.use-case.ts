import { Currency, NotFoundError } from "@/shared/domain";
import type { Clock } from "@/shared/application/ports";
import type { UserRepository } from "@/features/identity/domain";
import type {
  AuthenticatedUserDto,
  UpdateCurrencyPreferenceInput,
} from "../dtos/auth.dto";

export class UpdateCurrencyPreferenceUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly clock: Clock,
  ) {}

  async execute(
    input: UpdateCurrencyPreferenceInput,
  ): Promise<AuthenticatedUserDto> {
    const currency = Currency.fromCode(input.currency);
    const existing = await this.userRepository.findById(input.userId);
    if (!existing) {
      throw new NotFoundError("User account not found.", {
        userId: input.userId,
      });
    }

    const updated = await this.userRepository.updateCurrency(
      existing.id,
      currency,
      this.clock.now(),
    );

    return {
      id: updated.id,
      name: updated.name,
      email: updated.email.value,
      currency: updated.currency.code,
    };
  }
}
