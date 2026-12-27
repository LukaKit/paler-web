import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import type { SiteView } from "./content.server";
import { SITE_URL, businessData, seo } from "./seo";

const site: SiteView = {
  name: "AVTODIAGNOSTIKA",
  legalName: "Avtodiagnostika, Danijel Paler, s.p.",
  street: "Lendavska ulica 29B",
  postcode: "9000",
  town: "Murska Sobota",
  phone: "031 333 967",
  phoneHref: "tel:+38631333967",
  email: "",
  openingHours: [],
  openingNote: "",
  days: [
    { open: "07:00", close: "16:00" },
    ...Array.from({ length: 6 }, () => ({ open: "", close: "" })),
  ],
  map: null,
  mapQuery: "",
};

describe("SITE_URL", () => {
  it.each(["../../scripts/sitemap.mjs", "../../public/robots.txt"])("is the same in %s", (file) => {
    expect(readFileSync(new URL(file, import.meta.url), "utf8")).toContain(SITE_URL);
  });

  it("robots.txt doesn't give away the staff app", () => {
    const robots = readFileSync(new URL("../../public/robots.txt", import.meta.url), "utf8");
    expect(robots).not.toContain("pisarna");
  });
});

describe("seo", () => {
  it("marks news as an article with its day", () => {
    const page = { title: "Novica", description: "Opis", path: "/novice/novica/" };
    expect(seo({ ...page, published: "2026-12-10" })).toEqual(
      expect.arrayContaining([
        { property: "og:type", content: "article" },
        { property: "article:published_time", content: "2026-12-10" },
      ]),
    );
    expect(seo(page)).toContainEqual({ property: "og:type", content: "website" });
  });
});

describe("businessData", () => {
  it("lists only open days and leaves out what is not known", () => {
    const data = businessData(site);
    expect(data.openingHoursSpecification).toEqual([
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "Monday",
        opens: "07:00",
        closes: "16:00",
      },
    ]);
    expect(data.telephone).toBe("+38631333967");
    expect(data).not.toHaveProperty("email");
    expect(data).not.toHaveProperty("geo");
  });
});
