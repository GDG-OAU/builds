import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { actor, db, giveRole, makeEvent, makeUser } from "../../../../test/helpers";
import { createEvent, findEventBySlug, getEventDetail, updateEvent } from "../events/service";
import { userRoles } from "./schema";
import { can, claimPendingRoles, grantRole, listAudit, listPendingStaff, listStaff, revokePendingRole, revokeRole } from "./service";

describe("permissions", () => {
  it("gives nobody anything by default", async () => {
    const person = await makeUser();
    const event = await makeEvent();
    expect(await can(db(), person, "event:edit", event.id)).toBe(false);
    expect(await can(db(), person, "event:create", null)).toBe(false);
    expect(await can(db(), null, "event:edit", event.id)).toBe(false);
  });

  it("keeps an organizer's power inside their own event", async () => {
    const organizer = await makeUser();
    const mine = await makeEvent();
    const other = await makeEvent();
    await giveRole(organizer, "organizer", mine.id);
    expect(await can(db(), organizer, "proof:review", mine.id)).toBe(true);
    expect(await can(db(), organizer, "proof:review", other.id)).toBe(false);
    expect(await can(db(), organizer, "event:create", null)).toBe(false);
  });

  it("lets a super admin act on every event", async () => {
    const admin = await makeUser();
    const event = await makeEvent();
    await giveRole(admin, "super_admin");
    expect(await can(db(), admin, "registration:export", event.id)).toBe(true);
    expect(await can(db(), admin, "event:create", null)).toBe(true);
  });

  it("lets judges score but not see registrations", async () => {
    const judge = await makeUser();
    const event = await makeEvent();
    await giveRole(judge, "judge", event.id);
    expect(await can(db(), judge, "project:score", event.id)).toBe(true);
    expect(await can(db(), judge, "registration:read", event.id)).toBe(false);
  });
});

describe("granting roles", () => {
  it("lets an organizer add a judge to their event, with an audit entry", async () => {
    const organizer = await makeUser();
    const judge = await makeUser();
    const event = await makeEvent();
    await giveRole(organizer, "organizer", event.id);

    expect(await grantRole(db(), actor(organizer), { email: judge.email, role: "judge", eventId: event.id })).toEqual({ ok: true, pending: false });
    expect(await can(db(), judge, "project:score", event.id)).toBe(true);
    // Other tests in this file add super admins, who are staff on every event, so look only at these two.
    const ours = (await listStaff(db(), event.id)).filter((s) => s.userId === organizer.id || s.userId === judge.id);
    expect(ours.map((s) => s.role).sort()).toEqual(["judge", "organizer"]);
    const audit = await listAudit(db(), event.id, null);
    expect(audit[0]).toMatchObject({ action: "role.grant", actorName: organizer.name, targetId: judge.id, meta: { role: "judge" } });
  });

  it("stops an organizer from making super admins or acting on other events", async () => {
    const organizer = await makeUser();
    const target = await makeUser();
    const mine = await makeEvent();
    const other = await makeEvent();
    await giveRole(organizer, "organizer", mine.id);

    expect(await grantRole(db(), actor(organizer), { email: target.email, role: "super_admin", eventId: null })).toEqual({ ok: false, reason: "not_allowed" });
    expect(await grantRole(db(), actor(organizer), { email: target.email, role: "judge", eventId: other.id })).toEqual({ ok: false, reason: "not_allowed" });
  });

  it("stores a pending invite for a Gmail that hasn't signed in yet and activates it on first sign-in", async () => {
    const admin = await makeUser();
    const event = await makeEvent();
    await giveRole(admin, "super_admin");
    const email = `future-admin-${crypto.randomUUID().slice(0, 6)}@gmail.com`;

    expect(await grantRole(db(), actor(admin), { email, role: "organizer", eventId: event.id })).toEqual({ ok: true, pending: true });
    const pendingBefore = await listPendingStaff(db(), event.id);
    expect(pendingBefore.some((p) => p.email === email && p.role === "organizer")).toBe(true);

    // When that Gmail signs in for the first time, claiming promotes it into user_roles.
    const newcomer = await makeUser({ email });
    expect(await claimPendingRoles(db(), newcomer)).toBe(true);
    expect(await can(db(), newcomer, "registration:read", event.id)).toBe(true);
    expect((await listPendingStaff(db(), event.id)).some((p) => p.email === email)).toBe(false);

    // Pending invites can also be cancelled before sign-in.
    const email2 = `cancel-me-${crypto.randomUUID().slice(0, 6)}@gmail.com`;
    expect(await grantRole(db(), actor(admin), { email: email2, role: "super_admin", eventId: null })).toEqual({ ok: true, pending: true });
    expect(await revokePendingRole(db(), actor(admin), { email: email2, role: "super_admin", eventId: null })).toEqual({ ok: true });
    expect((await listPendingStaff(db(), event.id)).some((p) => p.email === email2)).toBe(false);
  });

  it("never removes the last super admin", async () => {
    const last = await makeUser();
    await giveRole(last, "super_admin");
    // Remove every other super admin first, however many earlier tests made.
    const others = await db().select({ userId: userRoles.userId }).from(userRoles).where(eq(userRoles.role, "super_admin"));
    for (const o of others.filter((o) => o.userId !== last.id)) {
      expect((await revokeRole(db(), actor(last), { userId: o.userId, role: "super_admin", eventId: null })).ok).toBe(true);
    }
    expect(await revokeRole(db(), actor(last), { userId: last.id, role: "super_admin", eventId: null })).toEqual({ ok: false, reason: "last_super_admin" });
  });
});

