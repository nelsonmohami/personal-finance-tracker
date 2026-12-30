import { NotFoundError, ValidationError } from "@/shared/domain";
import type { UnitOfWork, UserSeederPort } from "@/shared/application/ports";
import type { UserRepository } from "@/features/identity/domain";

export interface ResetAccountDataInput {
  readonly userId: string;
}

export class ResetAccountDataUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly userSeeder: UserSeederPort,
    private readonly unitOfWork: UnitOfWork,
    private readonly demoEmail: string,
  ) {}

  async execute(input: ResetAccountDataInput): Promise<void> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new NotFoundError("User account not found.", {
        userId: input.userId,
      });
    }

    if (user.email.value.toLowerCase() === this.demoEmail.toLowerCase()) {
      throw new ValidationError(
        "Resetting financial data is disabled for the shared demo account.",
      );
    }

    await this.unitOfWork.execute(async (tx) => {
      await this.userSeeder.resetAccountData(user.id, tx);
    });
  }
}
