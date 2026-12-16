import type { AuthServicePort } from "../ports/auth-service.port";

export class LogoutUserUseCase {
  constructor(private readonly authService: AuthServicePort) {}

  async execute(): Promise<void> {
    await this.authService.signOut();
  }
}
