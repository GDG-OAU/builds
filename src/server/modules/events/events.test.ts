import { describe, expect, it } from "vitest";
import { createEventSchema } from "../../../shared/events";
import { db, makeEvent } from "../../../../test/helpers";
import { currentEventSlug } from "./service";

describe("the current event", () => {
  it("is the live event that started last, never a draft or a closed one while something is live", async () => {
    const older = await makeEvent({ status: "live", startsAt: new Date("2099-01-01T00:00:00Z") });
    const newer = await makeEvent({ status: "live", startsAt: new Date("2099-06-01T00:00:00Z") });
    await makeEvent({ status: "closed", startsAt: new Date("2100-01-01T00:00:00Z") });
    await makeEvent({ status: "draft", startsAt: new Date("2101-01-01T00:00:00Z") });

    const slug = await currentEventSlug(db());
    expect(slug).toBe(newer.slug);
    expect(slug).not.toBe(older.slug);
  });

  it("keeps the word current free for the API", () => {
    expect(createEventSchema.safeParse({ slug: "current", name: "Jam" }).success).toBe(false);
  });
});
