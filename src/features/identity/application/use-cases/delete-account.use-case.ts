import { NotFoundError, ValidationError } from "@/shared/domain";
import type { UserRepository } from "@/features/identity/domain";
import type { AuthServicePort } from "../ports/auth-service.port";
import type { DeleteAccountInput } from "../dtos/profile.dto";

export class DeleteAccountUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly authService: AuthServicePort,
    private readonly demoEmail: string,
  ) {}

  async execute(input: DeleteAccountInput): Promise<void> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new NotFoundError("User account not found.", {
        userId: input.userId,
      });
    }

    if (user.email.value.toLowerCase() === this.demoEmail.toLowerCase()) {
      throw new ValidationError(
        "Account deletion is disabled for the shared demo account.",
        {
          confirmationEmail:
            "Account deletion is disabled for the shared demo account.",
        },
      );
    }

    if (
      input.confirmationEmail.trim().toLowerCase() !==
      user.email.value.toLowerCase()
    ) {
      throw new ValidationError(
        "Email does not match your account email.",
        {
          confirmationEmail: "Please type your exact account email to confirm.",
        },
      );
    }

    await this.authService.signOut().catch(() => undefined);
    await this.userRepository.deleteById(user.id);
  }
}
