import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../apps/backend/src/app.js";

async function signedInAdmin() {
  const agent = request.agent(createApp());
  await agent.post("/api/auth/login").send({ username: "admin", password: "admin" }).expect(200);
  return agent;
}

describe("User API", () => {
  it("rejects unauthenticated user requests", async () => {
    await request(createApp()).get("/api/users").expect(401);
  });

  it("returns users to the administrator", async () => {
    const agent = await signedInAdmin();
    const response = await agent.get("/api/users").expect(200);

    expect(response.body).toHaveLength(7);
    expect(response.body[0]).toMatchObject({ displayName: "Alice Romano", department: "Engineering" });
  });

  it("returns a user profile to the administrator", async () => {
    const agent = await signedInAdmin();
    const response = await agent.get("/api/users/usr-002").expect(200);

    expect(response.body).toEqual({
      id: "usr-002",
      displayName: "Marco Bianchi",
      email: "marco.bianchi@example.test",
      department: "Finance",
      jobTitle: "Financial Analyst",
      status: "ACTIVE"
    });
  });

  it("supports profile updates", async () => {
    const agent = await signedInAdmin();
    const response = await agent
      .patch("/api/users/usr-001/profile")
      .send({
        displayName: "Alice Updated",
        email: "alice.updated@example.test",
        department: "Engineering",
        jobTitle: "Staff Engineer"
      })
      .expect(200);

    expect(response.body.displayName).toBe("Alice Updated");
    expect(response.body.status).toBe("ACTIVE");
  });

  it("rejects invalid profile updates", async () => {
    const agent = await signedInAdmin();
    const response = await agent
      .patch("/api/users/usr-001/profile")
      .send({ displayName: "", email: "not-an-email", department: "Engineering", jobTitle: "Engineer" })
      .expect(400);

    expect(response.body.code).toBe("INVALID_INPUT");
  });

  it("returns 404 for an unknown user", async () => {
    const agent = await signedInAdmin();
    await agent.get("/api/users/usr-999").expect(404);
  });
});
