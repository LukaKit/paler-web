import { describe, expect, it } from "vitest";

import {
  CONTENT_LIMITS,
  SLUG_PATTERN,
  formatTime,
  groupOpeningHours,
  parseCoordinates,
  phoneHref,
  slugify,
  validateNews,
  validatePage,
  validateSite,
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

describe("validateNews", () => {
  const draft = { title: "Novica", excerpt: "", body: "", published: false, day: "2026-12-24" };

  it("lets a draft be incomplete, but not a published item", () => {
    expect(validateNews(draft)).toEqual({});
    expect(Object.keys(validateNews({ ...draft, published: true }))).toEqual(["excerpt", "body"]);
  });

  it("needs a title that gives an address, and a date", () => {
    expect(validateNews({ ...draft, title: "!!!", day: "" })).toMatchObject({
      title: expect.any(String),
      day: expect.any(String),
    });
  });
});

describe("validatePage", () => {
  const page = { title: "Storitve", intro: "", body: "", services: [{ name: "Servis", text: "" }] };

  it("needs every service to have its own name", () => {
    expect(validatePage(page)).toEqual({});
    expect(validatePage({ ...page, services: [{ name: " ", text: "x" }] }).services).toBeTruthy();
    expect(
      validatePage({ ...page, services: [...page.services, ...page.services] }).services,
    ).toBeTruthy();
  });
});

describe("validateSite", () => {
  const closed = { open: "", close: "" };
  const site = {
    name: "A",
    legalName: "A s.p.",
    street: "",
    postcode: "",
    town: "",
    phone: "031 333 967",
    email: "",
    openingHours: [{ open: "07:00", close: "16:00" }, ...Array(6).fill(closed)],
    openingNote: "",
    map: null,
  };

  it("accepts closed days and refuses half-filled or reversed hours", () => {
    expect(validateSite(site)).toEqual({});
    for (const day of [
      { open: "07:00", close: "" },
      { open: "16:00", close: "07:00" },
    ]) {
      expect(
        validateSite({ ...site, openingHours: [closed, day, ...Array(5).fill(closed)] })
          .openingHours,
      ).toContain("Torek");
    }
  });
});

describe("parseCoordinates", () => {
  it("reads what Google Maps copies", () => {
    expect(parseCoordinates("46.6581, 16.1610")).toEqual({ lat: 46.6581, lng: 16.161 });
    expect(parseCoordinates("Lendavska 29")).toBeNull();
    expect(parseCoordinates("96.1, 16.1")).toBeNull();
  });
});
