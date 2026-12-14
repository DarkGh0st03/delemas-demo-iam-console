import { randomBytes } from "node:crypto";
import { SECURITY_CONFIG } from "./security-config.js";

/** A server-side session: the account it belongs to and its expiry. */
export interface Session {
  /** Identifier of the authenticated account. */
  subject: string;
  createdAt: number;
  expiresAt: number;
}

/**
 * In-memory session store. Sessions are opaque random tokens kept in memory:
 * they are lost when the backend restarts, which is acceptable for the
 * local demonstration.
 */
export class InMemorySessionStore {
  private readonly sessions = new Map<string, Session>();

  constructor(
    private readonly ttlMs: number = SECURITY_CONFIG.session.ttlMs,
    private readonly now: () => number = Date.now
  ) {}

  /** Starts a session for an account and returns its token. */
  create(subject: string): string {
    const token = randomBytes(SECURITY_CONFIG.session.tokenBytes).toString("base64url");
    const createdAt = this.now();
    this.sessions.set(token, { subject, createdAt, expiresAt: createdAt + this.ttlMs });
    return token;
  }

  /** The live session of a token, or undefined (expired sessions are removed). */
  get(token: string): Session | undefined {
    const session = this.sessions.get(token);
    if (!session) return undefined;
    if (session.expiresAt <= this.now()) {
      this.sessions.delete(token);
      return undefined;
    }
    return { ...session };
  }

  /** Ends a session; unknown tokens are ignored. */
  destroy(token: string): void {
    this.sessions.delete(token);
  }
}
