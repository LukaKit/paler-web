import { describe, expect, it } from "vitest";

import { canEditContent, canUseWorkshop, rolesFromClaims } from "./roles";

describe("rolesFromClaims", () => {
  it("keeps only known roles set to true", () => {
    expect(rolesFromClaims({ admin: true, editor: "true", mechanic: true, owner: true })).toEqual([
      "admin",
      "mechanic",
    ]);
  });

  it("gives no roles to a signed-in user without claims", () => {
    expect(rolesFromClaims({})).toEqual([]);
  });
});

describe("permissions", () => {
  it("lets admins do everything", () => {
    expect(canEditContent(["admin"])).toBe(true);
    expect(canUseWorkshop(["admin"])).toBe(true);
  });

  it("keeps editors and mechanics to their own part", () => {
    expect(canEditContent(["editor"])).toBe(true);
    expect(canUseWorkshop(["editor"])).toBe(false);
    expect(canEditContent(["mechanic"])).toBe(false);
    expect(canUseWorkshop(["mechanic"])).toBe(true);
  });

  it("gives nothing without a role", () => {
    expect(canEditContent([])).toBe(false);
    expect(canUseWorkshop([])).toBe(false);
  });
});
