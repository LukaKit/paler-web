import { describe, expect, it } from "vitest";

import { toSiteView } from "./content.server";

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
