import type { AuthenticatedPrincipal } from "@iam/security";
import { UNUSED_PASSWORD_VERIFIER, verifyPassword } from "@iam/security";
import type { AccountProfile, SessionInfo } from "@iam/shared";
import type { UserEntity } from "../users/user.model.js";
import { InMemoryUserRepository } from "../users/user.repository.js";
import { toUserDetails } from "../users/user.service.js";

/** Raised for any failed sign-in; the message does not say which part was wrong. */
export class InvalidCredentialsError extends Error {
  constructor() {
    super("Invalid username or password.");
    this.name = "InvalidCredentialsError";
  }
}

/**
 * Application side of authentication: checks credentials against the user
 * repository and decides which accounts may hold a session. The security
 * package only manages sessions and cookies; every rule about accounts lives
 * here, on the same repository that the administration API uses.
 */
export class AuthService {
  constructor(private readonly repository: InMemoryUserRepository) {}

  /** Verifies a username and password; returns the account to sign in. */
  authenticate(username: string, password: string): UserEntity {
    const account = this.repository.findByUsername(username);
    const verified = verifyPassword(password, account?.passwordVerifier ?? UNUSED_PASSWORD_VERIFIER);
    if (!account || !verified) {
      throw new InvalidCredentialsError();
    }
    return account;
  }

  /** The principal of a session, from the current account data; undefined ends the session. */
  resolvePrincipal(accountId: string): AuthenticatedPrincipal | undefined {
    const account = this.repository.findById(accountId);
    if (!account) return undefined;
    return { accountId: account.id, username: account.username, role: account.role };
  }

  sessionInfo(accountId: string): SessionInfo | undefined {
    const account = this.repository.findById(accountId);
    if (!account) return undefined;
    return {
      accountId: account.id,
      username: account.username,
      displayName: account.displayName,
      role: account.role
    };
  }

  /** The profile of the signed-in account: only its own data. */
  profile(accountId: string): AccountProfile | undefined {
    const account = this.repository.findById(accountId);
    if (!account) return undefined;
    return { ...toUserDetails(account), username: account.username, role: account.role };
  }
}
