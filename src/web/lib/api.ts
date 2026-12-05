/**
 * Every call to our API goes through here, so errors are masked and consistent everywhere.
 * Never surfaces raw provider, Cloudflare, Drizzle, Better Auth, or browser runtime error strings.
 */

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const FALLBACK = "Something went wrong. Try again in a moment.";
const RATE_LIMIT = "Too many requests right now. Wait a moment and try again.";
const UNAVAILABLE = "Our service is busy right now. Try again in a moment.";

/** Blocks accidental leakage of provider/runtime words even if a server error slipped through. */
const INTERNAL_LEAK = /cloudflare|wrangler|d1_error|sqlite|drizzle|better-auth|workers|r2bucket|stack|syntaxerror|typeerror|econn|enotfound/i;

function maskMessage(status: number, raw: unknown): string {
  if (status === 429) return RATE_LIMIT;
  if (status >= 500) return UNAVAILABLE;
  if (typeof raw !== "string") return FALLBACK;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 240 || INTERNAL_LEAK.test(trimmed)) return FALLBACK;
  return trimmed;
}

/** Always use this when showing an unknown query/mutation error to the user. */
export function safeErrorMessage(error: unknown, fallback = FALLBACK): string {
  if (error instanceof ApiError) return maskMessage(error.status, error.message);
  return fallback;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      credentials: "same-origin",
      ...init,
      // A FormData body sets its own multipart content type.
      headers: init.body instanceof FormData ? init.headers : { "content-type": "application/json", ...init.headers },
    });
  } catch {
    throw new ApiError(0, "network", "You seem to be offline. Check your connection.");
  }
  const contentType = res.headers.get("content-type") ?? "";
  const body = contentType.includes("application/json")
    ? ((await res.json().catch(() => null)) as { ok?: boolean; error?: string; message?: string } | null)
    : null;
  if (!res.ok || !body?.ok) {
    throw new ApiError(res.status, body?.error ?? "server_error", maskMessage(res.status, body?.message));
  }
  return body as T;
}
