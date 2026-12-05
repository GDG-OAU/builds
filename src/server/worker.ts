import { api } from "./api";
import type { Bindings } from "./env";
import { logServerError } from "./lib/log";
import { finishPageResponse } from "./lib/pageHeaders";
import { withPageMeta } from "./pageMeta";

/** One Worker: /api/* goes to Hono, everything else is the web app from static assets. */
export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      try {
        return await api.fetch(request, env, ctx);
      } catch (err) {
        logServerError("worker", "unhandled api failure", err, { path: url.pathname });
        return new Response(
          JSON.stringify({ ok: false, error: "server_error", message: "Something went wrong. Try again in a moment." }),
          { status: 500, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } },
        );
      }
    }

    try {
      const asset = await env.ASSETS.fetch(request);
      let response = asset;
      try {
        response = await withPageMeta(asset, url, env);
      } catch (err) {
        // If D1 is temporarily unavailable during metadata injection, serve the page cleanly without leaking errors.
        logServerError("worker", "pageMeta fallback", err, { path: url.pathname });
      }
      return finishPageResponse(response, url);
    } catch (err) {
      logServerError("worker", "asset fetch failed", err, { path: url.pathname });
      return new Response("Something went wrong. Please refresh in a moment.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
      });
    }
  },
} satisfies ExportedHandler<Bindings>;
