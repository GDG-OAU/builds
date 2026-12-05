import { eq, lt } from "drizzle-orm";
import { Hono } from "hono";
import { getDb } from "../../db";
import type { AppEnv } from "../../env";
import { runInBackground } from "../../lib/background";
import { fail } from "../../lib/http";
import { logEvent, logServerError } from "../../lib/log";
import { createAuth } from "./auth";
import { account, session, verification } from "./schema";

export const authRoutes = new Hono<AppEnv>();

/**
 * Immediate logout: deletes every session row for the signed-in user AND wipes stored OAuth
 * access/refresh/id tokens in the same D1 batch, then clears the session cookie.
 * No 15-minute token grace period; the old cookie is invalid the instant logout completes.
 */
authRoutes.post("/logout", async (c) => {
  try {
    const auth = createAuth(c.env);
    const current = await auth.api.getSession({ headers: c.req.raw.headers });
    const db = getDb(c.env);

    // Let Better Auth generate the exact expired Set-Cookie headers for this environment.
    const signOutRes = await auth.handler(
      new Request(new URL("/api/auth/sign-out", c.req.url), {
        method: "POST",
        headers: c.req.raw.headers,
      }),
    );

    if (current?.user?.id) {
      await db.batch([
        db.delete(session).where(eq(session.userId, current.user.id)),
        db
          .update(account)
          .set({
            accessToken: null,
            refreshToken: null,
            idToken: null,
            accessTokenExpiresAt: null,
            refreshTokenExpiresAt: null,
          })
          .where(eq(account.userId, current.user.id)),
      ]);
      logEvent("auth", "logged_out", { revokedAllSessions: true });
    }

    // SEC-8: Opportunistically prune expired sessions and verification rows in the background.
    runInBackground(c, "auth", async () => {
      const now = new Date();
      await db.batch([db.delete(session).where(lt(session.expiresAt, now)), db.delete(verification).where(lt(verification.expiresAt, now))]);
    });

    const headers = new Headers({
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    for (const cookie of signOutRes.headers.getSetCookie()) {
      headers.append("Set-Cookie", cookie);
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
  } catch (err) {
    logServerError("auth", "logout failed", err);
    return fail(c, 500, "server_error", "Something went wrong while signing out. Try again in a moment.");
  }
});

/**
 * Deny by default: only the Better Auth routes this app uses are reachable. Everything else it ships
 * (update-user, link-social, get-access-token, list-sessions, ...) answers 404, so nobody can rename
 * themselves, swap their avatar URL, or pull stored Google tokens.
 */
const BETTER_AUTH_ROUTES: ReadonlyArray<{ method: string; path: RegExp }> = [
  { method: "POST", path: /^\/api\/auth\/sign-in\/social$/ },
  { method: "GET", path: /^\/api\/auth\/callback\/[a-z0-9-]+$/ },
  { method: "GET", path: /^\/api\/auth\/get-session$/ },
  { method: "POST", path: /^\/api\/auth\/sign-out$/ },
  { method: "GET", path: /^\/api\/auth\/error$/ },
];

export function isAllowedAuthRoute(method: string, path: string): boolean {
  return BETTER_AUTH_ROUTES.some((r) => r.method === method && r.path.test(path));
}

/**
 * Better Auth owns the routes above (Google redirect, callback, session).
 * Every 5xx, 429, or thrown provider error is masked so Cloudflare, D1, or Google internals never leak.
 */
authRoutes.on(["GET", "POST"], "/*", async (c) => {
  if (!isAllowedAuthRoute(c.req.method, c.req.path)) return fail(c, 404, "not_found", "That page isn't here.");
  try {
    const res = await createAuth(c.env).handler(c.req.raw);
    if (res.status === 429) {
      return fail(c, 429, "rate_limited", "Too many sign-in attempts right now. Wait a moment and try again.");
    }
    if (res.status >= 500) {
      logEvent("auth", "provider_error", { status: res.status, path: c.req.path }, "warn");
      return fail(c, 500, "server_error", "Sign-in is temporarily unavailable. Try again in a moment.");
    }
    return res;
  } catch (err) {
    logServerError("auth", "auth handler threw", err, { path: c.req.path });
    return fail(c, 500, "server_error", "Sign-in is temporarily unavailable. Try again in a moment.");
  }
});
