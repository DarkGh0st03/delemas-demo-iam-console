import { BrowserRouter, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { Button } from "./components/ui.js";
import { homePath, RequireRole, SessionProvider, useSession } from "./auth/session.js";
import { LoginPage } from "./pages/LoginPage.js";
import { MyAccountPage } from "./pages/MyAccountPage.js";
import { UserDetailPage } from "./pages/UserDetailPage.js";
import { UserListPage } from "./pages/UserListPage.js";

function SessionControls() {
  const { session, signOut } = useSession();
  const navigate = useNavigate();
  if (!session) return null;

  async function handleLogout() {
    await signOut();
    navigate("/login", { replace: true });
  }

  return (
    <div className="session-controls">
      <span className="session-user">
        Signed in as <strong>{session.displayName}</strong>
        <span className="session-username">({session.username})</span>
      </span>
      <Button variant="secondary" onClick={handleLogout}>Log out</Button>
    </div>
  );
}

function SessionHeader() {
  const { session } = useSession();
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <span className="brand-mark" aria-hidden="true">✦</span>
        <span className="brand-name">IAM Console</span>
        <span className="brand-tag">Identity &amp; Access</span>
        {session ? <SessionControls /> : null}
      </div>
    </header>
  );
}

function FallbackRoute() {
  const { session } = useSession();
  if (session === undefined) return <p className="loading">Loading...</p>;
  return <Navigate to={session ? homePath(session.role) : "/login"} replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <SessionHeader />
        <main className="app-shell">
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<RequireRole role="ADMIN"><UserListPage /></RequireRole>} />
            <Route path="/users/:id" element={<RequireRole role="ADMIN"><UserDetailPage /></RequireRole>} />
            <Route path="/me" element={<RequireRole role="USER"><MyAccountPage /></RequireRole>} />
            <Route path="*" element={<FallbackRoute />} />
          </Routes>
        </main>
      </SessionProvider>
    </BrowserRouter>
  );
}
