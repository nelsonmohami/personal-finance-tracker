import type { CurrencyCode } from "@/shared/domain";
import type { User } from "@/features/identity/domain";

export interface RegisterAuthAccountInput {
  readonly name: string;
  readonly email: string;
  readonly password: string;
  readonly currency: CurrencyCode;
}

export interface SignInAuthAccountInput {
  readonly email: string;
  readonly password: string;
}

export interface ChangeAuthPasswordInput {
  readonly currentPassword: string;
  readonly newPassword: string;
  readonly revokeOtherSessions?: boolean;
}

export interface AuthServiceResult {
  readonly user: User;
}

export interface AuthServicePort {
  registerWithEmailPassword(
    input: RegisterAuthAccountInput,
  ): Promise<AuthServiceResult>;
  signInWithEmailPassword(
    input: SignInAuthAccountInput,
  ): Promise<AuthServiceResult>;
  ensureDemoAccount(
    input: RegisterAuthAccountInput,
  ): Promise<AuthServiceResult>;
  changePassword(input: ChangeAuthPasswordInput): Promise<void>;
  signOut(): Promise<void>;
}
