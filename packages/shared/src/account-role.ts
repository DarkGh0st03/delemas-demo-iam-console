/** Roles of an account: administrators manage the ordinary user accounts. */
export type AccountRole = "ADMIN" | "USER";

export const ACCOUNT_ROLE = {
  ADMIN: "ADMIN",
  USER: "USER"
} as const satisfies Record<string, AccountRole>;
