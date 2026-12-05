/**
 * Security headers for the web app's pages (the API gets its own from Hono's secureHeaders).
 * The policy lists every origin the app really uses: Google Fonts, Google profile pictures and nothing else.
 * Vite's dev server needs one inline script (React refresh), so only dev allows inline scripts.
 */

const IS_DEV = (import.meta as { env?: { DEV?: boolean } }).env?.DEV === true;

export function contentSecurityPolicy(dev: boolean): string {
  return [
    "default-src 'self'",
    dev ? "script-src 'self' 'unsafe-inline'" : "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://*.googleusercontent.com",
    dev ? "connect-src 'self' ws: wss:" : "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

/** Cache rules by path, plus security headers. Builds the headers once (no extra copies on the hot path). */
export function finishPageResponse(response: Response, url: URL, dev = IS_DEV): Response {
  const headers = new Headers(response.headers);
  const path = url.pathname;
  const isHtml = (headers.get("content-type") ?? "").includes("text/html");

  if (path.startsWith("/assets/")) headers.set("Cache-Control", "public, max-age=31536000, immutable");
  else if (/^\/(brand|partners|og|campaign)\//.test(path)) headers.set("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
  else if (isHtml) headers.set("Cache-Control", "no-cache");

  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  if (url.protocol === "https:") headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  if (isHtml) {
    headers.set("Content-Security-Policy", contentSecurityPolicy(dev));
    headers.set("X-Frame-Options", "DENY");
    headers.set("Cross-Origin-Opener-Policy", "same-origin");
    headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
