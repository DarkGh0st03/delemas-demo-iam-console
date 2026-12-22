import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import type { AccountRole, LoginRequest, SessionInfo } from "@iam/shared";
import { getSession, login, logout } from "../api/auth-api.js";

interface SessionContextValue {
  /** undefined while loading, null when nobody is signed in. */
  session: SessionInfo | null | undefined;
  signIn(credentials: LoginRequest): Promise<SessionInfo>;
  signOut(): Promise<void>;
}

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

/** Home page of a role: administrators manage users, users see their own page. */
export function homePath(role: AccountRole): string {
  return role === "ADMIN" ? "/" : "/me";
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionInfo | null>();

  useEffect(() => {
    getSession()
      .then((current) => setSession(current ?? null))
      .catch(() => setSession(null));
  }, []);

  const signIn = useCallback(async (credentials: LoginRequest) => {
    const started = await login(credentials);
    setSession(started);
    return started;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await logout();
    } finally {
      setSession(null);
    }
  }, []);

  const value = useMemo(() => ({ session, signIn, signOut }), [session, signIn, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionProvider");
  return value;
}

/** Renders its children only for a signed-in account of the given role. */
export function RequireRole({ role, children }: { role: AccountRole; children: ReactNode }) {
  const { session } = useSession();
  if (session === undefined) return <p className="loading">Loading...</p>;
  if (session === null) return <Navigate to="/login" replace />;
  if (session.role !== role) return <Navigate to={homePath(session.role)} replace />;
  return <>{children}</>;
}
