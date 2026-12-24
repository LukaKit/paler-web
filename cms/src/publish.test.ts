import { describe, expect, it } from "vitest";

import { isPublished } from "./publish";

describe("isPublished", () => {
  const saved = Date.parse("2026-12-24T18:00:00Z");

  it("needs a build that read the content after the save", () => {
    expect(isPublished({ contentAt: "2026-12-24T18:01:00Z" }, saved)).toBe(true);
    expect(isPublished({ contentAt: "2026-12-24T17:59:00Z" }, saved)).toBe(false);
  });

  it("isn't fooled by a missing or broken file", () => {
    for (const version of [null, {}, { contentAt: "?" }, "x"]) {
      expect(isPublished(version, saved)).toBe(false);
    }
  });
});
