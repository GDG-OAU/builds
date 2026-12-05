import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getDb } from "../../db";
import type { Bindings } from "../../env";
import { logEvent } from "../../lib/log";
import * as authSchema from "./schema";

const DAY = 60 * 60 * 24;

/**
 * One auth object per Worker isolate. Bindings arrive with the first request, so it is built lazily
 * from that request's env and reused while the env object is the same (saves Better Auth's setup on
 * every request, SPEED-1).
 */
const instances = new WeakMap<Bindings, ReturnType<typeof buildAuth>>();

export function createAuth(env: Bindings) {
  let auth = instances.get(env);
  if (!auth) {
    auth = buildAuth(env);
    instances.set(env, auth);
  }
  return auth;
}

/** Google sign-in only (SEC-7). */
function buildAuth(env: Bindings) {
  return betterAuth({
    appName: "GDG Builds",
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [new URL(env.BETTER_AUTH_URL).origin],
    database: drizzleAdapter(getDb(env), { provider: "sqlite", schema: authSchema }),
    emailAndPassword: { enabled: false },
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        prompt: "select_account",
      },
    },
    session: {
      expiresIn: 7 * DAY,
      updateAge: DAY,
    },
    // The app never calls Google with these, so at least they are not readable if the database leaks.
    account: { encryptOAuthTokens: true },
    // SEC-6 limits live in src/server/lib/rateLimit.ts (Workers rate limiting, shared across instances).
    // Better Auth's own limiter is per instance and allows 3 sign-ins per 10 s per IP, which would
    // lock out a whole venue behind one campus IP, so it stays off on purpose.
    rateLimit: { enabled: false },
    // ERR-3: never let Better Auth print raw errors (they can hold emails or tokens). Level and a short message only.
    logger: {
      log: (level, message) =>
        logEvent("auth", "better-auth", { level, message: String(message).slice(0, 120) }, level === "error" || level === "warn" ? "warn" : "info"),
    },
    advanced: {
      useSecureCookies: env.BETTER_AUTH_URL.startsWith("https://"),
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
    },
  });
}

export type Auth = ReturnType<typeof buildAuth>;
