// Public website content (kickoff 2026-12-19): a classic presentation site for a car
// mechanic, no price list, and simple news. The public reads only `published == true`
// documents; the build reads them with the Admin SDK. firestore.rules repeats these shapes
// and limits; the rules tests check both agree.

import { EMAIL, type Errors, type TimestampLike, tooLong } from "./workshop";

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

// ---- Validation (staff app forms) -----------------------------------------------------------

function dropEmpty<T>(errors: Errors<T>): Errors<T> {
  for (const key of Object.keys(errors) as (keyof T)[]) if (!errors[key]) delete errors[key];
  return errors;
}

/** A news item as the form holds it; `day` is "2026-12-24". */
export type NewsInput = Pick<NewsItem, "title" | "excerpt" | "body" | "published"> & {
  day: string;
};

/** A draft only needs a title and a date; a published item must be complete. */
export function validateNews(input: NewsInput): Errors<NewsInput> {
  const errors: Errors<NewsInput> = {};
  if (!input.title.trim()) errors.title = "Vpišite naslov.";
  else if (!slugify(input.title)) errors.title = "Naslov mora vsebovati črke ali številke.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.day)) errors.day = "Izberite datum.";
  if (input.published && !input.excerpt.trim()) errors.excerpt = "Pred objavo vpišite povzetek.";
  if (input.published && !input.body.trim()) errors.body = "Pred objavo vpišite vsebino.";
  errors.title ??= tooLong(input.title, CONTENT_LIMITS.title);
  errors.excerpt ??= tooLong(input.excerpt, CONTENT_LIMITS.excerpt);
  errors.body ??= tooLong(input.body, CONTENT_LIMITS.body);
  return dropEmpty(errors);
}

export type PageInput = Pick<Page, "title" | "intro" | "body" | "services">;

/** Errors of the page's own fields; `services` is one message for the whole list. */
export function validatePage(input: PageInput): Errors<PageInput> {
  const errors: Errors<PageInput> = {};
  if (!input.title.trim()) errors.title = "Vpišite naslov.";
  errors.title ??= tooLong(input.title, CONTENT_LIMITS.title);
  errors.intro = tooLong(input.intro, CONTENT_LIMITS.intro);
  errors.body = tooLong(input.body, CONTENT_LIMITS.body);
  if (input.services.length > CONTENT_LIMITS.services) {
    errors.services = `Storitev je lahko največ ${CONTENT_LIMITS.services}.`;
  } else if (input.services.some((service) => !service.name.trim())) {
    errors.services = "Vsaka storitev mora imeti ime.";
  } else if (new Set(input.services.map((s) => s.name.trim())).size < input.services.length) {
    errors.services = "Dve storitvi imata enako ime.";
  } else if (
    input.services.some(
      (service) =>
        service.name.length > CONTENT_LIMITS.serviceName ||
        service.text.length > CONTENT_LIMITS.serviceText,
    )
  ) {
    errors.services = "Ime ali opis storitve je predolg.";
  }
  return dropEmpty(errors);
}

export type SiteInput = Omit<SiteSettings, "published" | keyof ContentStamps>;

export function validateSite(input: SiteInput): Errors<SiteInput> {
  const errors: Errors<SiteInput> = {};
  if (!input.name.trim()) errors.name = "Vpišite ime.";
  if (!input.legalName.trim()) errors.legalName = "Vpišite uradno ime.";
  if (!input.phone.trim()) errors.phone = "Vpišite telefon.";
  if (input.email && !EMAIL.test(input.email)) errors.email = "E-naslov ni pravilen.";
  const limits = {
    name: 120,
    legalName: 150,
    street: 120,
    postcode: 10,
    town: 60,
    phone: 40,
    email: 120,
    openingNote: CONTENT_LIMITS.openingNote,
  };
  for (const field of Object.keys(limits) as (keyof typeof limits)[]) {
    errors[field] ??= tooLong(input[field], limits[field]);
  }
  const wrong = input.openingHours.findIndex(
    ({ open, close }) =>
      (open || close) && !(TIME_PATTERN.test(open) && TIME_PATTERN.test(close) && open < close),
  );
  if (wrong >= 0) {
    errors.openingHours = `${WEEKDAYS[wrong]}: vpišite začetek in konec, konec mora biti po začetku.`;
  }
  return dropEmpty(errors);
}

/** "46.6581, 16.1610", as copied from Google Maps; null when it is not a place on Earth. */
export function parseCoordinates(text: string): { lat: number; lng: number } | null {
  const match = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(text);
  if (!match) return null;
  const [lat, lng] = [Number(match[1]), Number(match[2])];
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}
