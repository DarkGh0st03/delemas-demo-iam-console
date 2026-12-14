import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../apps/backend/src/app.js";

const ORDINARY_USERS = [
  ["alice", "romano", "usr-001", "Alice Romano"],
  ["marco", "bianchi", "usr-002", "Marco Bianchi"],
  ["sara", "conti", "usr-003", "Sara Conti"],
  ["luca", "ferrari", "usr-004", "Luca Ferrari"],
  ["giulia", "esposito", "usr-005", "Giulia Esposito"],
  ["davide", "ricci", "usr-006", "Davide Ricci"],
  ["elena", "moretti", "usr-007", "Elena Moretti"]
] as const;

async function signIn(username: string, password: string, app = createApp()) {
  const agent = request.agent(app);
  const response = await agent.post("/api/auth/login").send({ username, password });
  return { agent, response };
}

describe("Authentication API", () => {
  it("signs in the administrator with an HttpOnly session cookie", async () => {
    const { agent, response } = await signIn("admin", "admin");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      accountId: "adm-001",
      username: "admin",
      displayName: "IAM Administrator",
      role: "ADMIN"
    });
    const cookie = String(response.headers["set-cookie"]);
    expect(cookie).toMatch(/^iam_session=[A-Za-z0-9_-]{43};/);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Strict");

    const session = await agent.get("/api/auth/session").expect(200);
    expect(session.body.role).toBe("ADMIN");
  });

  it.each(ORDINARY_USERS)("signs in the ordinary user %s", async (username, password, id, name) => {
    const { agent, response } = await signIn(username, password);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ accountId: id, username, displayName: name, role: "USER" });
    await agent.get("/api/auth/session").expect(200);
  });

  it.each([
    ["wrong password", { username: "alice", password: "wrong" }],
    ["password of another user", { username: "alice", password: "bianchi" }],
    ["unknown username", { username: "nobody", password: "romano" }],
    ["empty password", { username: "alice", password: "" }],
    ["missing fields", {}],
    ["password with different case", { username: "admin", password: "ADMIN" }]
  ])("rejects invalid credentials: %s", async (_case, body) => {
    const agent = request.agent(createApp());
    const response = await agent.post("/api/auth/login").send(body).expect(401);

    expect(response.body).toEqual({
      code: "INVALID_CREDENTIALS",
      message: "Invalid username or password."
    });
    expect(response.headers["set-cookie"]).toBeUndefined();
    await agent.get("/api/auth/session").expect(401);
    await agent.get("/api/me").expect(401);
  });

  it("accepts the username regardless of surrounding spaces and letter case", async () => {
    const { response } = await signIn("  Alice ", "romano");
    expect(response.status).toBe(200);
    expect(response.body.username).toBe("alice");
  });

  it("rejects unauthenticated administrative requests", async () => {
    const app = createApp();
    await request(app).get("/api/users").expect(401);
    await request(app).get("/api/users/usr-001").expect(401);
    await request(app)
      .patch("/api/users/usr-001/profile")
      .send({ displayName: "X", email: "x@example.test", department: "X", jobTitle: "X" })
      .expect(401);
  });

  it("does not accept a caller-provided role header as authentication", async () => {
    const app = createApp();
    await request(app).get("/api/users").set("x-demo-role", "admin").expect(401);
    await request(app).get("/api/users").set("x-demo-role", "ADMIN").expect(401);
  });

  it("rejects an unknown or forged session token", async () => {
    await request(createApp()).get("/api/users").set("Cookie", "iam_session=forged-token").expect(401);
  });

  it("rejects administrative requests made by ordinary users", async () => {
    const { agent } = await signIn("marco", "bianchi");

    const list = await agent.get("/api/users").expect(403);
    expect(list.body.code).toBe("FORBIDDEN");
    await agent.get("/api/users/usr-001").expect(403);
    await agent.get("/api/users/usr-002").expect(403);
    await agent
      .patch("/api/users/usr-002/profile")
      .send({ displayName: "Marco", email: "marco@example.test", department: "Finance", jobTitle: "Analyst" })
      .expect(403);
  });

  it("returns the signed-in user's own profile without credentials", async () => {
    const { agent } = await signIn("sara", "conti");
    const response = await agent.get("/api/me").expect(200);

    expect(response.body).toEqual({
      id: "usr-003",
      username: "sara",
      role: "USER",
      displayName: "Sara Conti",
      email: "sara.conti@example.test",
      department: "Human Resources",
      jobTitle: "HR Specialist",
      status: "ACTIVE"
    });
    expect(JSON.stringify(response.body)).not.toMatch(/password|verifier|scrypt/i);
  });

  it("does not let an ordinary user read another user's information", async () => {
    const { agent } = await signIn("sara", "conti");

    await agent.get("/api/users/usr-001").expect(403);
    const me = await agent.get("/api/me").query({ id: "usr-001" }).expect(200);
    expect(me.body.id).toBe("usr-003");
    await agent.get("/api/me/usr-001").expect(404);
  });

  it("ends the session on logout", async () => {
    const app = createApp();
    const { agent, response } = await signIn("luca", "ferrari", app);
    const cookie = String(response.headers["set-cookie"]).split(";")[0]!;
    await agent.get("/api/me").expect(200);

    const logout = await agent.post("/api/auth/logout").expect(204);
    expect(String(logout.headers["set-cookie"])).toMatch(/^iam_session=;.*Max-Age=0/);

    await agent.get("/api/me").expect(401);
    await agent.get("/api/auth/session").expect(401);
    // The old token is no longer valid, even if a client keeps sending it.
    await request(app).get("/api/me").set("Cookie", cookie).expect(401);
  });

  it("keeps sessions of different accounts separate", async () => {
    const app = createApp();
    const admin = await signIn("admin", "admin", app);
    const user = await signIn("elena", "moretti", app);

    await admin.agent.get("/api/users").expect(200);
    await user.agent.get("/api/users").expect(403);
    expect((await user.agent.get("/api/me").expect(200)).body.username).toBe("elena");
    expect((await admin.agent.get("/api/me").expect(200)).body.username).toBe("admin");
  });

  it("uses the same account data for administration and authentication", async () => {
    const app = createApp();
    const admin = await signIn("admin", "admin", app);
    await admin.agent
      .patch("/api/users/usr-006/profile")
      .send({
        displayName: "Davide Ricci",
        email: "davide.ricci@example.test",
        department: "Finance",
        jobTitle: "Senior Accountant"
      })
      .expect(200);

    const user = await signIn("davide", "ricci", app);
    const me = await user.agent.get("/api/me").expect(200);
    expect(me.body.jobTitle).toBe("Senior Accountant");
  });
});
