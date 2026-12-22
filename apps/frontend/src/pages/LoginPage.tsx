import { FormEvent, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { homePath, useSession } from "../auth/session.js";
import { Alert, Button, Card, TextField } from "../components/ui.js";

export function LoginPage() {
  const { session, signIn } = useSession();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  if (session) {
    return <Navigate to={homePath(session.role)} replace />;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    setSubmitting(true);
    try {
      const started = await signIn({ username, password });
      navigate(homePath(started.role), { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to sign in.");
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="login-page">
      <Card className="login-card">
        <div className="login-brand">
          <span className="brand-mark" aria-hidden="true">✦</span>
          <div>
            <p className="eyebrow">Identity &amp; Access</p>
            <h1>Sign in</h1>
          </div>
        </div>
        <p className="page-subtitle">Sign in to IAM Console with your account.</p>

        <form className="login-form" onSubmit={handleSubmit}>
          <TextField
            label="Username"
            name="username"
            autoComplete="username"
            autoFocus
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />

          <TextField
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          {error ? <Alert tone="danger">{error}</Alert> : null}

          <Button type="submit" disabled={submitting}>
            {submitting ? "Signing in..." : "Sign in"}
          </Button>
        </form>
      </Card>
    </section>
  );
}
