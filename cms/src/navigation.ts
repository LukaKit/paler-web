import { type Role, canEditContent, canUseWorkshop } from "@paler/shared";

export interface NavItem {
  to: string;
  label: string;
}

/** Sections of the staff app a user may open, workshop first (the daily work). */
export function navigationFor(roles: readonly Role[]): NavItem[] {
  const items: NavItem[] = [];
  if (canUseWorkshop(roles)) {
    items.push(
      { to: "/nalogi", label: "Delovni nalogi" },
      { to: "/stranke", label: "Stranke" },
      { to: "/vozila", label: "Vozila" },
    );
  }
  if (canEditContent(roles)) {
    items.push(
      { to: "/novice", label: "Novice" },
      { to: "/strani", label: "Strani" },
      { to: "/nastavitve", label: "Nastavitve" },
    );
  }
  return items;
}
