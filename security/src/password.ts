import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { SECURITY_CONFIG } from "./security-config.js";

/**
 * Password verifiers: `scrypt$<N>$<r>$<p>$<salt>$<hash>`, with salt and hash in
 * base64url. Accounts store a verifier, never the password itself.
 */
const PREFIX = "scrypt";

function derive(password: string, salt: Buffer, cost: number, blockSize: number,
  parallelization: number, keyLength: number): Buffer {
  return scryptSync(password.normalize("NFC"), salt, keyLength, {
    N: cost,
    r: blockSize,
    p: parallelization,
    maxmem: 64 * 1024 * 1024
  });
}

/** Creates a verifier for a password, with a fresh random salt. */
export function hashPassword(password: string): string {
  const { cost, blockSize, parallelization, keyLength, saltBytes } = SECURITY_CONFIG.password;
  const salt = randomBytes(saltBytes);
  const hash = derive(password, salt, cost, blockSize, parallelization, keyLength);
  return [PREFIX, cost, blockSize, parallelization,
    salt.toString("base64url"), hash.toString("base64url")].join("$");
}

/** Checks a password against a verifier in constant time; false for a malformed verifier. */
export function verifyPassword(password: string, verifier: string): boolean {
  const parts = verifier.split("$");
  if (parts.length !== 6 || parts[0] !== PREFIX) return false;
  const [, n, r, p, saltText, hashText] = parts;
  const cost = Number(n), blockSize = Number(r), parallelization = Number(p);
  if (![cost, blockSize, parallelization].every(Number.isSafeInteger)) return false;
  const salt = Buffer.from(saltText ?? "", "base64url");
  const expected = Buffer.from(hashText ?? "", "base64url");
  if (salt.length === 0 || expected.length === 0) return false;
  try {
    const actual = derive(password, salt, cost, blockSize, parallelization, expected.length);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

/** A verifier of no account: used to spend the same time when a username is unknown. */
export const UNUSED_PASSWORD_VERIFIER =
  "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