describe("events and roles", () => {
  it("makes the creator the event's organizer and logs it", async () => {
    const admin = await makeUser();
    await giveRole(admin, "super_admin");
    const slug = `jam-${crypto.randomUUID().slice(0, 6)}`;
    expect(await createEvent(db(), actor(admin), { slug, name: "Jam", tagline: "", startsAt: null, endsAt: null })).toEqual({ ok: true, slug });

    const detail = await getEventDetail(db(), slug, admin);
    expect(detail?.canManage).toBe(true);
    const staff = await listStaff(db(), (await findEventBySlug(db(), slug))!.id);
    expect(staff.some((s) => s.userId === admin.id && s.role === "organizer")).toBe(true);
  });

  it("hides drafts from people without a role and logs setting changes by field name only", async () => {
    const organizer = await makeUser();
    const stranger = await makeUser();
    const event = await makeEvent({ status: "draft" });
    await giveRole(organizer, "organizer", event.id);

    expect(await getEventDetail(db(), event.slug, stranger)).toBeNull();
    expect(await getEventDetail(db(), event.slug, organizer)).not.toBeNull();

    await updateEvent(db(), actor(organizer), event.id, { tagline: "Secret prize talk" });
    const [entry] = await listAudit(db(), event.id, null);
    expect(entry).toMatchObject({ action: "event.update", meta: { fields: "tagline" } });
    expect(JSON.stringify(entry)).not.toContain("Secret prize talk");
  });
});

describe("role safety", () => {
  it("never lets two super admins remove each other at the same time", async () => {
    const a = await makeUser();
    const b = await makeUser();
    await giveRole(a, "super_admin");
    await giveRole(b, "super_admin");
    const others = await db().select({ userId: userRoles.userId }).from(userRoles).where(eq(userRoles.role, "super_admin"));
    for (const o of others.filter((o) => o.userId !== a.id && o.userId !== b.id)) {
      await revokeRole(db(), actor(a), { userId: o.userId, role: "super_admin", eventId: null });
    }
    const results = await Promise.all([
      revokeRole(db(), actor(a), { userId: b.id, role: "super_admin", eventId: null }),
      revokeRole(db(), actor(b), { userId: a.id, role: "super_admin", eventId: null }),
    ]);
    const left = await db().select().from(userRoles).where(eq(userRoles.role, "super_admin"));
    expect(left.length).toBeGreaterThanOrEqual(1);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
  });

  it("writes one audit row per revoke and none when nothing was removed", async () => {
    const admin = await makeUser();
    const judge = await makeUser();
    const event = await makeEvent();
    await giveRole(admin, "organizer", event.id);
    await giveRole(judge, "judge", event.id);
    await revokeRole(db(), actor(admin), { userId: judge.id, role: "judge", eventId: event.id });
    await revokeRole(db(), actor(admin), { userId: judge.id, role: "judge", eventId: event.id });
    const revokes = (await listAudit(db(), event.id, null)).filter((r) => r.action === "role.revoke");
    expect(revokes).toHaveLength(1);
  });

  it("hides super admins from event staff lists unless the viewer manages them", async () => {
    const boss = await makeUser();
    const organizer = await makeUser();
    const event = await makeEvent();
    await giveRole(boss, "super_admin");
    await giveRole(organizer, "organizer", event.id);
    expect((await listStaff(db(), event.id)).some((s) => s.userId === boss.id)).toBe(false);
    expect((await listStaff(db(), event.id, true)).some((s) => s.userId === boss.id)).toBe(true);
  });

  it("only lets a Google-confirmed address pick up an invite", async () => {
    const admin = await makeUser();
    const event = await makeEvent();
    await giveRole(admin, "super_admin");
    const email = `unverified-${crypto.randomUUID().slice(0, 6)}@gmail.com`;
    await grantRole(db(), actor(admin), { email, role: "organizer", eventId: event.id });
    const unverified = await makeUser({ email, emailVerified: false });
    expect(await claimPendingRoles(db(), unverified)).toBe(false);
    expect(await can(db(), unverified, "registration:read", event.id)).toBe(false);
  });
});

