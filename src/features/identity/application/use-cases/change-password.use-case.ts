import { NotFoundError, ValidationError } from "@/shared/domain";
import type { UserRepository } from "@/features/identity/domain";
import type { AuthServicePort } from "../ports/auth-service.port";
import type { ChangePasswordInput } from "../dtos/profile.dto";

const MIN_PASSWORD_LENGTH = 8;

export class ChangePasswordUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly authService: AuthServicePort,
    private readonly demoEmail: string,
  ) {}

  async execute(input: ChangePasswordInput): Promise<void> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new NotFoundError("User account not found.", {
        userId: input.userId,
      });
    }

    if (user.email.value.toLowerCase() === this.demoEmail.toLowerCase()) {
      throw new ValidationError(
        "Password changes are disabled for the shared demo account.",
        {
          currentPassword:
            "Password changes are disabled for the shared demo account.",
        },
      );
    }

    const fieldErrors: Record<string, string> = {};
    if (!input.currentPassword || input.currentPassword.length === 0) {
      fieldErrors.currentPassword = "Current password is required.";
    }
    if (!input.newPassword || input.newPassword.length < MIN_PASSWORD_LENGTH) {
      fieldErrors.newPassword = `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }
    if (input.newPassword !== input.confirmPassword) {
      fieldErrors.confirmPassword = "Passwords do not match.";
    }
    if (
      input.currentPassword.length > 0 &&
      input.newPassword === input.currentPassword
    ) {
      fieldErrors.newPassword =
        "New password must be different from your current password.";
    }

    if (Object.keys(fieldErrors).length > 0) {
      throw new ValidationError("Please correct the password fields.", fieldErrors);
    }

    await this.authService.changePassword({
      currentPassword: input.currentPassword,
      newPassword: input.newPassword,
      revokeOtherSessions: input.revokeOtherSessions ?? true,
    });
  }
}
