import type { AuthSession } from "../dtos/auth.dto";

export interface SessionServicePort {
  getCurrentSession(): Promise<AuthSession | null>;
  requireSession(): Promise<AuthSession>;
}
