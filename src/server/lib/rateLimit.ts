import type { MiddlewareHandler } from "hono";
import type { AppEnv, Bindings } from "../env";
import { fail } from "./http";
import { logEvent, logServerError } from "./log";

/**
 * SEC-6: one place decides which limiter a request uses, so a new write route is limited by default.
 * Signed-in callers are keyed by user id, not IP: a whole hackathon venue shares one campus IP.
 * Only sign-in is keyed by IP (nobody is signed in yet), with a limit high enough for a full venue.
 */

export type LimiterName = "RL_AUTH" | "RL_WRITE" | "RL_UPLOAD" | "RL_EXPORT";

const UNSAFE = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const UPLOADS = /^\/api\/events\/[^/]+\/(registration(\/proof)?|submission)$/;
const EXPORTS = /^\/api\/events\/[^/]+\/(registration\/export\.csv|submission\/export\.zip)$/;

export function limiterFor(method: string, path: string): LimiterName | null {
  if (path === "/api/auth" || path.startsWith("/api/auth/")) return "RL_AUTH";
  if (UNSAFE.has(method)) return UPLOADS.test(path) ? "RL_UPLOAD" : "RL_WRITE";
  if (EXPORTS.test(path)) return "RL_EXPORT";
  return null;
}

export const rateLimit: MiddlewareHandler<AppEnv> = async (c, next) => {
  const name = limiterFor(c.req.method, c.req.path);
  if (!name) return next();

  const ip = c.req.header("cf-connecting-ip") ?? "unknown";
  const userId = c.get("user")?.id;
  const key = name === "RL_AUTH" || !userId ? `ip:${ip}` : `user:${userId}`;

  let allowed = true;
  try {
    allowed = (await (c.env[name] as Bindings[LimiterName]).limit({ key })).success;
  } catch (err) {
    // The limiter guards against abuse, not access, so an outage of the limiter must not take the site down.
    logServerError("rateLimit", "limiter unavailable", err, { limiter: name });
  }
  if (allowed) return next();

  logEvent("rateLimit", "limited", { limiter: name, route: c.req.path.replace(/\/events\/[^/]+/, "/events/:slug") }, "warn");
  c.header("Retry-After", "60");
  return fail(c, 429, "rate_limited", "You're going a bit fast. Wait a minute and try again.");
};
