import { describe, expect, it } from "vitest";

import { navigationFor } from "./navigation";

const paths = (roles: Parameters<typeof navigationFor>[0]) => navigationFor(roles).map((i) => i.to);

describe("navigationFor", () => {
  it("shows everything to an admin, workshop first", () => {
    expect(paths(["admin"])).toEqual([
      "/nalogi",
      "/stranke",
      "/vozila",
      "/novice",
      "/strani",
      "/nastavitve",
    ]);
  });

  it("shows only the workshop to a mechanic and only content to an editor", () => {
    expect(paths(["mechanic"])).toEqual(["/nalogi", "/stranke", "/vozila"]);
    expect(paths(["editor"])).toEqual(["/novice", "/strani", "/nastavitve"]);
  });

  it("shows nothing without a role", () => {
    expect(paths([])).toEqual([]);
  });
});
