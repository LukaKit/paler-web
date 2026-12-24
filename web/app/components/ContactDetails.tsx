import type { SiteView } from "../lib/content.server";
import { MapOnClick } from "./MapOnClick";

/** Address, phone, opening hours and the map; on the home page and the contact page. */
export function ContactDetails({ site }: { site: SiteView }) {
  return (
    <div className="grid gap-10 lg:grid-cols-[2fr_3fr]">
      <div>
        <address className="text-xl text-white not-italic">
          {site.street}
          <br />
          {site.postcode} {site.town}
        </address>
        <p className="mt-4">
          Telefon:{" "}
          <a
            href={site.phoneHref}
            className="inline-block py-1 font-semibold text-white underline underline-offset-4"
          >
            {site.phone}
          </a>
        </p>
        {site.email ? (
          <p>
            E-pošta:{" "}
            <a
              href={`mailto:${site.email}`}
              className="inline-block py-1 text-white underline underline-offset-4"
            >
              {site.email}
            </a>
          </p>
        ) : null}
        <h3 className="mt-8 font-mono text-sm text-faint uppercase">Delovni čas</h3>
        <dl className="mt-2 max-w-sm">
          {site.openingHours.map((line) => (
            <div key={line.days} className="flex justify-between gap-6 border-b border-line py-2">
              <dt>{line.days}</dt>
              <dd className="text-white">{line.hours}</dd>
            </div>
          ))}
        </dl>
        {site.openingNote ? <p className="mt-3 text-base text-muted">{site.openingNote}</p> : null}
      </div>
      <MapOnClick query={site.mapQuery} />
    </div>
  );
}
