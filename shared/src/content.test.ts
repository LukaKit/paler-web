import { describe, expect, it } from "vitest";

import { phoneHref } from "./content";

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
