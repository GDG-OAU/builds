import { and, desc, eq, inArray, lt } from "drizzle-orm";
import type { Db } from "../../db";
import { isGlobalRole, roleHasPermission, type Permission, type Role } from "../../../shared/access";
import { user } from "../auth/schema";
import type { SessionUser } from "../auth/session";
import { auditLog, GLOBAL_SCOPE, pendingRoleGrants, userRoles } from "./schema";

export type AuditMeta = Record<string, string | number | boolean | null>;
export type Actor = { id: string; ip: string | null };

/** Roles that count for a request about `eventId` (or about nothing in particular). One query. */
export async function rolesIn(db: Db, userId: string, eventId: string | null): Promise<Role[]> {
  const scopes = eventId ? [GLOBAL_SCOPE, eventId] : [GLOBAL_SCOPE];
  const rows = await db
    .select({ role: userRoles.role })
    .from(userRoles)
    .where(and(eq(userRoles.userId, userId), inArray(userRoles.scope, scopes)));
  return rows.map((r) => r.role);
}

export async function can(db: Db, person: SessionUser | null, permission: Permission, eventId: string | null): Promise<boolean> {
  if (!person) return false;
  if ((await rolesIn(db, person.id, eventId)).some((role) => roleHasPermission(role, permission))) return true;
  if (await claimPendingRoles(db, person)) {
    return (await rolesIn(db, person.id, eventId)).some((role) => roleHasPermission(role, permission));
  }
  return false;
}

/** Promotes any pre-granted roles matching this verified Google email into `user_roles`. */
export async function claimPendingRoles(db: Db, person: SessionUser): Promise<boolean> {
  // An invite goes to an inbox. Only an address Google has confirmed may pick it up.
  if (!person.emailVerified) return false;
  const email = person.email.trim().toLowerCase();
  const pending = await db
    .select({ role: pendingRoleGrants.role, scope: pendingRoleGrants.scope, grantedBy: pendingRoleGrants.grantedBy })
    .from(pendingRoleGrants)
    .where(eq(pendingRoleGrants.email, email));
  if (pending.length === 0) return false;

  await db.batch([
    db.delete(pendingRoleGrants).where(eq(pendingRoleGrants.email, email)),
    ...pending.map((row) => roleEntry(db, { userId: person.id, role: row.role, scope: row.scope, grantedBy: row.grantedBy })),
    ...pending.map((row) =>
      auditEntry(db, { id: person.id, ip: null }, "role.claim", row.scope, { type: "user", id: person.id }, { role: row.role }),
    ),
  ]);
  return true;
}

/** Every role a person holds, with its scope (GLOBAL_SCOPE or an event id). */
export async function allRolesOf(db: Db, userId: string): Promise<Array<{ role: Role; scope: string }>> {
  return db.select({ role: userRoles.role, scope: userRoles.scope }).from(userRoles).where(eq(userRoles.userId, userId));
}

export function auditEntry(db: Db, actor: Actor, action: string, scope: string, target: { type?: string; id?: string } = {}, meta: AuditMeta = {}) {
  return db.insert(auditLog).values({
    id: crypto.randomUUID(),
    actorId: actor.id,
    action,
    scope,
    targetType: target.type ?? null,
    targetId: target.id ?? null,
    meta,
    ip: actor.ip,
  });
}

/**
 * An audit row written only when the statement right before it, in the same D1 batch, changed a row.
 * SQLite's changes() reads that statement, so an action and its record commit together or not at all.
 * Raw D1 statement: drizzle can't put raw SQL in a batch. Run it with `db.$client.batch([...])`.
 */
export function auditEntryIfChanged(db: Db, actor: Actor, action: string, scope: string, target: { type?: string; id?: string } = {}, meta: AuditMeta = {}) {
  return db.$client
    .prepare(
      "INSERT INTO audit_log (id, actor_id, action, scope, target_type, target_id, meta, ip) SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE changes() > 0",
    )
    .bind(crypto.randomUUID(), actor.id, action, scope, target.type ?? null, target.id ?? null, JSON.stringify(meta), actor.ip);
}

export async function writeAudit(...args: Parameters<typeof auditEntry>): Promise<void> {
  await auditEntry(...args);
}

/** The insert for a role, for callers that need it inside their own batch (like creating an event). */
export function roleEntry(db: Db, input: { userId: string; role: Role; scope: string; grantedBy: string }) {
  return db.insert(userRoles).values(input).onConflictDoNothing();
}

export type GrantRefusal = "not_allowed" | "wrong_scope" | "last_super_admin";
export type GrantOutcome = { ok: true; pending?: boolean } | { ok: false; reason: GrantRefusal };

/**
 * Super admins grant global roles. Anyone with `role:grant` in an event grants event roles there.
 * If the Gmail hasn't signed in yet, the grant is stored as pending and activates on first Google sign-in.
 */
export async function grantRole(
  db: Db,
  actor: SessionUser & { ip: string | null },
  input: { email: string; role: Role; eventId: string | null },
): Promise<GrantOutcome> {
  const scope = isGlobalRole(input.role) ? GLOBAL_SCOPE : input.eventId;
  if (!scope || (isGlobalRole(input.role) && input.eventId)) return { ok: false, reason: "wrong_scope" };
  const needed: Permission = isGlobalRole(input.role) ? "role:grant_admin" : "role:grant";
  if (!(await can(db, actor, needed, scope === GLOBAL_SCOPE ? null : scope))) return { ok: false, reason: "not_allowed" };

  const email = input.email.trim().toLowerCase();
  const target = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).get();
  if (!target) {
    await db.batch([
      db.insert(pendingRoleGrants).values({ email, role: input.role, scope, grantedBy: actor.id }).onConflictDoNothing(),
      auditEntry(db, actor, "role.invite", scope, { type: "pending_email" }, { role: input.role }),
    ]);
    return { ok: true, pending: true };
  }

  await db.batch([
    roleEntry(db, { userId: target.id, role: input.role, scope, grantedBy: actor.id }),
    auditEntry(db, actor, "role.grant", scope, { type: "user", id: target.id }, { role: input.role }),
  ]);
  return { ok: true, pending: false };
}

