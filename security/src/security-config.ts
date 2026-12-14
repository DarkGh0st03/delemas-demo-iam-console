/**
 * Security configuration of the IAM Console.
 *
 * The values are meant for a local proof of concept served over plain HTTP:
 * the session cookie is HttpOnly and SameSite=Strict, but not Secure.
 */
export const SECURITY_CONFIG = {
  /** Role of the accounts allowed to use the administration API. */
  adminRole: "ADMIN",
  session: {
    cookieName: "iam_session",
    /** Absolute lifetime of a session, in milliseconds (8 hours). */
    ttlMs: 8 * 60 * 60 * 1000,
    /** Random bytes of a session token (encoded as base64url). */
    tokenBytes: 32
  },
  password: {
    /** scrypt cost parameters of the password verifiers. */
    cost: 16384,
    blockSize: 8,
    parallelization: 1,
    keyLength: 32,
    saltBytes: 16
  }
} as const;
