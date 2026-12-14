import cors from "cors";
import express from "express";
import { createAuthentication, InMemorySessionStore, requireAdminRole } from "@iam/security";
import { authErrorHandler, createAuthRouter, createMeRouter } from "./auth/auth.routes.js";
import { AuthService } from "./auth/auth.service.js";
import { InMemoryUserRepository } from "./users/user.repository.js";
import { createUserRouter } from "./users/user.routes.js";
import { userErrorHandler } from "./users/user.controller.js";

export interface AppDependencies {
  userRepository?: InMemoryUserRepository;
  sessionStore?: InMemorySessionStore;
}

export function createApp(dependencies: AppDependencies = {}) {
  const app = express();
  // One repository for administration and sign-in: changes made by an
  // administrator apply to the next authentication without a restart.
  const userRepository = dependencies.userRepository ?? new InMemoryUserRepository();
  const authService = new AuthService(userRepository);
  const authentication = createAuthentication({
    sessions: dependencies.sessionStore ?? new InMemorySessionStore(),
    resolvePrincipal: (accountId) => authService.resolvePrincipal(accountId)
  });

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.use("/api/auth", createAuthRouter(authService, authentication));
  app.use("/api/me", authentication.authenticate, createMeRouter(authService));

  app.use("/api/users", authentication.authenticate, requireAdminRole);
  app.use("/api/users", createUserRouter(userRepository));

  app.use(authErrorHandler);
  app.use(userErrorHandler);

  return app;
}
