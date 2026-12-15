import { UnauthorizedError } from "@/shared/domain";
import type {
  AuthSession,
  SessionServicePort,
} from "@/features/identity/application";

export class FakeSessionService implements SessionServicePort {
  private session: AuthSession | null;

  constructor(initialSession: AuthSession | null = null) {
    this.session = initialSession;
  }

  setSession(session: AuthSession | null): void {
    this.session = session;
  }

  async getCurrentSession(): Promise<AuthSession | null> {
    return this.session;
  }

  async requireSession(): Promise<AuthSession> {
    if (!this.session) {
      throw new UnauthorizedError("Authentication required.");
    }
    return this.session;
  }
}
