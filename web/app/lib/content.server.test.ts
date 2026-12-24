import { describe, expect, it } from "vitest";

import { toNewsView, toSiteView } from "./content.server";

describe("toSiteView", () => {
  it("adds a tel: link for the phone number", () => {
    const view = toSiteView({
      name: "AVTODIAGNOSTIKA",
      legalName: "Avtodiagnostika, Danijel Paler, s.p.",
      street: "Lendavska ulica 29B",
      postcode: "9000",
      town: "Murska Sobota",
      phone: "031 333 967",
      email: "",
      openingHours: [
        ...Array(5).fill({ open: "07:00", close: "16:00" }),
        { open: "", close: "" },
        { open: "", close: "" },
      ],
      openingNote: "",
      map: null,
      published: true,
      updatedAt: { toDate: () => new Date() },
      updatedBy: "uid",
    });
    expect(view.phoneHref).toBe("tel:+38631333967");
    expect(view).not.toHaveProperty("published");
    expect(view.openingHours).toEqual([
      { days: "Ponedeljek–Petek", hours: "7.00–16.00" },
      { days: "Sobota–Nedelja", hours: "Zaprto" },
    ]);
  });
});

describe("toNewsView", () => {
  const item = {
    title: "Novica",
    slug: "novica",
    // 23:30 UTC is already the next day in Slovenia.
    date: { toDate: () => new Date("2026-12-09T23:30:00Z") },
    excerpt: "Povzetek",
    body: "**Krepko** <script>alert(1)</script>",
    published: true,
    createdAt: { toDate: () => new Date() },
    createdBy: "uid",
    updatedAt: { toDate: () => new Date() },
    updatedBy: "uid",
  };

  it("shows the date as in Slovenia", () => {
    const view = toNewsView(item);
    expect(view.date).toBe("10. 12. 2026");
    expect(view.isoDate).toBe("2026-12-10");
  });

  it("renders Markdown and escapes HTML", () => {
    const { bodyHtml } = toNewsView(item);
    expect(bodyHtml).toContain("<strong>Krepko</strong>");
    expect(bodyHtml).not.toContain("<script>");
  });
});
