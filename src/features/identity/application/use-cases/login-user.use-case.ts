import { UnauthorizedError, ValidationError } from "@/shared/domain";
import { Email } from "@/features/identity/domain";
import type {
  AuthenticatedUserDto,
  LoginUserInput,
} from "../dtos/auth.dto";
import type { AuthServicePort } from "../ports/auth-service.port";

export class LoginUserUseCase {
  constructor(private readonly authService: AuthServicePort) {}

  async execute(input: LoginUserInput): Promise<AuthenticatedUserDto> {
    const fieldErrors: Record<string, string> = {};

    let email: Email | null = null;
    try {
      email = Email.create(input.email);
    } catch (error) {
      if (error instanceof ValidationError) {
        fieldErrors.email = error.fieldErrors?.email ?? error.message;
      } else {
        throw error;
      }
    }

    const password = typeof input.password === "string" ? input.password : "";
    if (password.length === 0) {
      fieldErrors.password = "Password is required.";
    }

    if (Object.keys(fieldErrors).length > 0 || !email) {
      throw new ValidationError("Please correct the highlighted fields.", fieldErrors);
    }

    try {
      const { user } = await this.authService.signInWithEmailPassword({
        email: email.value,
        password,
      });

      return {
        id: user.id,
        name: user.name,
        email: user.email.value,
        currency: user.currency.code,
      };
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw error;
      }
      throw new UnauthorizedError("Invalid email or password.");
    }
  }
}
