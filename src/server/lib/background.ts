import type { Context } from "hono";
import type { AppEnv } from "../env";
import { logServerError } from "./log";

/**
 * Runs non-critical post-response work (old R2 cleanup, expired token pruning) without delaying the user's response.
 * Uses Cloudflare Workers' `executionCtx.waitUntil` when available, and falls back safely in test environments.
 */
export function runInBackground(c: Context<AppEnv>, scope: string, task: () => Promise<unknown>): void {
  const safe = task().catch((err) => {
    logServerError(scope, "background task failed", err);
  });
  try {
    c.executionCtx.waitUntil(safe);
  } catch {
    void safe;
  }
}
