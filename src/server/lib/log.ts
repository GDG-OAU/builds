import { AsyncLocalStorage } from "node:async_hooks";
import type { MiddlewareHandler } from "hono";

/**
 * Server logs are one JSON line each, so a value from a request can't forge a new log line.
 * They never hold an error's message: D1 errors repeat the query's values (emails, tokens).
 * Only names and codes are kept.
 */

const requestIds = new AsyncLocalStorage<string>();
const REQUEST_ID = /^[A-Za-z0-9-]{8,64}$/;

export const requestId: MiddlewareHandler = async (c, next) => {
  const incoming = c.req.header("x-request-id");
  const id = incoming && REQUEST_ID.test(incoming) ? incoming : crypto.randomUUID();
  c.header("X-Request-Id", id);
  await requestIds.run(id, next);
};

export function currentRequestId(): string | undefined {
  return requestIds.getStore();
}

type Fields = Record<string, string | number | boolean | null | undefined>;

function write(level: "error" | "warn" | "info", scope: string, msg: string, fields: Fields): void {
  const line = JSON.stringify({ level, scope, msg, ...fields, requestId: currentRequestId(), at: new Date().toISOString() });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

export function errorSummary(err: unknown): Fields {
  const e = (err ?? {}) as { name?: unknown; code?: unknown; status?: unknown };
  return {
    error: typeof e.name === "string" ? e.name : typeof err,
    code: typeof e.code === "string" || typeof e.code === "number" ? String(e.code).slice(0, 40) : undefined,
    status: typeof e.status === "number" ? e.status : undefined,
  };
}

export function logServerError(scope: string, msg: string, err?: unknown, fields: Fields = {}): void {
  write("error", scope, msg, { ...(err === undefined ? {} : errorSummary(err)), ...fields });
}

export function logEvent(scope: string, msg: string, fields: Fields = {}, level: "info" | "warn" = "info"): void {
  write(level, scope, msg, fields);
}

/** Times a request so slow routes show up in the logs (p50 and p95 come from these lines). */
export const timing: MiddlewareHandler = async (c, next) => {
  const started = performance.now();
  await next();
  logEvent("http", "request", {
    method: c.req.method,
    route: c.req.routePath,
    status: c.res.status,
    ms: Math.round(performance.now() - started),
  });
};
