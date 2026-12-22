import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { UpdateUserProfileInput, UserDetails } from "@iam/shared";
import { getUser, updateUserProfile } from "../api/users-api.js";
import { DepartmentTag } from "../components/DepartmentTag.js";
import { UserAvatar } from "../components/UserAvatar.js";
import { UserStatusBadge } from "../components/UserStatusBadge.js";
import { Alert, Button, Card, TextField } from "../components/ui.js";

export function UserDetailPage() {
  const { id = "" } = useParams();
  const [user, setUser] = useState<UserDetails>();
  const [form, setForm] = useState<UpdateUserProfileInput>();
  const [message, setMessage] = useState<string>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    getUser(id)
      .then((loaded) => {
        setUser(loaded);
        setForm({
          displayName: loaded.displayName,
          email: loaded.email,
          department: loaded.department,
          jobTitle: loaded.jobTitle
        });
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "Unable to load user.");
      });
  }, [id]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;

    setMessage(undefined);
    setError(undefined);
    try {
      const updated = await updateUserProfile(id, form);
      setUser(updated);
      setMessage("Profile updated successfully.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update profile.");
    }
  }

  if (error && !user) {
    return (
      <section>
        <Link className="back-link" to="/">← Back to users</Link>
        <Alert tone="danger">{error}</Alert>
      </section>
    );
  }

  if (!user || !form) {
    return <p className="loading">Loading user...</p>;
  }

  return (
    <section>
      <Link className="back-link" to="/">← Back to users</Link>

      <div className="page-header">
        <div className="detail-identity">
          <UserAvatar name={user.displayName} department={user.department} size="large" />
          <div>
            <p className="eyebrow">User details</p>
            <h1>{user.displayName}</h1>
            <p className="page-subtitle">
              {user.jobTitle} · <DepartmentTag department={user.department} />
            </p>
          </div>
        </div>
        <UserStatusBadge status={user.status} />
      </div>

      <Card title="Profile">
        <form className="form-grid" onSubmit={handleSubmit}>
          <TextField
            label="Display name"
            value={form.displayName}
            onChange={(event) => setForm({ ...form, displayName: event.target.value })}
          />
          <TextField
            label="Email"
            type="email"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
          <TextField
            label="Department"
            value={form.department}
            onChange={(event) => setForm({ ...form, department: event.target.value })}
          />
          <TextField
            label="Job title"
            value={form.jobTitle}
            onChange={(event) => setForm({ ...form, jobTitle: event.target.value })}
          />

          {message ? <Alert tone="success">{message}</Alert> : null}
          {error ? <Alert tone="danger">{error}</Alert> : null}

          <div className="form-actions">
            <Button type="submit">Save profile</Button>
          </div>
        </form>
      </Card>
    </section>
  );
}
