import { describe, expect, it } from "vitest";
import { InMemoryUserRepository } from "../../apps/backend/src/users/user.repository.js";
import { UserNotFoundError, UserService } from "../../apps/backend/src/users/user.service.js";

describe("UserService", () => {
  it("lists seeded users", () => {
    const service = new UserService(new InMemoryUserRepository());
    expect(service.listUsers()).toHaveLength(7);
    expect(service.listUsers().every((user) => user.status === "ACTIVE")).toBe(true);
  });

  it("keeps the seven ordinary accounts and their profiles", () => {
    const service = new UserService(new InMemoryUserRepository());
    expect(service.listUsers().map((user) => [user.id, user.displayName, user.department])).toEqual([
      ["usr-001", "Alice Romano", "Engineering"],
      ["usr-002", "Marco Bianchi", "Finance"],
      ["usr-003", "Sara Conti", "Human Resources"],
      ["usr-004", "Luca Ferrari", "Engineering"],
      ["usr-005", "Giulia Esposito", "Marketing"],
      ["usr-006", "Davide Ricci", "Finance"],
      ["usr-007", "Elena Moretti", "Sales"]
    ]);
  });

  it("does not manage the administrator account", () => {
    const service = new UserService(new InMemoryUserRepository());
    expect(service.listUsers().some((user) => user.id === "adm-001")).toBe(false);
    expect(() => service.getUser("adm-001")).toThrow(UserNotFoundError);
    expect(() => service.updateProfile("adm-001", {
      displayName: "X", email: "x@example.test", department: "X", jobTitle: "X"
    })).toThrow(UserNotFoundError);
  });

  it("does not expose credentials or roles in user details", () => {
    const service = new UserService(new InMemoryUserRepository());
    expect(Object.keys(service.getUser("usr-001")).sort()).toEqual(
      ["department", "displayName", "email", "id", "jobTitle", "status"]);
  });

  it("updates profile information without changing status", () => {
    const service = new UserService(new InMemoryUserRepository());
    const before = service.getUser("usr-001");

    const updated = service.updateProfile("usr-001", {
      displayName: "Alice R.",
      email: "alice.r@example.test",
      department: "Platform Engineering",
      jobTitle: "Senior Software Engineer"
    });

    expect(updated.displayName).toBe("Alice R.");
    expect(updated.status).toBe(before.status);
  });
});
