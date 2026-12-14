import type { NextFunction, Request, RequestHandler, Response } from "express";
import { SECURITY_CONFIG } from "./security-config.js";
import { InMemorySessionStore } from "./session-store.js";

/** The authenticated caller of a request, as established by the backend. */
export interface AuthenticatedPrincipal {
  accountId: string;
  username: string;
  role: string;
}

/**
 * Turns the account of a session into the principal of a request, from the
 * current account data. Returning undefined ends the session.
 */
export type PrincipalResolver = (accountId: string) => AuthenticatedPrincipal | undefined;

export interface AuthenticationOptions {
  sessions: InMemorySessionStore;
  resolvePrincipal: PrincipalResolver;
}

export interface Authentication {
  /** Middleware: requires a valid session and stores its principal in `response.locals`. */
  authenticate: RequestHandler;
  /** Starts a session for an account whose credentials have been verified. */
  startSession(response: Response, accountId: string): void;
  /** Ends the session of the request, if any, and clears its cookie. */
  endSession(request: Request, response: Response): void;
}

const PRINCIPAL = "principal";

function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() === name) {
      const value = part.slice(separator + 1).trim();
      return value.length > 0 ? value : undefined;
    }
  }
  return undefined;
}

function cookieAttributes(maxAgeSeconds: number): string {
  return `Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSeconds}`;
}

function authenticationRequired(response: Response): void {
  response.status(401).json({
    code: "AUTH_REQUIRED",
    message: "Sign in to use this API."
  });
}

/** Cookie-based session authentication backed by a server-side session store. */
export function createAuthentication({ sessions, resolvePrincipal }: AuthenticationOptions): Authentication {
  const { cookieName, ttlMs } = SECURITY_CONFIG.session;

  return {
    authenticate(request: Request, response: Response, next: NextFunction): void {
      const token = readCookie(request, cookieName);
      const session = token ? sessions.get(token) : undefined;
      if (!token || !session) {
        authenticationRequired(response);
        return;
      }
      const principal = resolvePrincipal(session.subject);
      if (!principal) {
        sessions.destroy(token);
        authenticationRequired(response);
        return;
      }
      response.locals[PRINCIPAL] = principal;
      next();
    },

    startSession(response: Response, accountId: string): void {
      const token = sessions.create(accountId);
      response.setHeader("Set-Cookie",
        `${cookieName}=${token}; ${cookieAttributes(Math.floor(ttlMs / 1000))}`);
    },

    endSession(request: Request, response: Response): void {
      const token = readCookie(request, cookieName);
      if (token) sessions.destroy(token);
      response.setHeader("Set-Cookie", `${cookieName}=; ${cookieAttributes(0)}`);
    }
  };
}

/** The principal stored by `authenticate`, if the request is authenticated. */
export function getPrincipal(response: Response): AuthenticatedPrincipal | undefined {
  return response.locals[PRINCIPAL] as AuthenticatedPrincipal | undefined;
}

/** Middleware: requires an authenticated principal with the given role (use after `authenticate`). */
export function requireRole(role: string): RequestHandler {
  return (_request: Request, response: Response, next: NextFunction): void => {
    const principal = getPrincipal(response);
    if (!principal) {
      authenticationRequired(response);
      return;
    }
    if (principal.role !== role) {
      response.status(403).json({
        code: "FORBIDDEN",
        message: "The caller is not authorized to use the administration API."
      });
      return;
    }
    next();
  };
}

/** Middleware: requires an authenticated administrator (use after `authenticate`). */
export const requireAdminRole: RequestHandler = requireRole(SECURITY_CONFIG.adminRole);
