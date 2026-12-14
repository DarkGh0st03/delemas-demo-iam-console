import type { AccountRole, AccountStatus } from "@iam/shared";

export interface UserEntity {
  id: string;
  /** Sign-in name, lowercase and unique. */
  username: string;
  /** Password verifier (see `hashPassword` in @iam/security); never the password. */
  passwordVerifier: string;
  role: AccountRole;
  displayName: string;
  email: string;
  department: string;
  jobTitle: string;
  status: AccountStatus;
}
