import {
  ConflictError,
  Currency,
  UnauthorizedError,
  ValidationError,
} from "@/shared/domain";
import type { Clock } from "@/shared/application/ports";
import { Email, User } from "@/features/identity/domain";
import type {
  AuthServicePort,
  AuthServiceResult,
  ChangeAuthPasswordInput,
  RegisterAuthAccountInput,
  SignInAuthAccountInput,
} from "@/features/identity/application";
import type { InMemoryUserRepository } from "./in-memory-user.repository";

export class FakeAuthService implements AuthServicePort {
  private readonly passwordsByEmail = new Map<string, string>();
  private nextId = 1;
  private _currentUserId: string | null = null;
  private _signOutCalls = 0;

  constructor(
    private readonly userRepository: InMemoryUserRepository,
    private readonly clock: Clock,
  ) {}

  get currentUserId(): string | null {
    return this._currentUserId;
  }

  get signOutCalls(): number {
    return this._signOutCalls;
  }

  async registerWithEmailPassword(
    input: RegisterAuthAccountInput,
  ): Promise<AuthServiceResult> {
    const email = Email.create(input.email);
    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError("An account with this email already exists.");
    }

    const now = this.clock.now();
    const user = User.create({
      id: `user-${this.nextId++}`,
      name: input.name,
      email,
      currency: Currency.fromCode(input.currency),
      createdAt: now,
      updatedAt: now,
    });

    this.userRepository.seed(user);
    this.passwordsByEmail.set(email.value, input.password);
    this._currentUserId = user.id;
    return { user };
  }

  async signInWithEmailPassword(
    input: SignInAuthAccountInput,
  ): Promise<AuthServiceResult> {
    const email = Email.create(input.email);
    const user = await this.userRepository.findByEmail(email);
    const storedPassword = this.passwordsByEmail.get(email.value);

    if (!user || storedPassword !== input.password) {
      throw new UnauthorizedError("Invalid email or password.");
    }

    this._currentUserId = user.id;
    return { user };
  }

  async ensureDemoAccount(
    input: RegisterAuthAccountInput,
  ): Promise<AuthServiceResult> {
    const email = Email.create(input.email);
    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      return this.signInWithEmailPassword({
        email: email.value,
        password: input.password,
      });
    }
    return this.registerWithEmailPassword(input);
  }

  async changePassword(input: ChangeAuthPasswordInput): Promise<void> {
    if (!this._currentUserId) {
      throw new UnauthorizedError("Authentication required.");
    }
    const user = await this.userRepository.findById(this._currentUserId);
    if (!user) {
      throw new UnauthorizedError("Authentication required.");
    }
    const storedPassword = this.passwordsByEmail.get(user.email.value);
    if (storedPassword !== input.currentPassword) {
      throw new ValidationError("Current password is incorrect.", {
        currentPassword: "Current password is incorrect.",
      });
    }
    this.passwordsByEmail.set(user.email.value, input.newPassword);
  }

  async signOut(): Promise<void> {
    this._signOutCalls += 1;
    this._currentUserId = null;
  }
}
