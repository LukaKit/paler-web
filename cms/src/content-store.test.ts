import { describe, expect, it } from "vitest";

import { dateToDay, dayToDate, firstFreeSlug } from "./content-store";

describe("news dates", () => {
  it("keeps the chosen day in winter and summer", () => {
    for (const day of ["2026-12-24", "2027-07-01"]) expect(dateToDay(dayToDate(day))).toBe(day);
  });
});

describe("firstFreeSlug", () => {
  it("numbers a title that is already used", () => {
    const taken = new Set(["zimske-gume", "zimske-gume-2"]);
    expect(firstFreeSlug("Zimske gume", (slug) => taken.has(slug))).toBe("zimske-gume-3");
  });

  it("stays within the length limit", () => {
    const long = "a".repeat(140);
    const slug = firstFreeSlug(long, (value) => value === "a".repeat(100));
    expect(slug).toBe(`${"a".repeat(98)}-2`);
  });
});
