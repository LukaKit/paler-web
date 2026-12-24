import {
  type QueryDocumentSnapshot,
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  updateDoc,
  where,
} from "firebase/firestore/lite";

import {
  COLLECTIONS,
  CONTENT_LIMITS,
  type NewsInput,
  type NewsItem,
  type Page,
  type PageId,
  type PageInput,
  SITE_SETTINGS_ID,
  type SiteInput,
  type SiteSettings,
  slugify,
} from "@paler/shared";

import { getFirebase } from "./firebase";
import { publishSite } from "./publish";
import { stamp } from "./stamp";

// Reads and writes of the website content. firestore.rules checks every write again.

// ---- Dates ---------------------------------------------------------------------------------

/** "2026-12-24" → noon UTC, which is the same day in Slovenia all year. */
export function dayToDate(day: string): Date {
  return new Date(`${day}T12:00:00Z`);
}

export function dateToDay(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Europe/Ljubljana",
  }).format(date);
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("sl-SI", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    timeZone: "Europe/Ljubljana",
  }).format(date);
}

// ---- News ----------------------------------------------------------------------------------

export const NEWS_PAGE_SIZE = 20;

export interface NewsRow {
  id: string;
  title: string;
  date: string;
  published: boolean;
}

export type NewsCursor = QueryDocumentSnapshot;

/** One page of news, newest first; `next` is null on the last page. */
export async function listNews(
  after?: NewsCursor,
): Promise<{ rows: NewsRow[]; next: NewsCursor | null }> {
  const { db } = await getFirebase();
  const snapshot = await getDocs(
    query(
      collection(db, COLLECTIONS.news),
      orderBy("date", "desc"),
      ...(after ? [startAfter(after)] : []),
      limit(NEWS_PAGE_SIZE + 1),
    ),
  );
  const docs = snapshot.docs.slice(0, NEWS_PAGE_SIZE);
  return {
    rows: docs.map((item) => {
      const data = item.data() as NewsItem;
      return {
        id: item.id,
        title: data.title,
        date: formatDate(data.date.toDate()),
        published: data.published,
      };
    }),
    next: snapshot.docs.length > NEWS_PAGE_SIZE ? docs[docs.length - 1] : null,
  };
}

/** The saved state the next save builds on. */
export interface SavedNews {
  id: string;
  slug: string;
  published: boolean;
}

export async function loadNews(id: string): Promise<{ input: NewsInput; saved: SavedNews } | null> {
  const { db } = await getFirebase();
  const snapshot = await getDoc(doc(db, COLLECTIONS.news, id));
  if (!snapshot.exists()) return null;
  const { title, excerpt, body, published, date, slug } = snapshot.data() as NewsItem;
  return {
    input: { title, excerpt, body, published, day: dateToDay(date.toDate()) },
    saved: { id, slug, published },
  };
}

/** The first free of "naslov", "naslov-2", "naslov-3" …, within the length limit. */
export function firstFreeSlug(title: string, isTaken: (slug: string) => boolean): string {
  const base = slugify(title);
  for (let number = 1; ; number++) {
    const suffix = number === 1 ? "" : `-${number}`;
    const cut = base.slice(0, CONTENT_LIMITS.slug - suffix.length).replace(/-$/, "");
    if (!isTaken(cut + suffix)) return cut + suffix;
  }
}

async function freeSlug(title: string, ownId: string | undefined): Promise<string> {
  const { db } = await getFirebase();
  const base = slugify(title);
  // Everything that starts with the base: "-" and letters sort before "~".
  const start = base.slice(0, CONTENT_LIMITS.slug - 4);
  const snapshot = await getDocs(
    query(
      collection(db, COLLECTIONS.news),
      where("slug", ">=", start),
      where("slug", "<=", `${start}~`),
      limit(200),
    ),
  );
  const taken = new Set(
    snapshot.docs.filter((item) => item.id !== ownId).map((item) => (item.data() as NewsItem).slug),
  );
  return firstFreeSlug(title, (slug) => taken.has(slug));
}

/**
 * Saves a news item and returns its new saved state. The address follows the title only while
 * the item is a draft: the address of a published item stays, so links to it keep working.
 */
export async function saveNews(input: NewsInput, saved: SavedNews | null): Promise<SavedNews> {
  const { db } = await getFirebase();
  const slug = saved?.published ? saved.slug : await freeSlug(input.title, saved?.id);
  const stamps = await stamp();
  const data = {
    title: input.title.trim(),
    slug,
    date: Timestamp.fromDate(dayToDate(input.day)),
    excerpt: input.excerpt.trim(),
    body: input.body,
    published: input.published,
    ...stamps,
  };
  if (saved) {
    await updateDoc(doc(db, COLLECTIONS.news, saved.id), data);
    // Also when it was just withdrawn: it has to disappear from the site.
    if (saved.published || input.published) void publishSite();
    return { id: saved.id, slug, published: input.published };
  }
  const created = await addDoc(collection(db, COLLECTIONS.news), {
    ...data,
    createdAt: stamps.updatedAt,
    createdBy: stamps.updatedBy,
  });
  if (input.published) void publishSite();
  return { id: created.id, slug, published: input.published };
}

export async function deleteNews({ id, published }: SavedNews): Promise<void> {
  const { db } = await getFirebase();
  await deleteDoc(doc(db, COLLECTIONS.news, id));
  if (published) void publishSite();
}

// ---- Pages and settings ----------------------------------------------------------------------

export async function loadPage(id: PageId): Promise<PageInput | null> {
  const { db } = await getFirebase();
  const snapshot = await getDoc(doc(db, COLLECTIONS.pages, id));
  if (!snapshot.exists()) return null;
  const { title, intro, body, services } = snapshot.data() as Page;
  return { title, intro, body, services };
}

export async function savePage(id: PageId, input: PageInput): Promise<void> {
  const { db } = await getFirebase();
  await updateDoc(doc(db, COLLECTIONS.pages, id), {
    title: input.title.trim(),
    intro: input.intro.trim(),
    body: input.body,
    services: input.services.map(({ name, text }) => ({ name: name.trim(), text: text.trim() })),
    ...(await stamp()),
  });
  void publishSite();
}

export async function loadSite(): Promise<SiteInput | null> {
  const { db } = await getFirebase();
  const snapshot = await getDoc(doc(db, COLLECTIONS.settings, SITE_SETTINGS_ID));
  if (!snapshot.exists()) return null;
  const data = snapshot.data() as SiteSettings;
  return {
    name: data.name,
    legalName: data.legalName,
    street: data.street,
    postcode: data.postcode,
    town: data.town,
    phone: data.phone,
    email: data.email,
    openingHours: data.openingHours,
    openingNote: data.openingNote,
    map: data.map,
  };
}

export async function saveSite(input: SiteInput): Promise<void> {
  const { db } = await getFirebase();
  await updateDoc(doc(db, COLLECTIONS.settings, SITE_SETTINGS_ID), {
    ...input,
    ...(await stamp()),
  });
  void publishSite();
}
