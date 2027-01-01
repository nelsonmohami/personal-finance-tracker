import { headers } from "next/headers";
import { APIError } from "better-auth";
import {
  ConflictError,
  Currency,
  DEFAULT_FINANCIAL_MONTH_START_DAY,
  UnauthorizedError,
  ValidationError,
} from "@/shared/domain";
import { Email, User } from "@/features/identity/domain";
import type {
  AuthServicePort,
  AuthServiceResult,
  AuthSession,
  ChangeAuthPasswordInput,
  RegisterAuthAccountInput,
  SessionServicePort,
  SignInAuthAccountInput,
} from "@/features/identity/application";
import type { BetterAuthInstance } from "./better-auth.config";

function toDomainUser(rawUser: {
  id: string;
  name: string;
  email: string;
  currency?: string | null;
  financialMonthStartDay?: number | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}): User {
  const createdAt =
    rawUser.createdAt instanceof Date
      ? rawUser.createdAt
      : rawUser.createdAt
        ? new Date(rawUser.createdAt)
        : new Date();
  const updatedAt =
    rawUser.updatedAt instanceof Date
      ? rawUser.updatedAt
      : rawUser.updatedAt
        ? new Date(rawUser.updatedAt)
        : createdAt;

  return User.reconstitute({
    id: rawUser.id,
    name: rawUser.name,
    email: Email.create(rawUser.email),
    currency: rawUser.currency
      ? Currency.fromCode(rawUser.currency)
      : Currency.default(),
    financialMonthStartDay:
      rawUser.financialMonthStartDay ?? DEFAULT_FINANCIAL_MONTH_START_DAY,
    createdAt,
    updatedAt,
  });
}

function mapSignUpError(error: unknown): never {
  if (error instanceof APIError) {
    const code = (error.body as { code?: string } | undefined)?.code;
    if (error.statusCode === 422 || code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" || code === "USER_ALREADY_EXISTS") {
      throw new ConflictError("An account with this email already exists.");
    }
    if (error.statusCode === 400) {
      throw new ValidationError(error.message || "Invalid registration details.");
    }
  }
  throw error;
}

export class BetterAuthAdapter implements AuthServicePort, SessionServicePort {
  constructor(private readonly auth: BetterAuthInstance) {}

  async registerWithEmailPassword(
    input: RegisterAuthAccountInput,
  ): Promise<AuthServiceResult> {
    try {
      const result = await this.auth.api.signUpEmail({
        body: {
          name: input.name,
          email: input.email,
          password: input.password,
          currency: input.currency,
        },
        headers: await headers(),
      });

      return { user: toDomainUser(result.user) };
    } catch (error) {
      mapSignUpError(error);
    }
  }

  async signInWithEmailPassword(
    input: SignInAuthAccountInput,
  ): Promise<AuthServiceResult> {
    try {
      const result = await this.auth.api.signInEmail({
        body: {
          email: input.email,
          password: input.password,
        },
        headers: await headers(),
      });

      return { user: toDomainUser(result.user) };
    } catch (error) {
      if (error instanceof APIError) {
        throw new UnauthorizedError("Invalid email or password.");
      }
      throw error;
    }
  }

  async ensureDemoAccount(
    input: RegisterAuthAccountInput,
  ): Promise<AuthServiceResult> {
    try {
      return await this.registerWithEmailPassword(input);
    } catch (error) {
      if (error instanceof ConflictError) {
        return this.signInWithEmailPassword({
          email: input.email,
          password: input.password,
        });
      }
      throw error;
    }
  }

  async changePassword(input: ChangeAuthPasswordInput): Promise<void> {
    try {
      await this.auth.api.changePassword({
        body: {
          currentPassword: input.currentPassword,
          newPassword: input.newPassword,
          revokeOtherSessions: input.revokeOtherSessions ?? true,
        },
        headers: await headers(),
      });
    } catch (error) {
      if (error instanceof APIError) {
        const code = (error.body as { code?: string } | undefined)?.code;
        if (
          error.statusCode === 400 ||
          error.statusCode === 401 ||
          code === "INVALID_PASSWORD"
        ) {
          throw new ValidationError("Current password is incorrect.", {
            currentPassword: "Current password is incorrect.",
          });
        }
      }
      throw error;
    }
  }

  async signOut(): Promise<void> {
    await this.auth.api.signOut({
      headers: await headers(),
    });
  }

  async getCurrentSession(): Promise<AuthSession | null> {
    const sessionData = await this.auth.api.getSession({
      headers: await headers(),
      query: { disableCookieCache: true },
    });

    if (!sessionData?.user) {
      return null;
    }

    const currency = sessionData.user.currency
      ? Currency.fromCode(sessionData.user.currency)
      : Currency.default();

    return {
      userId: sessionData.user.id,
      name: sessionData.user.name,
      email: Email.create(sessionData.user.email).value,
      image: sessionData.user.image ?? null,
      currency: currency.code,
      financialMonthStartDay:
        typeof sessionData.user.financialMonthStartDay === "number"
          ? sessionData.user.financialMonthStartDay
          : DEFAULT_FINANCIAL_MONTH_START_DAY,
    };
  }

  async requireSession(): Promise<AuthSession> {
    const session = await this.getCurrentSession();
    if (!session) {
      throw new UnauthorizedError("Authentication required.");
    }
    return session;
  }
}
