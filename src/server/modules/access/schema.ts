import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { Role } from "../../../shared/access";
import { user } from "../auth/schema";

const now = sql`(unixepoch() * 1000)`;

/** Scope for roles that apply to every event. Event roles store the event id instead. */
export const GLOBAL_SCOPE = "global";

/**
 * Who has which role, and where. `scope` is GLOBAL_SCOPE or an event id; it is never null,
 * so the unique index really stops duplicates (SQLite treats NULLs as all different).
 * No foreign key on scope, so deleting an event is a separate, deliberate cleanup.
 */
export const userRoles = sqliteTable(
  "user_roles",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role").$type<Role>().notNull(),
    scope: text("scope").notNull(),
    grantedBy: text("granted_by").notNull(),
    grantedAt: integer("granted_at", { mode: "timestamp_ms" }).notNull().default(now),
  },
  (t) => [uniqueIndex("user_roles_unique").on(t.userId, t.role, t.scope), index("user_roles_scope").on(t.scope)],
);

/**
 * Roles granted to a Google email before that person has signed in for the first time.
 * Promoted automatically into `user_roles` on their first sign-in.
 */
export const pendingRoleGrants = sqliteTable(
  "pending_role_grants",
  {
    email: text("email").notNull(),
    role: text("role").$type<Role>().notNull(),
    scope: text("scope").notNull(),
    grantedBy: text("granted_by").notNull(),
    grantedAt: integer("granted_at", { mode: "timestamp_ms" }).notNull().default(now),
  },
  (t) => [
    uniqueIndex("pending_role_grants_unique").on(t.email, t.role, t.scope),
    index("pending_role_grants_email").on(t.email),
    index("pending_role_grants_scope").on(t.scope),
  ],
);

/** Append-only. Nothing in the app updates or deletes these rows (`pnpm check` enforces it). */
export const auditLog = sqliteTable(
  "audit_log",
  {
    id: text("id").primaryKey(),
    actorId: text("actor_id").notNull(),
    action: text("action").notNull(),
    scope: text("scope").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    meta: text("meta", { mode: "json" }).$type<Record<string, string | number | boolean | null>>().notNull(),
    ip: text("ip"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(now),
  },
  (t) => [index("audit_log_scope_created").on(t.scope, t.createdAt), index("audit_log_actor").on(t.actorId, t.createdAt)],
);
