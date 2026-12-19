import { NotFoundError, ValidationError } from "@/shared/domain";
import type { Clock } from "@/shared/application/ports";
import type { UserRepository } from "@/features/identity/domain";
import {
  ALLOWED_AVATAR_VALUES,
  type UpdateProfileInput,
  type UserProfileDto,
} from "../dtos/profile.dto";
import { toUserProfileDto } from "./get-user-profile.use-case";

export class UpdateProfileUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly clock: Clock,
    private readonly demoEmail: string,
  ) {}

  async execute(input: UpdateProfileInput): Promise<UserProfileDto> {
    const existing = await this.userRepository.findById(input.userId);
    if (!existing) {
      throw new NotFoundError("User account not found.", {
        userId: input.userId,
      });
    }

    const normalizedImage =
      input.image && input.image.trim().length > 0 ? input.image.trim() : null;
    if (normalizedImage !== null && !ALLOWED_AVATAR_VALUES.has(normalizedImage)) {
      throw new ValidationError("Please select a valid avatar preset.", {
        image: "Please select a valid avatar preset.",
      });
    }

    const now = this.clock.now();
    existing.rename(input.name, now);
    existing.changeImage(normalizedImage, now);

    const updated = await this.userRepository.updateProfile(
      existing.id,
      { name: existing.name, image: existing.image },
      now,
    );

    return toUserProfileDto(updated, this.demoEmail);
  }
}
