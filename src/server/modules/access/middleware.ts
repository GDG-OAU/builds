import type { Context, MiddlewareHandler } from "hono";
import type { Permission } from "../../../shared/access";
import { getDb } from "../../db";
import type { AppEnv } from "../../env";
import { fail } from "../../lib/http";
import { logEvent } from "../../lib/log";
import { can } from "./service";

/**
 * Finds the event a request is about. Return null when it doesn't exist (the route answers 404),
 * or omit the resolver for permissions that aren't about one event (like creating events).
 */
export type ScopeResolver = (c: Context<AppEnv>) => Promise<string | null>;

/** The only gate for staff actions. Signed-out people never reach it (the API's deny-by-default does that). */
export function requirePermission(permission: Permission, resolveEvent?: ScopeResolver): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const person = c.get("user");
    if (!person) return fail(c, 401, "unauthorized", "Sign in with Google to continue.");

    let eventId: string | null = null;
    if (resolveEvent) {
      eventId = await resolveEvent(c);
      if (!eventId) return fail(c, 404, "not_found", "We couldn't find that event.");
    }

    c.set("eventId", eventId);
    if (!(await can(getDb(c.env), person, permission, eventId))) {
      logEvent("access", "permission denied", { permission, method: c.req.method, route: c.req.routePath }, "warn");
      return fail(c, 403, "forbidden", "You don't have access to this.");
    }
    return next();
  };
}

/** The caller's address for the audit log. Cloudflare sets this header; a client can't. */
export const clientIp = (c: Context) => c.req.header("cf-connecting-ip") ?? null;
