import {
  COLLECTIONS,
  type NewsItem,
  type OpeningDay,
  type Page,
  type PageId,
  SITE_SETTINGS_ID,
  type Service,
  type SiteSettings,
  groupOpeningHours,
  phoneHref,
} from "@paler/shared";

import { firestore } from "./firebase.server";
import { renderMarkdown } from "./markdown.server";

export interface SiteView {
  name: string;
  legalName: string;
  street: string;
  postcode: string;
  town: string;
  phone: string;
  phoneHref: string;
  email: string;
  openingHours: { days: string; hours: string }[];
  openingNote: string;
  /** Seven days, Monday first, for search engines. */
  days: OpeningDay[];
  map: SiteSettings["map"];
  /** What the map shows: the pin when it is set, else the address. */
  mapQuery: string;
}

export interface PageView {
  title: string;
  intro: string;
  bodyHtml: string;
  services: Service[];
}

export interface NewsTeaser {
  title: string;
  slug: string;
  /** "10. 12. 2026" */
  date: string;
  /** "2026-12-10", for <time dateTime>. */
  isoDate: string;
  excerpt: string;
}

export interface NewsView extends NewsTeaser {
  bodyHtml: string;
}

/** Reads a document that must exist; a missing one fails the build instead of shipping a broken page. */
async function required<T>(path: string): Promise<T> {
  const snapshot = await firestore().doc(path).get();
  if (!snapshot.exists) {
    throw new Error(`Manjka dokument ${path}. Lokalno ga ustvari \`npm run seed\`.`);
  }
  return snapshot.data() as T;
}

export function toSiteView(site: SiteSettings): SiteView {
  return {
    name: site.name,
    legalName: site.legalName,
    street: site.street,
    postcode: site.postcode,
    town: site.town,
    phone: site.phone,
    phoneHref: phoneHref(site.phone),
    email: site.email,
    openingHours: groupOpeningHours(site.openingHours),
    openingNote: site.openingNote,
    days: site.openingHours.map(({ open, close }) => ({ open, close })),
    map: site.map && { lat: site.map.lat, lng: site.map.lng },
    mapQuery: site.map
      ? `${site.map.lat},${site.map.lng}`
      : `${site.street}, ${site.postcode} ${site.town}`,
  };
}

let site: Promise<SiteView> | undefined;

/** The business details; read once per build (every page needs them). */
export function getSite(): Promise<SiteView> {
  const load = async () =>
    toSiteView(await required<SiteSettings>(`${COLLECTIONS.settings}/${SITE_SETTINGS_ID}`));
  // `npm run dev` is a long-running server: show edits on the next page load.
  if (import.meta.env?.DEV) return load();
  site ??= load();
  return site;
}

export async function getPage(id: PageId): Promise<PageView> {
  const page = await required<Page>(`${COLLECTIONS.pages}/${id}`);
  // Pages are fixed parts of the site: an unpublished one must not slip out or leave a hole.
  if (!page.published) throw new Error(`Stran pages/${id} ni objavljena.`);
  return {
    title: page.title,
    intro: page.intro,
    bodyHtml: renderMarkdown(page.body),
    services: page.services.map(({ name, text }) => ({ name, text })),
  };
}

// Dates are shown as in Slovenia, whatever the time zone of the build machine.
const timeZone = "Europe/Ljubljana";

export function toNewsView(item: NewsItem): NewsView {
  const date = item.date.toDate();
  return {
    title: item.title,
    slug: item.slug,
    date: new Intl.DateTimeFormat("sl-SI", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
      timeZone,
    }).format(date),
    isoDate: new Intl.DateTimeFormat("en-CA", { dateStyle: "short", timeZone }).format(date),
    excerpt: item.excerpt,
    bodyHtml: renderMarkdown(item.body),
  };
}

async function loadNews(): Promise<NewsView[]> {
  const snapshot = await firestore()
    .collection(COLLECTIONS.news)
    .where("published", "==", true)
    .get();
  return snapshot.docs
    .map((doc) => doc.data() as NewsItem)
    .sort((a, b) => b.date.toDate().getTime() - a.date.toDate().getTime())
    .map(toNewsView);
}

let news: Promise<NewsView[]> | undefined;

function allNews(): Promise<NewsView[]> {
  if (import.meta.env?.DEV) return loadNews();
  news ??= loadNews();
  return news;
}

/** Published news, newest first, without the bodies. */
export async function getNews(limit?: number): Promise<NewsTeaser[]> {
  return (await allNews())
    .slice(0, limit)
    .map(({ title, slug, date, isoDate, excerpt }) => ({ title, slug, date, isoDate, excerpt }));
}

export async function getNewsItem(slug: string): Promise<NewsView | null> {
  return (await allNews()).find((item) => item.slug === slug) ?? null;
}

/**
 * React Router refuses to build a page type with no pages, so with no published news one
 * stand-in page is built; scripts/not-found.mjs removes it.
 */
export const NO_NEWS_SLUG = "ni-novic";

export async function getNewsPaths(): Promise<string[]> {
  const slugs = (await allNews()).map((item) => item.slug);
  return (slugs.length ? slugs : [NO_NEWS_SLUG]).map((slug) => `/novice/${slug}`);
}
