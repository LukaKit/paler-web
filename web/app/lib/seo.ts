import type { MetaDescriptor } from "react-router";

import type { NewsView, SiteView } from "./content.server";

/**
 * The address the site will live at; canonical links, share previews and the sitemap use it,
 * never *.web.app. scripts/sitemap.mjs and public/robots.txt repeat it (seo.test.ts checks).
 */
export const SITE_URL = "https://avtoservispaler.si";

const SITE_NAME = "Avtodiagnostika Paler";

/** Shown when a link is shared: public/deljenje.jpg, made by hand (docs/brand/share.html). */
const SHARE_IMAGE = `${SITE_URL}/deljenje.jpg`;

/** Everything a page's meta() puts in <head>. The home page has no title. */
export function seo(page: {
  title?: string;
  description: string;
  path: string;
  /** For news: the day it was published, "2026-12-10". */
  published?: string;
  /** Structured data (schema.org) for search engines. */
  data?: object;
}): MetaDescriptor[] {
  const title = page.title
    ? `${page.title} | ${SITE_NAME}`
    : `${SITE_NAME} | Avtomehanična delavnica, Murska Sobota`;
  const description = page.description.replace(/\s+/g, " ").trim();
  const url = `${SITE_URL}${page.path}`;
  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: "sl_SI" },
    { property: "og:type", content: page.published ? "article" : "website" },
    { property: "og:url", content: url },
    { property: "og:title", content: page.title ?? title },
    { property: "og:description", content: description },
    { property: "og:image", content: SHARE_IMAGE },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: "Avtodiagnostika, avtomehanična delavnica" },
    { name: "twitter:card", content: "summary_large_image" },
    ...(page.published ? [{ property: "article:published_time", content: page.published }] : []),
    ...(page.data ? [{ "script:ld+json": page.data }] : []),
  ];
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** The workshop for search engines: address, phone and opening hours, as shown on the page. */
export function businessData(site: SiteView) {
  return {
    "@context": "https://schema.org",
    "@type": "AutoRepair",
    "@id": `${SITE_URL}/#delavnica`,
    name: SITE_NAME,
    legalName: site.legalName,
    url: `${SITE_URL}/`,
    image: SHARE_IMAGE,
    telephone: site.phoneHref.replace("tel:", ""),
    ...(site.email ? { email: site.email } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: site.street,
      postalCode: site.postcode,
      addressLocality: site.town,
      addressCountry: "SI",
    },
    ...(site.map
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: site.map.lat,
            longitude: site.map.lng,
          },
        }
      : {}),
    openingHoursSpecification: site.days.flatMap(({ open, close }, index) =>
      open && close
        ? [
            {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: DAYS[index],
              opens: open,
              closes: close,
            },
          ]
        : [],
    ),
  };
}

export function newsData(item: NewsView) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: item.title,
    description: item.excerpt,
    datePublished: item.isoDate,
    image: SHARE_IMAGE,
    mainEntityOfPage: `${SITE_URL}/novice/${item.slug}/`,
    author: { "@type": "Organization", name: SITE_NAME, url: `${SITE_URL}/` },
    publisher: { "@id": `${SITE_URL}/#delavnica`, "@type": "AutoRepair", name: SITE_NAME },
  };
}
