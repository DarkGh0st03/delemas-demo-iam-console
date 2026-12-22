import { useEffect, useState } from "react";
import type { AccountProfile } from "@iam/shared";
import { getMyAccount } from "../api/auth-api.js";
import { DepartmentTag } from "../components/DepartmentTag.js";
import { UserAvatar } from "../components/UserAvatar.js";
import { UserStatusBadge } from "../components/UserStatusBadge.js";
import { Alert, Card } from "../components/ui.js";

/** Personal page of a signed-in user: only the account's own data. */
export function MyAccountPage() {
  const [account, setAccount] = useState<AccountProfile>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    getMyAccount().then(setAccount).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : "Unable to load your account.");
    });
  }, []);

  if (error && !account) {
    return <Alert tone="danger">{error}</Alert>;
  }

  if (!account) {
    return <p className="loading">Loading your account...</p>;
  }

  const firstName = account.displayName.split(/\s+/)[0] ?? account.displayName;

  return (
    <section>
      <div className="page-header">
        <div className="detail-identity">
          <UserAvatar name={account.displayName} department={account.department} size="large" />
          <div>
            <p className="eyebrow">My account</p>
            <h1>Welcome, {firstName}</h1>
            <p className="page-subtitle">
              {account.jobTitle} · <DepartmentTag department={account.department} />
            </p>
          </div>
        </div>
      </div>

      <Card title="Account information">
        <dl className="account-details">
          <div>
            <dt>Full name</dt>
            <dd>{account.displayName}</dd>
          </div>
          <div>
            <dt>Username</dt>
            <dd>{account.username}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{account.email}</dd>
          </div>
          <div>
            <dt>Department</dt>
            <dd>{account.department}</dd>
          </div>
          <div>
            <dt>Job title</dt>
            <dd>{account.jobTitle}</dd>
          </div>
          <div>
            <dt>Account status</dt>
            <dd><UserStatusBadge status={account.status} /></dd>
          </div>
        </dl>
      </Card>
    </section>
  );
}
