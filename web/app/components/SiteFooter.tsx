import { Link } from "react-router";

import logo from "../assets/logo-light.webp";
import developerLogo from "../assets/luka-kit.webp";
import type { SiteView } from "../lib/content.server";

export function SiteFooter({ site, year }: { site: SiteView; year: number }) {
  return (
    <footer className="border-t border-line text-[15px] text-faint">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-10 gap-y-4 px-4 py-9 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <img
            src={logo}
            alt=""
            width={720}
            height={372}
            loading="lazy"
            className="h-auto w-[180px]"
          />
          <p>
            © {year} {site.legalName}
            <br />
            {site.street}, {site.postcode} {site.town}
          </p>
        </div>
        <Link
          to="/politika-zasebnosti/"
          className="py-2 text-ink underline underline-offset-2 hover:text-white"
        >
          Politika zasebnosti
        </Link>
        <a
          href="https://lukakit.si/"
          rel="nofollow"
          className="inline-flex items-center gap-x-4 underline-offset-2 hover:underline"
        >
          <span className="whitespace-nowrap">
            Izdelava spletne strani
            <br />
            <span className="font-semibold text-ink">Luka Kit s.p.</span>
          </span>
          <img
            src={developerLogo}
            alt=""
            width={180}
            height={56}
            loading="lazy"
            className="h-12 w-auto sm:h-14"
          />
        </a>
      </div>
    </footer>
  );
}
