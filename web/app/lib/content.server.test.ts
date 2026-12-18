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
      published: true,
    });
    expect(view.phoneHref).toBe("tel:+38631333967");
    expect(view).not.toHaveProperty("published");
  });
});
