import { Hono } from "hono";
import type { MyRole } from "../../../shared/access";
import { grantRoleSchema, revokePendingRoleSchema, revokeRoleSchema } from "../../../shared/staff";
import { getDb } from "../../db";
import type { AppEnv } from "../../env";
import { fail, readJson } from "../../lib/http";
import { clientIp, requirePermission, type ScopeResolver } from "./middleware";
import {
  allRolesOf,
  can,
  claimPendingRoles,
  grantRole,
  listAudit,
  listPendingStaff,
  listStaff,
  revokePendingRole,
  revokeRole,
  type GrantRefusal,
} from "./service";
import { GLOBAL_SCOPE } from "./schema";

/**
 * Access never imports the events module. The API entry passes in how to turn a slug into an
 * event id and back, so the dependency points one way (events -> access).
 */
export type EventLookup = {
  idFromSlug: ScopeResolver;
  slugsFor: (c: Parameters<ScopeResolver>[0], ids: string[]) => Promise<Map<string, string>>;
};

const REFUSALS: Record<GrantRefusal, { status: 400 | 403 | 409; message: string }> = {
  not_allowed: { status: 403, message: "You can't give that role." },
  wrong_scope: { status: 400, message: "That role doesn't fit here." },
  last_super_admin: { status: 409, message: "There has to be at least one super admin." },
};

function refuse(c: Parameters<ScopeResolver>[0], reason: GrantRefusal) {
  const r = REFUSALS[reason];
  const code = r.status === 409 ? "conflict" : r.status === 403 ? "forbidden" : "invalid_input";
  return fail(c, r.status, code, r.message);
}

/** GET /api/me: the signed-in person and their roles, or null. Public, so the app can ask before sign-in. */
export function meRoutes(lookup: EventLookup) {
  return new Hono<AppEnv>().get("/", async (c) => {
    const person = c.get("user");
    if (!person) return c.json({ ok: true, user: null, roles: [] });
    const db = getDb(c.env);
    // Most people have no pending invite, so read roles at the same time and re-read only after a claim.
    const [claimed, firstRead] = await Promise.all([claimPendingRoles(db, person), allRolesOf(db, person.id)]);
    const rows = claimed ? await allRolesOf(db, person.id) : firstRead;
    const slugs = await lookup.slugsFor(
      c,
      rows.filter((r) => r.scope !== GLOBAL_SCOPE).map((r) => r.scope),
    );
    const roles: MyRole[] = rows
      .map((r) => ({ role: r.role, eventSlug: r.scope === GLOBAL_SCOPE ? null : (slugs.get(r.scope) ?? "") }))
      .filter((r) => r.eventSlug !== "");
    return c.json({ ok: true, user: person, roles });
  });
}

/** Mounted at /api/events/:slug/staff. Organizers and super admins manage who helps run an event. */
export function staffRoutes(lookup: EventLookup) {
  const routes = new Hono<AppEnv>();

  routes.get("/", requirePermission("role:grant", lookup.idFromSlug), async (c) => {
    const eventId = c.get("eventId")!;
    const db = getDb(c.env);
    // Super admins' emails are shown only to people who can manage super admins.
    const includeGlobal = await can(db, c.get("user"), "role:grant_admin", null);
    const [staff, pending] = await Promise.all([listStaff(db, eventId, includeGlobal), listPendingStaff(db, eventId, includeGlobal)]);
    return c.json({ ok: true, staff, pending });
  });

  routes.post("/", requirePermission("role:grant", lookup.idFromSlug), async (c) => {
    const eventId = c.get("eventId")!;
    const input = await readJson(c, grantRoleSchema);
    if (!input) return fail(c, 400, "invalid_input", "Enter their Google email and pick a role.");
    const actor = { ...c.get("user")!, ip: clientIp(c) };
    const result = await grantRole(getDb(c.env), actor, { ...input, eventId: input.role === "super_admin" ? null : eventId });
    if (!result.ok) return refuse(c, result.reason);
    return c.json({ ok: true, pending: Boolean(result.pending) }, 201);
  });

  routes.post("/revoke", requirePermission("role:grant", lookup.idFromSlug), async (c) => {
    const eventId = c.get("eventId")!;
    const input = await readJson(c, revokeRoleSchema);
    if (!input) return fail(c, 400, "invalid_input", "Pick the person and role to remove.");
    const actor = { ...c.get("user")!, ip: clientIp(c) };
    const result = await revokeRole(getDb(c.env), actor, { ...input, eventId: input.role === "super_admin" ? null : eventId });
    if (!result.ok) return refuse(c, result.reason);
    return c.json({ ok: true });
  });

  routes.post("/revoke-pending", requirePermission("role:grant", lookup.idFromSlug), async (c) => {
    const eventId = c.get("eventId")!;
    const input = await readJson(c, revokePendingRoleSchema);
    if (!input) return fail(c, 400, "invalid_input", "Pick the pending invite to cancel.");
    const actor = { ...c.get("user")!, ip: clientIp(c) };
    const result = await revokePendingRole(getDb(c.env), actor, { ...input, eventId: input.role === "super_admin" ? null : eventId });
    if (!result.ok) return refuse(c, result.reason);
    return c.json({ ok: true });
  });

  routes.get("/audit", requirePermission("audit:read", lookup.idFromSlug), async (c) => {
    const eventId = c.get("eventId")!;
    const beforeRaw = Number(c.req.query("before"));
    const before = Number.isFinite(beforeRaw) && beforeRaw > 0 ? new Date(beforeRaw) : null;
    c.header("Cache-Control", "private, no-store");
    return c.json({ ok: true, entries: await listAudit(getDb(c.env), eventId, before) });
  });

  return routes;
}
