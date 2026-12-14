import type { AccountRole } from "./account-role.js";
import type { UserDetails } from "./user-contracts.js";

export interface LoginRequest {
  username: string;
  password: string;
}

/** The authenticated account of the current session. */
export interface SessionInfo {
  accountId: string;
  username: string;
  displayName: string;
  role: AccountRole;
}

/** The profile of the signed-in account, as shown on its personal page. */
export interface AccountProfile extends UserDetails {
  username: string;
  role: AccountRole;
}
