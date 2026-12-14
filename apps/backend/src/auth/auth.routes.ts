import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import type { Authentication } from "@iam/security";
import { getPrincipal } from "@iam/security";
import { AuthService, InvalidCredentialsError } from "./auth.service.js";

/** Maps a failed sign-in to 401 INVALID_CREDENTIALS; other errors go on. */
export function authErrorHandler(
  error: unknown,
  _request: Request,
  response: Response,
  next: NextFunction
): void {
  if (error instanceof InvalidCredentialsError) {
    response.status(401).json({ code: "INVALID_CREDENTIALS", message: error.message });
    return;
  }
  next(error);
}

const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1).max(64),
  password: z.string().min(1).max(256)
});

/** Sign-in, sign-out and the current session: `/api/auth`. */
export function createAuthRouter(service: AuthService, authentication: Authentication): Router {
  const router = Router();

  router.post("/login", (request: Request, response: Response, next: NextFunction) => {
    try {
      const input = loginSchema.safeParse(request.body);
      if (!input.success) throw new InvalidCredentialsError();
      const account = service.authenticate(input.data.username, input.data.password);
      authentication.startSession(response, account.id);
      response.json(service.sessionInfo(account.id));
    } catch (error) {
      next(error);
    }
  });

  router.post("/logout", (request: Request, response: Response) => {
    authentication.endSession(request, response);
    response.status(204).end();
  });

  router.get("/session", authentication.authenticate, (_request: Request, response: Response) => {
    response.json(service.sessionInfo(getPrincipal(response)!.accountId));
  });

  return router;
}

/** The signed-in account's own profile: `/api/me` (no identifier in the path). */
export function createMeRouter(service: AuthService): Router {
  const router = Router();

  router.get("/", (_request: Request, response: Response) => {
    response.json(service.profile(getPrincipal(response)!.accountId));
  });

  return router;
}
