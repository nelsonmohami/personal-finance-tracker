import {
  ConflictError,
  Currency,
  Money,
  ValidationError,
} from "@/shared/domain";
import type { UnitOfWork, UserSeederPort } from "@/shared/application/ports";
import { Email, type UserRepository } from "@/features/identity/domain";
import type {
  AuthenticatedUserDto,
  RegisterUserInput,
} from "../dtos/auth.dto";
import type { AuthServicePort } from "../ports/auth-service.port";

const MIN_PASSWORD_LENGTH = 8;

export class RegisterUserUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly authService: AuthServicePort,
    private readonly userSeeder: UserSeederPort,
    private readonly unitOfWork: UnitOfWork,
  ) {}

  async execute(input: RegisterUserInput): Promise<AuthenticatedUserDto> {
    const fieldErrors: Record<string, string> = {};

    const trimmedName = typeof input.name === "string" ? input.name.trim() : "";
    if (trimmedName.length === 0) {
      fieldErrors.name = "Name is required.";
    }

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
    if (password.length < MIN_PASSWORD_LENGTH) {
      fieldErrors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }

    let currency: Currency = Currency.default();
    if (input.currency !== undefined && input.currency !== "") {
      try {
        currency = Currency.fromCode(input.currency);
      } catch (error) {
        if (error instanceof ValidationError) {
          fieldErrors.currency =
            error.fieldErrors?.currency ?? error.message;
        } else {
          throw error;
        }
      }
    }

    const includeSampleData = input.includeSampleData === true;
    let startingBalanceCents = 0;
    if (
      !includeSampleData &&
      input.startingBalanceDecimal !== undefined &&
      String(input.startingBalanceDecimal).trim() !== ""
    ) {
      try {
        const parsedBalance = Money.fromDecimal(input.startingBalanceDecimal);
        if (parsedBalance.isNegative()) {
          fieldErrors.startingBalance = "Starting balance must be 0 or greater.";
        } else {
          startingBalanceCents = parsedBalance.cents;
        }
      } catch (error) {
        if (error instanceof ValidationError) {
          fieldErrors.startingBalance =
            "Enter a valid non-negative amount with up to 2 decimal places.";
        } else {
          throw error;
        }
      }
    }

    if (Object.keys(fieldErrors).length > 0 || !email) {
      throw new ValidationError("Please correct the highlighted fields.", fieldErrors);
    }

    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError("An account with this email already exists.");
    }

    const { user } = await this.authService.registerWithEmailPassword({
      name: trimmedName,
      email: email.value,
      password,
      currency: currency.code,
    });

    try {
      await this.unitOfWork.execute(async (tx) => {
        if (includeSampleData) {
          await this.userSeeder.seedStarterData(user.id, tx);
        } else {
          await this.userSeeder.initializeEmptyAccount(
            user.id,
            startingBalanceCents,
            tx,
          );
        }
      });
    } catch (seedError) {
      try {
        await this.authService.signOut();
      } catch {
        // Best-effort session cleanup before deleting partially provisioned user
      }
      await this.userRepository.deleteById(user.id);
      throw seedError;
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email.value,
      currency: user.currency.code,
    };
  }
}
