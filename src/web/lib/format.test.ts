import { describe, expect, it } from "vitest";
import { formatRange } from "./format";

describe("formatRange", () => {
  it("joins days in the same month with a dash", () => {
    expect(formatRange("2026-12-07T08:00:00.000Z", "2026-12-19T09:00:00.000Z")).toBe("7–19 Dec");
  });
  it("shows one date when start and end are the same day", () => {
    expect(formatRange("2026-12-07T08:00:00.000Z", "2026-12-07T20:00:00.000Z")).toBe("7 Dec");
  });
  it("names both months when the range crosses months", () => {
    expect(formatRange("2026-11-30T08:00:00.000Z", "2026-12-02T08:00:00.000Z")).toBe("30 Nov – 2 Dec");
  });
  it("uses Lagos time, not UTC", () => {
    // 23:30 UTC on 15 Dec is already 16 Dec in Lagos.
    expect(formatRange("2026-12-15T23:30:00.000Z", null)).toBe("16 Dec");
  });
  it("is empty without a start", () => {
    expect(formatRange(null, null)).toBeNull();
  });
});
