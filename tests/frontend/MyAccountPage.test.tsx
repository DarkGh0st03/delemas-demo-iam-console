import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RequireRole, SessionProvider } from "../../apps/frontend/src/auth/session.js";
import { MyAccountPage } from "../../apps/frontend/src/pages/MyAccountPage.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

function jsonResponse(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

const ALICE_SESSION = { accountId: "usr-001", username: "alice", displayName: "Alice Romano", role: "USER" };
const ALICE_PROFILE = {
  id: "usr-001",
  username: "alice",
  role: "USER",
  displayName: "Alice Romano",
  email: "alice.romano@example.test",
  department: "Engineering",
  jobTitle: "Software Engineer",
  status: "ACTIVE"
};

function renderAt(path: string, routes: Record<string, unknown>) {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const body = routes[url];
    return body === undefined
      ? jsonResponse(401, { code: "AUTH_REQUIRED", message: "Sign in to use this API." })
      : jsonResponse(200, body);
  }));
  render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider>
        <Routes>
          <Route path="/login" element={<h1>Sign in</h1>} />
          <Route path="/" element={<RequireRole role="ADMIN"><h1>Users</h1></RequireRole>} />
          <Route path="/me" element={<RequireRole role="USER"><MyAccountPage /></RequireRole>} />
        </Routes>
      </SessionProvider>
    </MemoryRouter>
  );
}

describe("MyAccountPage", () => {
  it("shows the signed-in user's own account", async () => {
    renderAt("/me", { "/api/auth/session": ALICE_SESSION, "/api/me": ALICE_PROFILE });

    expect(await screen.findByRole("heading", { name: "Welcome, Alice" })).toBeInTheDocument();
    expect(screen.getByText("Alice Romano")).toBeInTheDocument();
    expect(screen.getByText("alice")).toBeInTheDocument();
    expect(screen.getByText("alice.romano@example.test")).toBeInTheDocument();
    expect(screen.getAllByText("Engineering").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Software Engineer").length).toBeGreaterThan(0);
    expect(screen.getByText("ACTIVE")).toBeInTheDocument();
  });

  it("sends a visitor without a session to the login page", async () => {
    renderAt("/me", {});
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });

  it("keeps an ordinary user out of the administration interface", async () => {
    renderAt("/", { "/api/auth/session": ALICE_SESSION, "/api/me": ALICE_PROFILE });
    expect(await screen.findByRole("heading", { name: "Welcome, Alice" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Users" })).not.toBeInTheDocument();
  });
});
