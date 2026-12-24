import { useState } from "react";
import { Link, useLocation } from "react-router";

import logo from "../assets/logo-light.webp";

const LINKS = [
  { to: "/storitve/", label: "Storitve" },
  { to: "/novice/", label: "Novice" },
  { to: "/o-nas/", label: "O nas" },
  { to: "/kontakt/", label: "Kontakt" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  // Prerendered paths have no trailing slash, browser addresses do; NavLink would treat them
  // as different pages, so the current page is worked out here.
  const pathname = `${useLocation().pathname.replace(/\/$/, "")}/`;
  const current = (to: string) =>
    pathname === to ? "page" : pathname.startsWith(to) ? "true" : undefined;

  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-8 px-4 py-3 sm:px-6 sm:py-4">
        <Link to="/" onClick={close}>
          <img
            src={logo}
            alt="Avtodiagnostika, Danijel Paler s.p. – domov"
            width={720}
            height={372}
            className="h-auto w-[170px] sm:w-[240px]"
          />
        </Link>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="glavni-meni"
          onClick={() => setOpen(!open)}
          className="min-h-12 cursor-pointer rounded border border-[#5c6063] px-5 font-semibold text-white md:hidden"
        >
          {open ? "Zapri" : "Meni"}
        </button>
        <nav
          id="glavni-meni"
          aria-label="Glavni meni"
          className={`${open ? "block" : "hidden"} w-full md:block md:w-auto`}
        >
          <ul className="flex flex-col pt-3 pb-2 md:flex-row md:gap-7 md:p-0">
            {LINKS.map(({ to, label }) => (
              <li key={to} className="border-t border-line md:border-0">
                <Link
                  to={to}
                  aria-current={current(to)}
                  onClick={close}
                  className="block py-3 text-lg text-ink decoration-accent decoration-2 underline-offset-8 hover:text-white hover:underline [&[aria-current]]:text-white [&[aria-current]]:underline md:text-base"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
