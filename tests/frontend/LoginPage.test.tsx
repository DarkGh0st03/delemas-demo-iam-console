import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SessionProvider } from "../../apps/frontend/src/auth/session.js";
import { LoginPage } from "../../apps/frontend/src/pages/LoginPage.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

function jsonResponse(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

/** fetch stub: no session at first, then the given answer to the sign-in. */
function stubFetch(loginStatus: number, loginBody: unknown) {
  const fetchMock = vi.fn(async (url: string) => {
    if (url === "/api/auth/session") {
      return jsonResponse(401, { code: "AUTH_REQUIRED", message: "Sign in to use this API." });
    }
    if (url === "/api/auth/login") return jsonResponse(loginStatus, loginBody);
    throw new Error(`Unexpected request ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderLogin() {
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <SessionProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<h1>Administration home</h1>} />
          <Route path="/me" element={<h1>Personal home</h1>} />
        </Routes>
      </SessionProvider>
    </MemoryRouter>
  );
}

async function submit(username: string, password: string) {
  fireEvent.change(await screen.findByLabelText("Username"), { target: { value: username } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("LoginPage", () => {
  it("shows the sign-in form", async () => {
    stubFetch(401, {});
    renderLogin();

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByLabelText("Username")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
  });

  it("sends the credentials and opens the administration interface for an administrator", async () => {
    const fetchMock = stubFetch(200, { accountId: "adm-001", username: "admin", displayName: "IAM Administrator", role: "ADMIN" });
    renderLogin();
    await submit("admin", "admin");

    expect(await screen.findByRole("heading", { name: "Administration home" })).toBeInTheDocument();
    const [, init] = fetchMock.mock.calls.find(([url]) => url === "/api/auth/login")!;
    expect(JSON.parse(String((init as RequestInit).body))).toEqual({ username: "admin", password: "admin" });
  });

  it("opens the personal page for an ordinary user", async () => {
    stubFetch(200, { accountId: "usr-001", username: "alice", displayName: "Alice Romano", role: "USER" });
    renderLogin();
    await submit("alice", "romano");

    expect(await screen.findByRole("heading", { name: "Personal home" })).toBeInTheDocument();
  });

  it("shows an error and stays on the page for invalid credentials", async () => {
    stubFetch(401, { code: "INVALID_CREDENTIALS", message: "Invalid username or password." });
    renderLogin();
    await submit("alice", "wrong");

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid username or password.");
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Password")).toHaveValue(""));
  });
});
