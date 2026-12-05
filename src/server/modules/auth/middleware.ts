import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../../env";
import { fail } from "../../lib/http";
import { createAuth } from "./auth";
import { toSessionUser } from "./session";

/** Loads the signed-in person (or null) once per request. */
export const loadSession: MiddlewareHandler<AppEnv> = async (c, next) => {
  const result = await createAuth(c.env).api.getSession({ headers: c.req.raw.headers });
  c.set("user", result ? toSessionUser(result.user) : null);
  return next();
};

export const requireUser: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!c.get("user")) return fail(c, 401, "unauthorized", "Sign in with Google to continue.");
  return next();
};
