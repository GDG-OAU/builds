import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { isAllowedAuthRoute } from "../modules/auth/routes";
import { limiterFor } from "./rateLimit";

const ORIGIN = "http://localhost:5173";

describe("rate limit routing", () => {
  it("picks a limiter for every write, upload, export and auth call", () => {
    expect(limiterFor("POST", "/api/auth/sign-in/social")).toBe("RL_AUTH");
    expect(limiterFor("GET", "/api/auth/get-session")).toBe("RL_AUTH");
    expect(limiterFor("POST", "/api/events/jam/registration")).toBe("RL_UPLOAD");
    expect(limiterFor("POST", "/api/events/jam/registration/proof")).toBe("RL_UPLOAD");
    expect(limiterFor("PUT", "/api/events/jam/submission")).toBe("RL_UPLOAD");
    expect(limiterFor("POST", "/api/events/jam/team/join")).toBe("RL_WRITE");
    expect(limiterFor("DELETE", "/api/events/jam/staff")).toBe("RL_WRITE");
    expect(limiterFor("GET", "/api/events/jam/registration/export.csv")).toBe("RL_EXPORT");
    expect(limiterFor("GET", "/api/events/jam/submission/export.zip")).toBe("RL_EXPORT");
    expect(limiterFor("GET", "/api/events/jam")).toBeNull();
  });

  it("answers 429 once an upload limit is used up, before any other work", async () => {
    const ip = `203.0.113.${Math.floor(Math.random() * 250) + 1}`;
    const send = () =>
      SELF.fetch(`${ORIGIN}/api/events/none/submission`, {
        method: "POST",
        headers: { origin: ORIGIN, "cf-connecting-ip": ip },
      });
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) statuses.push((await send()).status);
    expect(statuses.slice(0, 10).every((s) => s === 401)).toBe(true);
    const limited = await send();
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("60");
    expect(await limited.json()).toMatchObject({ ok: false, error: "rate_limited" });
  });
});

describe("Better Auth surface", () => {
  it("only exposes sign-in, callback, session, sign-out and error", () => {
    expect(isAllowedAuthRoute("POST", "/api/auth/sign-in/social")).toBe(true);
    expect(isAllowedAuthRoute("GET", "/api/auth/callback/google")).toBe(true);
    expect(isAllowedAuthRoute("GET", "/api/auth/get-session")).toBe(true);
    expect(isAllowedAuthRoute("POST", "/api/auth/sign-out")).toBe(true);
    expect(isAllowedAuthRoute("POST", "/api/auth/update-user")).toBe(false);
    expect(isAllowedAuthRoute("POST", "/api/auth/change-email")).toBe(false);
    expect(isAllowedAuthRoute("POST", "/api/auth/delete-user")).toBe(false);
    expect(isAllowedAuthRoute("GET", "/api/auth/list-accounts")).toBe(false);
    expect(isAllowedAuthRoute("GET", "/api/auth/callback/../update-user")).toBe(false);
  });

  it("refuses profile edits through Better Auth", async () => {
    const res = await SELF.fetch(`${ORIGIN}/api/auth/update-user`, {
      method: "POST",
      headers: { origin: ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ name: "Admin", image: "https://tracker.example/pixel.png" }),
    });
    expect(res.status).toBe(404);
  });
});

describe("API caching", () => {
  it("marks API answers no-store unless a route says otherwise", async () => {
    const health = await SELF.fetch(`${ORIGIN}/api/health`);
    expect(health.headers.get("cache-control")).toBe("no-store");
    const me = await SELF.fetch(`${ORIGIN}/api/me`);
    expect(me.headers.get("cache-control")).toBe("no-store");
    const missing = await SELF.fetch(`${ORIGIN}/api/nothing-here`);
    expect(missing.headers.get("cache-control")).toBe("no-store");
  });
});

describe("page security headers", () => {
  it("forbids framing and inline scripts on pages in production", async () => {
    const { contentSecurityPolicy, finishPageResponse } = await import("./pageHeaders");
    const prod = contentSecurityPolicy(false);
    expect(prod).toContain("script-src 'self';");
    expect(prod).toContain("frame-ancestors 'none'");
    expect(prod).not.toContain("unsafe-eval");
    const page = finishPageResponse(
      new Response("<html></html>", { headers: { "content-type": "text/html" } }),
      new URL("https://build.gdgoau.com/admin"),
      false,
    );
    expect(page.headers.get("x-frame-options")).toBe("DENY");
    expect(page.headers.get("strict-transport-security")).toContain("max-age=");
    expect(page.headers.get("cache-control")).toBe("no-cache");
    const asset = finishPageResponse(
      new Response("x", { headers: { "content-type": "text/javascript" } }),
      new URL("https://build.gdgoau.com/assets/app-1a2b.js"),
      false,
    );
    expect(asset.headers.get("cache-control")).toContain("immutable");
    expect(asset.headers.get("content-security-policy")).toBeNull();
  });
});
