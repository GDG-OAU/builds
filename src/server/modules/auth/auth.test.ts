import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { SELF, env } from "cloudflare:test";
import { db, makeUser } from "../../../../test/helpers";
import type { Bindings } from "../../env";
import { createAuth } from "./auth";
import { account, session } from "./schema";

const ORIGIN = "http://localhost:5173";

/** Signs a Better Auth session token cookie the exact way Better Auth does (HMAC-SHA256 base64). */
async function signCookieValue(value: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  const b64 = btoa(String.fromCharCode(...new Uint8Array(sig)));
  return `${value}.${b64}`;
}

describe("immediate logout and token revocation", () => {
  it("invalidates all sessions and wipes stored OAuth access/refresh tokens immediately on logout", async () => {
    const person = await makeUser();
    const token = crypto.randomUUID().replaceAll("-", "");
    const secondToken = crypto.randomUUID().replaceAll("-", "");
    const expiresAt = new Date(Date.now() + 86_400_000);

    await db().insert(session).values([
      { id: crypto.randomUUID(), token, userId: person.id, expiresAt },
      { id: crypto.randomUUID(), token: secondToken, userId: person.id, expiresAt },
    ]);
    await db().insert(account).values({
      id: crypto.randomUUID(),
      accountId: `google-${person.id}`,
      providerId: "google",
      userId: person.id,
      accessToken: "ya29.fake-access-token",
      refreshToken: "1//fake-refresh-token",
      idToken: "eyJ.fake.idtoken",
      accessTokenExpiresAt: expiresAt,
      refreshTokenExpiresAt: expiresAt,
    });

    const testEnv = env as unknown as Bindings;
    const signed = await signCookieValue(token, testEnv.BETTER_AUTH_SECRET);
    const cookie = `better-auth.session_token=${encodeURIComponent(signed)}`;

    // Confirm the session works before logout.
    const before = await SELF.fetch(`${ORIGIN}/api/me`, { headers: { cookie } });
    expect(before.status).toBe(200);
    expect(await before.json()).toMatchObject({ ok: true, user: { id: person.id } });

    // Trigger logout.
    const out = await SELF.fetch(`${ORIGIN}/api/auth/logout`, {
      method: "POST",
      headers: { cookie, origin: ORIGIN },
    });
    expect(out.status).toBe(200);
    expect(await out.json()).toEqual({ ok: true });

    // Reusing the exact old cookie immediately fails (0-second grace period).
    const after = await SELF.fetch(`${ORIGIN}/api/me`, { headers: { cookie } });
    expect(after.status).toBe(200);
    expect(await after.json()).toMatchObject({ ok: true, user: null });

    // Both sessions are gone and all stored OAuth tokens are wiped in D1.
    expect(await db().select().from(session).where(eq(session.userId, person.id))).toHaveLength(0);
    const [acct] = await db().select().from(account).where(eq(account.userId, person.id));
    expect(acct).toMatchObject({
      accessToken: null,
      refreshToken: null,
      idToken: null,
      accessTokenExpiresAt: null,
      refreshTokenExpiresAt: null,
    });

    // Better Auth itself also rejects the old session immediately.
    const verified = await createAuth(testEnv).api.getSession({ headers: new Headers({ cookie }) });
    expect(verified).toBeNull();
  });
});
