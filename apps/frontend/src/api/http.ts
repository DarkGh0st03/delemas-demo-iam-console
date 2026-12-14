import type { ApiError } from "@iam/shared";

/** An API error with its HTTP status and error code. */
export class ApiRequestError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
    this.name = "ApiRequestError";
  }
}

/**
 * Calls the backend. The session cookie is sent by the browser (same origin);
 * the frontend never states who the caller is.
 */
export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, { credentials: "same-origin", ...init });
  if (!response.ok) {
    let error: Partial<ApiError> = {};
    try {
      error = (await response.json()) as ApiError;
    } catch {
      // Not a JSON error body.
    }
    throw new ApiRequestError(error.message ?? `Request failed with ${response.status}`,
      response.status, error.code);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function jsonBody(body: unknown): RequestInit {
  return { headers: { "content-type": "application/json" }, body: JSON.stringify(body) };
}
