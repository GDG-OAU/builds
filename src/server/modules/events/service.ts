import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import type { Db } from "../../db";
import {
  DEFAULT_SCORING,
  EMPTY_CONTENT,
  type CreateEventInput,
  type EventDetail,
  type EventSummary,
  type TrackInput,
  type UpdateEventInput,
} from "../../../shared/events";
import type { SessionUser } from "../auth/session";
import { auditEntry, can, roleEntry, type Actor } from "../access/service";
import { events, eventTracks } from "./schema";

type EventRow = typeof events.$inferSelect;

function toSummary(row: EventRow): EventSummary {
  return {
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    status: row.status,
    startsAt: row.startsAt?.toISOString() ?? null,
    endsAt: row.endsAt?.toISOString() ?? null,
  };
}

const toDate = (iso: string | null | undefined) => (iso ? new Date(iso) : iso === null ? null : undefined);

/** Events anyone can see. Drafts stay hidden until an organizer makes them live. */
export async function listPublicEvents(db: Db): Promise<EventSummary[]> {
  const rows = await db
    .select()
    .from(events)
    .where(inArray(events.status, ["live", "closed"]))
    .orderBy(asc(events.startsAt));
  return rows.map(toSummary);
}

/** The event the home page shows: the live one that started last, or else the most recent closed one. */
export async function currentEventSlug(db: Db): Promise<string | null> {
  const row = await db
    .select({ slug: events.slug })
    .from(events)
    .where(inArray(events.status, ["live", "closed"]))
    .orderBy(sql`CASE ${events.status} WHEN 'live' THEN 0 ELSE 1 END`, desc(events.startsAt))
    .get();
  return row?.slug ?? null;
}

export async function findEventBySlug(db: Db, slug: string): Promise<EventRow | undefined> {
  return db.select().from(events).where(eq(events.slug, slug)).get();
}

/** Slugs for a list of event ids, for showing someone's roles. */
export async function slugsForIds(db: Db, ids: string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const rows = await db.select({ id: events.id, slug: events.slug }).from(events).where(inArray(events.id, ids));
  return new Map(rows.map((r) => [r.id, r.slug]));
}

/** Returns null when the event doesn't exist or is a draft the person can't manage. */
export async function getEventDetail(db: Db, slug: string, user: SessionUser | null): Promise<EventDetail | null> {
  const row = await findEventBySlug(db, slug);
  if (!row) return null;
  // Independent reads run together (SPEED-1). Anonymous visitors skip the role lookup entirely.
  const [canManage, tracks] = await Promise.all([
    user ? can(db, user, "event:edit", row.id) : false,
    db
      .select({
        slug: eventTracks.slug,
        name: eventTracks.name,
        description: eventTracks.description,
        color: eventTracks.color,
      })
      .from(eventTracks)
      .where(eq(eventTracks.eventId, row.id))
      .orderBy(asc(eventTracks.sortOrder)),
  ]);
  if (row.status === "draft" && !canManage) return null;

  return {
    ...toSummary(row),
    votingOpen: row.votingOpen,
    registrationOpen: row.registrationOpen,
    teamSize: row.teamSize,
    partnerSignup: row.partnerSignup ?? null,
    content: row.content,
    scoring: row.scoring,
    tracks,
    canManage,
  };
}

export type CreateResult = { ok: true; slug: string } | { ok: false; reason: "slug_taken" };

/** The person who creates an event becomes its organizer, in the same batch, with an audit entry. */
export async function createEvent(db: Db, creator: SessionUser & Actor, input: CreateEventInput): Promise<CreateResult> {
  if (await findEventBySlug(db, input.slug)) return { ok: false, reason: "slug_taken" };
  const id = crypto.randomUUID();
  await db.batch([
    db.insert(events).values({
      id,
      slug: input.slug,
      name: input.name,
      tagline: input.tagline,
      scoring: DEFAULT_SCORING,
      content: EMPTY_CONTENT,
      startsAt: toDate(input.startsAt) ?? null,
      endsAt: toDate(input.endsAt) ?? null,
    }),
    roleEntry(db, { userId: creator.id, role: "organizer", scope: id, grantedBy: creator.id }),
    auditEntry(db, creator, "event.create", id, { type: "event", id }, { slug: input.slug }),
  ]);
  return { ok: true, slug: input.slug };
}

export async function updateEvent(db: Db, actor: Actor, eventId: string, input: UpdateEventInput): Promise<void> {
  const { startsAt, endsAt, ...rest } = input;
  await db.batch([
    db
      .update(events)
      .set({ ...rest, startsAt: toDate(startsAt), endsAt: toDate(endsAt), updatedAt: new Date() })
      .where(eq(events.id, eventId)),
    // Record which settings changed, never their values (content can be long, and some is private until launch).
    auditEntry(db, actor, "event.update", eventId, { type: "event", id: eventId }, { fields: Object.keys(input).sort().join(",") }),
  ]);
}

/** Replaces the whole track list in one batch, so readers never see half a list. */
export async function replaceTracks(db: Db, actor: Actor, eventId: string, tracks: TrackInput[]): Promise<void> {
  const deleteAll = db.delete(eventTracks).where(eq(eventTracks.eventId, eventId));
  const audit = auditEntry(db, actor, "event.tracks", eventId, { type: "event", id: eventId }, { count: tracks.length });
  if (tracks.length === 0) {
    await db.batch([deleteAll, audit]);
    return;
  }
  await db.batch([
    deleteAll,
    audit,
    db.insert(eventTracks).values(
      tracks.map((t, i) => ({ id: crypto.randomUUID(), eventId, ...t, sortOrder: i })),
    ),
  ]);
}
