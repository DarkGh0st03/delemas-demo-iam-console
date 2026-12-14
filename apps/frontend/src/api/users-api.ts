import type {
  UpdateUserProfileInput,
  UserDetails,
  UserSummary
} from "@iam/shared";
import { apiRequest, jsonBody } from "./http.js";

export async function listUsers(): Promise<UserSummary[]> {
  return apiRequest<UserSummary[]>("/api/users");
}

export async function getUser(id: string): Promise<UserDetails> {
  return apiRequest<UserDetails>(`/api/users/${encodeURIComponent(id)}`);
}

export async function updateUserProfile(
  id: string,
  input: UpdateUserProfileInput
): Promise<UserDetails> {
  return apiRequest<UserDetails>(`/api/users/${encodeURIComponent(id)}/profile`, {
    method: "PATCH",
    ...jsonBody(input)
  });
}
