import type { AccountStatus } from "@iam/shared";
import { Badge, type Tone } from "./ui.js";

export interface UserStatusBadgeProps {
  status: AccountStatus;
}

/** Colour of each account status; a status without an entry is neutral. */
const STATUS_TONE: Partial<Record<AccountStatus, Tone>> = {
  ACTIVE: "success"
};

export function UserStatusBadge({ status }: UserStatusBadgeProps) {
  return <Badge tone={STATUS_TONE[status] ?? "neutral"}>{status}</Badge>;
}
