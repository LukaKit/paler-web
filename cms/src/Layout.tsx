import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";

import { ROLE_LABELS } from "@paler/shared";

import { useAuth } from "./auth";
import type { NavItem } from "./navigation";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-12 items-center rounded-lg px-4 text-base font-medium ${
    isActive ? "bg-accent text-ink" : "text-white hover:bg-white/10"
  }`;

/**
 * App shell. Desktop: a fixed side menu. Phone: a top bar with a menu button that opens the
 * same menu full width. Touch targets are at least 48 px high.
 */
export function Layout({ items }: { items: NavItem[] }) {
  const { session, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [lastPath, setLastPath] = useState(useLocation().pathname);
  const path = useLocation().pathname;
  // Close the phone menu after navigating.
  if (path !== lastPath) {
    setLastPath(path);
    setMenuOpen(false);
  }

  const user = session.state === "signedIn" ? session : null;

  const menu = (
    <nav aria-label="Glavni meni" className="flex flex-col gap-1">
      {items.map((item) => (
        <NavLink key={item.to} to={item.to} className={linkClass}>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );

  const account = user ? (
    <div className="mt-auto border-t border-white/20 pt-4 text-sm text-white/90">
      <p className="truncate">{user.user.email}</p>
      <p>{user.roles.map((role) => ROLE_LABELS[role]).join(", ")}</p>
      <button
        type="button"
        onClick={() => void signOut()}
        className="mt-3 min-h-12 w-full rounded-lg border border-white/40 px-4 font-medium text-white hover:bg-white/10"
      >
        Odjava
      </button>
    </div>
  ) : null;

  return (
    <div className="min-h-screen bg-ground text-ink lg:flex print:bg-white">
      {/* Phone and tablet: top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between bg-brand px-4 py-2 text-white lg:hidden print:hidden">
        <span className="font-extrabold tracking-tight italic">AVTODIAGNOSTIKA</span>
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobilni-meni"
          onClick={() => setMenuOpen((open) => !open)}
          className="min-h-12 min-w-12 rounded-lg px-3 font-medium hover:bg-white/10"
        >
          {menuOpen ? "Zapri" : "Meni"}
        </button>
      </header>
      {menuOpen ? (
        <div id="mobilni-meni" className="flex flex-col gap-4 bg-brand p-4 lg:hidden">
          {menu}
          {account}
        </div>
      ) : null}

      {/* Desktop: side menu */}
      <aside className="hidden w-64 shrink-0 flex-col gap-6 bg-brand p-4 lg:sticky lg:top-0 lg:flex lg:h-screen print:hidden">
        <span className="border-b-4 border-accent pb-3 text-lg font-extrabold tracking-tight text-white italic">
          AVTODIAGNOSTIKA
        </span>
        {menu}
        {account}
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8 print:p-0">
        <Outlet />
      </main>
    </div>
  );
}
