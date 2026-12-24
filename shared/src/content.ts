// Public website content (kickoff 2026-12-19): a classic presentation site for a car
// mechanic, no price list, and simple news. The public reads only `published == true`
// documents; the build reads them with the Admin SDK. firestore.rules repeats these shapes
// and limits; the rules tests check both agree.

import type { TimestampLike } from "./workshop";

export const CONTENT_LIMITS = {
  title: 150,
  slug: 100,
  excerpt: 400,
  body: 20000,
  intro: 1000,
  serviceName: 80,
  serviceText: 600,
  services: 40,
  openingNote: 300,
} as const;

/** Who last changed a content document and when; set by the app, checked by the rules. */
export interface ContentStamps {
  updatedAt: TimestampLike;
  updatedBy: string;
}

// ---- News -------------------------------------------------------------------------------

/** `news/{id}` */
export interface NewsItem extends ContentStamps {
  title: string;
  /** Address of the news page: /novice/<slug>/. Lower case letters, digits and dashes. */
  slug: string;
  /** Publish date shown on the site and used for ordering. */
  date: TimestampLike;
  excerpt: string;
  /** Body text in Markdown (headings, lists, links, bold). */
  body: string;
  published: boolean;
  createdAt: TimestampLike;
  createdBy: string;
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Address part from a title: "Zimske pnevmatike – kdaj?" → "zimske-pnevmatike-kdaj". */
export function slugify(title: string): string {
  return title
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, CONTENT_LIMITS.slug)
    .replace(/-$/, "");
}

// ---- Pages (singletons) -----------------------------------------------------------------

/** Singleton documents in `pages`, created by the seed; the staff app only edits them. */
export const PAGE_IDS = ["home", "services", "about", "contact", "privacy"] as const;
export type PageId = (typeof PAGE_IDS)[number];

export interface Service {
  name: string;
  text: string;
}

/** `pages/{id}`: every page has a title, a short intro and a Markdown body. */
export interface Page extends ContentStamps {
  title: string;
  intro: string;
  body: string;
  /** The list of services; used on `services` (and shown on `home`), empty elsewhere. */
  services: Service[];
  published: boolean;
}

// ---- Site settings ------------------------------------------------------------------------

/** Public business details (`settings/site`). */
export const SITE_SETTINGS_ID = "site";

/** One day's opening hours, "HH:MM"; both empty means closed. Monday first. */
export interface OpeningDay {
  open: string;
  close: string;
}

export const WEEKDAYS = [
  "Ponedeljek",
  "Torek",
  "Sreda",
  "Četrtek",
  "Petek",
  "Sobota",
  "Nedelja",
] as const;

export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** `settings/site`: shown in the header, footer, contact page and structured data. */
export interface SiteSettings extends ContentStamps {
  /** Trading name, as on the logo. */
  name: string;
  /** Registered name and legal form, for the footer and the privacy policy. */
  legalName: string;
  street: string;
  postcode: string;
  town: string;
  phone: string;
  /** Empty until the owner sends it. */
  email: string;
  /** Seven days, Monday first. */
  openingHours: OpeningDay[];
  /** E.g. "Ob praznikih zaprto." */
  openingNote: string;
  /** Map pin; null until set. */
  map: { lat: number; lng: number } | null;
  published: boolean;
}

/** "08:00" → "8.00", the Slovenian way of writing times. */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(":");
  return `${Number(hours)}.${minutes}`;
}

/**
 * Opening hours grouped for display: consecutive days with the same hours share a line,
 * e.g. [{ days: "Ponedeljek–Petek", hours: "7.00–16.00" }, { days: "Sobota–Nedelja", hours: "Zaprto" }].
 */
export function groupOpeningHours(days: readonly OpeningDay[]): { days: string; hours: string }[] {
  const lines: { from: number; to: number; hours: string }[] = [];
  days.forEach((day, index) => {
    const hours =
      day.open && day.close ? `${formatTime(day.open)}–${formatTime(day.close)}` : "Zaprto";
    const last = lines.at(-1);
    if (last && last.hours === hours && last.to === index - 1) last.to = index;
    else lines.push({ from: index, to: index, hours });
  });
  return lines.map(({ from, to, hours }) => ({
    days: from === to ? WEEKDAYS[from] : `${WEEKDAYS[from]}–${WEEKDAYS[to]}`,
    hours,
  }));
}

/** `tel:` link for a Slovenian phone number written with spaces or slashes. */
export function phoneHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return `tel:${digits}`;
  if (digits.startsWith("00")) return `tel:+${digits.slice(2)}`;
  if (digits.startsWith("0")) return `tel:+386${digits.slice(1)}`;
  return `tel:${digits}`;
}
