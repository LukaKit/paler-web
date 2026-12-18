// Staff roles are Firebase Auth custom claims (CLAUDE.md, Auth). At kickoff only Danijel
// uses the app (with every role); the roles stay so later staff can get less.

export const ROLES = ["admin", "editor", "mechanic"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Skrbnik",
  editor: "Urednik",
  mechanic: "Mehanik",
};

/** The roles in a token's claims; anything other than `true` doesn't count. */
export function rolesFromClaims(claims: Record<string, unknown>): Role[] {
  return ROLES.filter((role) => claims[role] === true);
}

/** Editors manage website content; admins may do everything. */
export function canEditContent(roles: readonly Role[]): boolean {
  return roles.includes("admin") || roles.includes("editor");
}

/** Mechanics work on customers, vehicles and work sheets; admins may do everything. */
export function canUseWorkshop(roles: readonly Role[]): boolean {
  return roles.includes("admin") || roles.includes("mechanic");
}
