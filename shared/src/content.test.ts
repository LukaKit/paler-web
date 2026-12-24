import { describe, expect, it } from "vitest";

import {
  CONTENT_LIMITS,
  SLUG_PATTERN,
  formatTime,
  groupOpeningHours,
  phoneHref,
  slugify,
} from "./content";

describe("phoneHref", () => {
  it("turns a Slovenian mobile number into an international tel link", () => {
    expect(phoneHref("031 333 967")).toBe("tel:+38631333967");
    expect(phoneHref("031/333-967")).toBe("tel:+38631333967");
  });

  it("keeps numbers that are already international", () => {
    expect(phoneHref("+386 31 333 967")).toBe("tel:+38631333967");
    expect(phoneHref("00386 31 333 967")).toBe("tel:+38631333967");
  });
});

describe("slugify", () => {
  it("makes a valid address from a Slovenian title", () => {
    expect(slugify("Zimske pnevmatike – kdaj jih zamenjati?")).toBe(
      "zimske-pnevmatike-kdaj-jih-zamenjati",
    );
    expect(slugify("Čiščenje DPF filtra")).toBe("ciscenje-dpf-filtra");
    expect(slugify("Novo: diagnostika 2027")).toMatch(SLUG_PATTERN);
  });

  it("stays within the limit and never ends with a dash", () => {
    const slug = slugify("beseda ".repeat(40));
    expect(slug.length).toBeLessThanOrEqual(CONTENT_LIMITS.slug);
    expect(slug).toMatch(SLUG_PATTERN);
  });
});

describe("opening hours", () => {
  const open = { open: "07:00", close: "16:00" };
  const closed = { open: "", close: "" };

  it("writes times the Slovenian way", () => {
    expect(formatTime("07:30")).toBe("7.30");
  });

  it("groups consecutive days with the same hours", () => {
    expect(
      groupOpeningHours([open, open, open, open, open, { open: "08:00", close: "12:00" }, closed]),
    ).toEqual([
      { days: "Ponedeljek–Petek", hours: "7.00–16.00" },
      { days: "Sobota", hours: "8.00–12.00" },
      { days: "Nedelja", hours: "Zaprto" },
    ]);
  });

  it("doesn't merge days that aren't next to each other", () => {
    expect(groupOpeningHours([open, closed, open, closed, closed, closed, closed])).toEqual([
      { days: "Ponedeljek", hours: "7.00–16.00" },
      { days: "Torek", hours: "Zaprto" },
      { days: "Sreda", hours: "7.00–16.00" },
      { days: "Četrtek–Nedelja", hours: "Zaprto" },
    ]);
  });
});
