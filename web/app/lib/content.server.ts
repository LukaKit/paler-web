import {
  COLLECTIONS,
  SITE_SETTINGS_ID,
  type SiteSettings,
  groupOpeningHours,
  phoneHref,
} from "@paler/shared";

import { firestore } from "./firebase.server";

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
  };
}

let site: Promise<SiteView> | undefined;

/** The business details; read once per build (every page needs them). */
export function getSite(): Promise<SiteView> {
  const load = async () =>
    toSiteView(await required<SiteSettings>(`${COLLECTIONS.settings}/${SITE_SETTINGS_ID}`));
  // `npm run dev` is a long-running server: show edits on the next page load.
  if (import.meta.env.DEV) return load();
  site ??= load();
  return site;
}
