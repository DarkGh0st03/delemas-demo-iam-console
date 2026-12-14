import type { AccountProfile, LoginRequest, SessionInfo } from "@iam/shared";
import { ApiRequestError, apiRequest, jsonBody } from "./http.js";

export async function login(credentials: LoginRequest): Promise<SessionInfo> {
  return apiRequest<SessionInfo>("/api/auth/login", { method: "POST", ...jsonBody(credentials) });
}

export async function logout(): Promise<void> {
  await apiRequest<void>("/api/auth/logout", { method: "POST" });
}

/** The current session, or undefined when nobody is signed in. */
export async function getSession(): Promise<SessionInfo | undefined> {
  try {
    return await apiRequest<SessionInfo>("/api/auth/session");
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) return undefined;
    throw error;
  }
}

export async function getMyAccount(): Promise<AccountProfile> {
  return apiRequest<AccountProfile>("/api/me");
}
