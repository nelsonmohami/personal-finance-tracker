import { Currency } from "@/shared/domain";
import type { UnitOfWork, UserSeederPort } from "@/shared/application/ports";
import { Email, type UserRepository } from "@/features/identity/domain";
import type { AuthenticatedUserDto } from "../dtos/auth.dto";
import type { AuthServicePort } from "../ports/auth-service.port";

export interface DemoAccountConfig {
  readonly name: string;
  readonly email: string;
  readonly password: string;
}

export class LoginDemoUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly authService: AuthServicePort,
    private readonly userSeeder: UserSeederPort,
    private readonly unitOfWork: UnitOfWork,
    private readonly demoConfig: DemoAccountConfig,
  ) {}

  async execute(): Promise<AuthenticatedUserDto> {
    const demoEmail = Email.create(this.demoConfig.email);
    const existing = await this.userRepository.findByEmail(demoEmail);

    const { user } = existing
      ? await this.authService.signInWithEmailPassword({
          email: demoEmail.value,
          password: this.demoConfig.password,
        })
      : await this.authService.ensureDemoAccount({
          name: this.demoConfig.name,
          email: demoEmail.value,
          password: this.demoConfig.password,
          currency: Currency.default().code,
        });

    await this.unitOfWork.execute(async (tx) => {
      await this.userSeeder.seedStarterData(user.id, tx);
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email.value,
      currency: user.currency.code,
    };
  }
}
