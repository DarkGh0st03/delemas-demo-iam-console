import { describe, expect, it } from "vitest";
import {
  hashPassword,
  InMemorySessionStore,
  UNUSED_PASSWORD_VERIFIER,
  verifyPassword
} from "@iam/security";
import { InMemoryUserRepository } from "../../apps/backend/src/users/user.repository.js";

describe("Password verifiers", () => {
  it("verify the right password only", () => {
    const verifier = hashPassword("romano");
    expect(verifier).toMatch(/^scrypt\$16384\$8\$1\$/);
    expect(verifier).not.toContain("romano");
    expect(verifyPassword("romano", verifier)).toBe(true);
    expect(verifyPassword("Romano", verifier)).toBe(false);
    expect(verifyPassword("", verifier)).toBe(false);
  });

  it("use a fresh salt for every verifier", () => {
    expect(hashPassword("admin")).not.toBe(hashPassword("admin"));
  });

  it("reject malformed verifiers and the unused verifier", () => {
    expect(verifyPassword("admin", "admin")).toBe(false);
    expect(verifyPassword("admin", "scrypt$x$8$1$AA$AA")).toBe(false);
    expect(verifyPassword("admin", UNUSED_PASSWORD_VERIFIER)).toBe(false);
  });

  it("are the only form in which the seeded accounts keep passwords", () => {
    const accounts = new InMemoryUserRepository().findAll();
    expect(accounts).toHaveLength(8);
    for (const account of accounts) {
      expect(account.passwordVerifier).toMatch(/^scrypt\$/);
      expect(account.username).toBe(account.username.toLowerCase());
    }
  });
});

describe("InMemorySessionStore", () => {
  it("creates unguessable tokens and resolves them", () => {
    const store = new InMemorySessionStore();
    const first = store.create("usr-001");
    const second = store.create("usr-001");
    expect(first).not.toBe(second);
    expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(store.get(first)?.subject).toBe("usr-001");
    expect(store.get("unknown")).toBeUndefined();
  });

  it("expires sessions after their lifetime", () => {
    let now = 1_000;
    const store = new InMemorySessionStore(60_000, () => now);
    const token = store.create("usr-002");
    now += 59_999;
    expect(store.get(token)?.subject).toBe("usr-002");
    now += 1;
    expect(store.get(token)).toBeUndefined();
  });

  it("destroys a session", () => {
    const store = new InMemorySessionStore();
    const token = store.create("usr-003");
    store.destroy(token);
    expect(store.get(token)).toBeUndefined();
  });
});