export async function revokePendingRole(
  db: Db,
  actor: SessionUser & { ip: string | null },
  input: { email: string; role: Role; eventId: string | null },
): Promise<GrantOutcome> {
  const scope = isGlobalRole(input.role) ? GLOBAL_SCOPE : input.eventId;
  if (!scope || (isGlobalRole(input.role) && input.eventId)) return { ok: false, reason: "wrong_scope" };
  const needed: Permission = isGlobalRole(input.role) ? "role:grant_admin" : "role:grant";
  if (!(await can(db, actor, needed, scope === GLOBAL_SCOPE ? null : scope))) return { ok: false, reason: "not_allowed" };

  const email = input.email.trim().toLowerCase();
  await db.batch([
    db.delete(pendingRoleGrants).where(and(eq(pendingRoleGrants.email, email), eq(pendingRoleGrants.role, input.role), eq(pendingRoleGrants.scope, scope))),
    auditEntry(db, actor, "role.invite_revoke", scope, { type: "pending_email" }, { role: input.role }),
  ]);
  return { ok: true };
}

export async function revokeRole(
  db: Db,
  actor: SessionUser & { ip: string | null },
  input: { userId: string; role: Role; eventId: string | null },
): Promise<GrantOutcome> {
  const scope = isGlobalRole(input.role) ? GLOBAL_SCOPE : input.eventId;
  if (!scope) return { ok: false, reason: "wrong_scope" };
  const needed: Permission = isGlobalRole(input.role) ? "role:grant_admin" : "role:grant";
  if (!(await can(db, actor, needed, scope === GLOBAL_SCOPE ? null : scope))) return { ok: false, reason: "not_allowed" };

  // One conditional statement, so two super admins removing each other at once can't leave none.
  const lastAdminGuard =
    input.role === "super_admin" ? " AND (SELECT COUNT(*) FROM user_roles WHERE role = 'super_admin' AND scope = ?) > 1" : "";
  const remove = db.$client
    .prepare(`DELETE FROM user_roles WHERE user_id = ? AND role = ? AND scope = ?${lastAdminGuard}`)
    .bind(input.userId, input.role, scope, ...(input.role === "super_admin" ? [GLOBAL_SCOPE] : []));
  const [removed] = await db.$client.batch([
    remove,
    auditEntryIfChanged(db, actor, "role.revoke", scope, { type: "user", id: input.userId }, { role: input.role }),
  ]);
  if (removed!.meta.changes === 0 && input.role === "super_admin") {
    const held = await db
      .select({ role: userRoles.role })
      .from(userRoles)
      .where(and(eq(userRoles.userId, input.userId), eq(userRoles.role, "super_admin"), eq(userRoles.scope, GLOBAL_SCOPE)))
      .get();
    if (held) return { ok: false, reason: "last_super_admin" };
  }
  return { ok: true };
}

export type StaffMember = { userId: string; name: string; email: string; image: string | null; role: Role };
export type PendingStaffMember = { email: string; role: Role; grantedAt: string };

/** Event staff. Super admins (global rows) are listed only for viewers who manage super admins. */
export async function listStaff(db: Db, eventId: string, includeGlobal = false): Promise<StaffMember[]> {
  return db
    .select({ userId: user.id, name: user.name, email: user.email, image: user.image, role: userRoles.role })
    .from(userRoles)
    .innerJoin(user, eq(user.id, userRoles.userId))
    .where(inArray(userRoles.scope, includeGlobal ? [GLOBAL_SCOPE, eventId] : [eventId]))
    .orderBy(userRoles.role, user.name);
}

export async function listPendingStaff(db: Db, eventId: string, includeGlobal = false): Promise<PendingStaffMember[]> {
  const rows = await db
    .select({ email: pendingRoleGrants.email, role: pendingRoleGrants.role, grantedAt: pendingRoleGrants.grantedAt })
    .from(pendingRoleGrants)
    .where(inArray(pendingRoleGrants.scope, includeGlobal ? [GLOBAL_SCOPE, eventId] : [eventId]))
    .orderBy(pendingRoleGrants.role, pendingRoleGrants.email);
  return rows.map((r) => ({ email: r.email, role: r.role, grantedAt: r.grantedAt.toISOString() }));
}

export type AuditRow = { id: string; actorName: string; action: string; targetType: string | null; targetId: string | null; meta: AuditMeta; at: string };

export async function listAudit(db: Db, eventId: string, before: Date | null, limit = 50): Promise<AuditRow[]> {
  const rows = await db
    .select({
      id: auditLog.id,
      actorName: user.name,
      action: auditLog.action,
      targetType: auditLog.targetType,
      targetId: auditLog.targetId,
      meta: auditLog.meta,
      at: auditLog.createdAt,
    })
    .from(auditLog)
    .leftJoin(user, eq(user.id, auditLog.actorId))
    .where(and(eq(auditLog.scope, eventId), before ? lt(auditLog.createdAt, before) : undefined))
    .orderBy(desc(auditLog.createdAt))
    .limit(limit);
  return rows.map((r) => ({ ...r, actorName: r.actorName ?? "Removed account", at: r.at.toISOString() }));
}
