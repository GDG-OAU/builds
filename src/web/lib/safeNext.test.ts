import { describe, expect, it } from "vitest";
import { safeNext } from "./safeNext";

describe("safeNext", () => {
  it("keeps paths on this site", () => {
    expect(safeNext("/submit")).toBe("/submit");
    expect(safeNext("/join/ABCD2345?x=1")).toBe("/join/ABCD2345?x=1");
  });

  it("refuses anything a browser could read as another site", () => {
    for (const bad of ["//evil.com", "/\\evil.com", "/\t/evil.com", "/\n/evil.com", "https://evil.com", "evil.com", "/ /x"]) {
      expect(safeNext(bad)).toBe("/register");
    }
    expect(safeNext(null)).toBe("/register");
    expect(safeNext("/auth/done?next=/x")).toBe("/register");
  });
});
