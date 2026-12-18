// Firestore collection names, enum values and limits. firestore.rules and storage.rules
// repeat some of them (rules can't import code); the rules tests check both stay in sync.
// Draft from CLAUDE.md and the kickoff (customers and vehicles: decision D); the fields
// come with the data model (KICKOFF step 2).

export const COLLECTIONS = {
  // Public website content (published documents only)
  news: "news",
  pages: "pages",
  settings: "settings",
  // Staff only, never public
  customers: "customers",
  vehicles: "vehicles",
  workSheets: "workSheets",
  carMakes: "carMakes",
  counters: "counters",
  contactMessages: "contactMessages",
  privateSettings: "privateSettings",
  users: "users",
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];

/** Collections the public site reads at build time (published documents only). */
export const PUBLIC_CONTENT_COLLECTIONS = [
  COLLECTIONS.news,
  COLLECTIONS.pages,
  COLLECTIONS.settings,
] as const;

/** Public business details (`settings/site`). */
export const SITE_SETTINGS_ID = "site";

/** The local emulator-only project. Production is never named in the repository. */
export const DEMO_PROJECT = "demo-paler";

/** Region of Firestore, Storage and every Cloud Function. */
export const REGION = "europe-west3";

/**
 * Local emulator ports (firebase.json). Paler has its own set so it can run next to the
 * other projects' emulators on the same machine (KICKOFF section 7, Process).
 */
export const EMULATOR_PORTS = {
  auth: 9390,
  firestore: 8285,
  storage: 9391,
  functions: 5201,
  hosting: 5202,
  ui: 4200,
} as const;
