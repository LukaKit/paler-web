import type { SiteView } from "../lib/content.server";

// Skeleton footer. The credit line with a link to the developer's website (kickoff
// 2026-12-18) is added once the owner sends its text and address.
export function SiteFooter({ site, year }: { site: SiteView; year: number }) {
  return (
    <footer className="mt-16 bg-brand text-white">
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-10 sm:grid-cols-2 sm:px-6">
        <address className="not-italic">
          <p className="font-semibold">{site.legalName}</p>
          <p>{site.street}</p>
          <p>
            {site.postcode} {site.town}
          </p>
        </address>
        <div>
          <p>
            Telefon:{" "}
            <a href={site.phoneHref} className="underline underline-offset-2">
              {site.phone}
            </a>
          </p>
          {site.email ? (
            <p>
              E-pošta:{" "}
              <a href={`mailto:${site.email}`} className="underline underline-offset-2">
                {site.email}
              </a>
            </p>
          ) : null}
        </div>
      </div>
      <p className="border-t border-white/20 px-4 py-4 text-center text-sm">
        © {year} {site.legalName}
      </p>
    </footer>
  );
}
