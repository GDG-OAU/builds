import { getDb } from "./db";
import { logServerError } from "./lib/log";
import type { Bindings } from "./env";
import { currentEventSlug, getEventDetail } from "./modules/events/service";

/**
 * Link previews (WhatsApp, X, LinkedIn) don't run JavaScript, so the Worker writes the title,
 * description and image into the HTML before sending it. HTMLRewriter escapes attribute values.
 */

type PageMeta = { title: string; description: string; image: string; url: string };

const SITE_NAME = "GDG Builds";
const DEFAULT_DESCRIPTION = "Student builds from GDG hackathons. Explore projects, vote and follow the leaderboard.";

type EventPreview = { name: string; tagline: string | null; ogImagePath: string | null };

/**
 * Link previews read the current event on every page load, before the first byte. The answer changes
 * rarely, so each Worker instance keeps it for 30 seconds: page loads skip D1 almost always.
 */
const PREVIEW_TTL_MS = 30_000;
// Only finished answers are kept. A Worker must not await a promise another request started.
let previewCache: { at: number; value: EventPreview | null } | null = null;

async function currentEventPreview(env: Bindings): Promise<EventPreview | null> {
  if (previewCache && Date.now() - previewCache.at < PREVIEW_TTL_MS) return previewCache.value;
  const db = getDb(env);
  const slug = await currentEventSlug(db);
  const event = slug ? await getEventDetail(db, slug, null) : null;
  const value = event ? { name: event.name, tagline: event.tagline, ogImagePath: event.content.ogImagePath ?? null } : null;
  previewCache = { at: Date.now(), value };
  return value;
}

async function resolve(url: URL, env: Bindings): Promise<PageMeta> {
  const origin = new URL(env.BETTER_AUTH_URL).origin;
  const base: PageMeta = {
    title: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    image: `${origin}/og-home.jpg`,
    url: `${origin}${url.pathname}`,
  };

  // The site is about the current event: "/", "/register", "/submit", "/privacy", "/join/<code>" and later "/gallery", "/leaderboard".
  const match = /^\/(gallery|leaderboard|submit|register|privacy|join\/[A-Za-z0-9-]{4,16})?\/?$/.exec(url.pathname);
  if (!match) return base;

  const event = await currentEventPreview(env);
  if (!event) return base;

  const page = match[1];
  const labels: Record<string, string> = {
    gallery: "Projects",
    leaderboard: "Leaderboard",
    submit: "Submit",
    register: "Register",
    privacy: "Privacy Policy",
  };
  const label = page?.startsWith("join/") ? "Join my team" : page ? (labels[page] ?? "") : "";
  return {
    ...base,
    title: [label, event.name, SITE_NAME].filter(Boolean).join(" · "),
    description: event.tagline || DEFAULT_DESCRIPTION,
    image:
      page === "leaderboard" || page === "gallery"
        ? `${origin}/og-${page}.jpg`
        : `${origin}${event.ogImagePath ?? "/og-home.jpg"}`,
  };
}

export async function withPageMeta(asset: Response, url: URL, env: Bindings): Promise<Response> {
  if (!(asset.headers.get("content-type") ?? "").includes("text/html")) return asset;

  let meta: PageMeta;
  try {
    meta = await resolve(url, env);
  } catch (err) {
    // A database hiccup shouldn't break the page; it just gets the default preview.
    logServerError("pageMeta", "link preview lookup failed", err, { path: url.pathname });
    return asset;
  }

  const setAttr = (selector: string, attr: string, value: string) =>
    [selector, { element: (el: Element) => void el.setAttribute(attr, value) }] as const;

  const handlers = [
    setAttr('meta[name="description"]', "content", meta.description),
    setAttr('link[rel="canonical"]', "href", meta.url),
    setAttr('meta[property="og:url"]', "content", meta.url),
    setAttr('meta[property="og:title"]', "content", meta.title),
    setAttr('meta[property="og:description"]', "content", meta.description),
    setAttr('meta[property="og:image"]', "content", meta.image),
    setAttr('meta[name="twitter:title"]', "content", meta.title),
    setAttr('meta[name="twitter:description"]', "content", meta.description),
    setAttr('meta[name="twitter:image"]', "content", meta.image),
  ];

  let rewriter = new HTMLRewriter().on("title", { element: (el) => void el.setInnerContent(meta.title) });
  for (const [selector, handler] of handlers) rewriter = rewriter.on(selector, handler);
  return rewriter.transform(asset);
}
