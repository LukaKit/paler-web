import { Link } from "react-router";

import type { Route } from "./+types/home";
import hands1600 from "../assets/hands-1600.webp";
import hands800 from "../assets/hands-800.webp";
import laptop1200 from "../assets/laptop-1200.webp";
import laptop640 from "../assets/laptop-640.webp";
import workshop1200 from "../assets/workshop-1200.webp";
import workshop640 from "../assets/workshop-640.webp";
import { ContactDetails } from "../components/ContactDetails";
import { NewsList } from "../components/NewsList";
import { ServiceGrid } from "../components/ServiceGrid";
import { getNews, getPage, getSite } from "../lib/content.server";
import { businessData, seo } from "../lib/seo";

export async function loader() {
  const [site, home, services, news] = await Promise.all([
    getSite(),
    getPage("home"),
    getPage("services"),
    getNews(3),
  ]);
  return { site, home, services, news };
}

export function meta({ data }: Route.MetaArgs) {
  return seo({
    description: data?.home.intro ?? "",
    path: "/",
    data: data && businessData(data.site),
  });
}

// Temporary stock photos (docs/brand/photos.md) until the workshop sends its own.
const PHOTOS = [
  {
    label: "Delavnica",
    alt: "Svetla delavnica z vozili na dvigalih",
    small: workshop640,
    large: workshop1200,
  },
  {
    label: "Diagnostika",
    alt: "Mehanik z računalnikom v delavnici",
    small: laptop640,
    large: laptop1200,
  },
];

const section = "mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-24";
const heading = "text-3xl font-bold text-white sm:text-[42px] sm:leading-tight";
const more = "py-2 font-semibold text-accent underline-offset-4 hover:underline";

export default function Home({ loaderData }: Route.ComponentProps) {
  const { site, home, services, news } = loaderData;
  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <img
          src={hands1600}
          srcSet={`${hands800} 800w, ${hands1600} 1600w`}
          sizes="100vw"
          alt=""
          fetchPriority="high"
          className="absolute inset-0 size-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-linear-to-r from-ground from-20% to-ground/40" />
        <svg
          viewBox="0 0 1440 300"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-x-0 bottom-6 h-32 w-full sm:bottom-10 sm:h-60"
        >
          <polyline
            points="0,200 520,200 560,200 590,90 630,290 680,10 720,200 1440,200"
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className="relative mx-auto max-w-[1200px] px-4 pt-14 pb-44 sm:px-6 sm:pt-24 sm:pb-72">
          <p className="font-mono text-[13px] tracking-wider text-accent uppercase sm:text-[15px]">
            &gt; Diagnostika · Servis · Popravila
          </p>
          <h1 className="mt-5 max-w-[880px] text-[clamp(2.4rem,5.6vw,4.5rem)] leading-[1.05] font-bold text-white">
            {home.title}
          </h1>
          <p className="mt-6 max-w-[600px] text-ink sm:text-xl">{home.intro}</p>
          <div className="mt-9 flex flex-wrap gap-3.5">
            <a
              href={site.phoneHref}
              className="rounded bg-accent px-7 py-4 text-[19px] leading-tight font-bold text-ground hover:bg-white"
            >
              Pokličite {site.phone}
            </a>
            <a
              href="#kontakt"
              className="rounded border border-[#5c6063] bg-ground/60 px-7 py-4 text-[19px] leading-tight font-semibold text-white hover:border-white"
            >
              Kje smo
            </a>
          </div>
        </div>
      </section>

      <section aria-label="Osnovni podatki" className="border-b border-line bg-band">
        <dl className="mx-auto grid max-w-[1200px] gap-x-8 gap-y-5 px-4 py-7 text-[17px] sm:grid-cols-2 sm:px-6 lg:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
          <Fact label="Naslov">
            {site.street}, {site.town}
          </Fact>
          {site.openingHours.map((line) => (
            <Fact key={line.days} label={line.days}>
              {line.hours}
            </Fact>
          ))}
          <Fact label="Telefon">
            <a href={site.phoneHref} className="underline underline-offset-4">
              {site.phone}
            </a>
          </Fact>
        </dl>
      </section>

      <section className={section}>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className={heading}>{services.title}</h2>
          <Link to="/storitve/" className={more}>
            Več o storitvah →
          </Link>
        </div>
        <p className="mt-3 mb-10 max-w-2xl text-muted">{services.intro}</p>
        <ServiceGrid services={services.services} heading="h3" />
        <div className="mt-16 grid gap-5 md:grid-cols-2">
          {PHOTOS.map((photo) => (
            <figure key={photo.label} className="relative">
              <img
                src={photo.large}
                srcSet={`${photo.small} 640w, ${photo.large} 1200w`}
                sizes="(min-width: 1200px) 566px, (min-width: 768px) 50vw, 100vw"
                alt={photo.alt}
                loading="lazy"
                className="aspect-16/10 w-full rounded-md object-cover brightness-85 grayscale-40"
              />
              <figcaption className="absolute bottom-3.5 left-4 rounded-sm bg-ground/80 px-2.5 py-1 font-mono text-[13px] text-white uppercase">
                {photo.label}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {news.length ? (
        <div className="border-t border-line">
          <section className={section}>
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
              <h2 className={heading}>Novice</h2>
              <Link to="/novice/" className={more}>
                Vse novice →
              </Link>
            </div>
            <NewsList news={news} heading="h3" />
          </section>
        </div>
      ) : null}

      <div className="border-t border-line bg-band">
        <section id="kontakt" className={section}>
          <h2 className={`${heading} mb-6`}>Kontakt</h2>
          <ContactDetails site={site} />
        </section>
      </div>
    </>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-mono text-[13px] text-faint uppercase">{label}</dt>
      <dd className="mt-1 text-white">{children}</dd>
    </div>
  );
}
