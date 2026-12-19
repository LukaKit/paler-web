import {
  type RulesTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

import { CONTENT_LIMITS, PAGE_IDS } from "../../../shared/src";
import { VISITORS, type Visitor, as, createTestEnv } from "./setup";

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await createTestEnv();
});
beforeEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

const EDITORS: Visitor[] = ["editor", "admin"];
const NOT_EDITORS: Visitor[] = ["anonymous", "user", "mechanic"];

const db = (visitor: Visitor) => as(env, visitor).firestore();
const past = Timestamp.fromDate(new Date("2026-01-01"));

async function seed(path: string, data: Record<string, unknown>) {
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), path), data);
  });
}

// ---- News ---------------------------------------------------------------------------------

function newNews(visitor: Visitor, overrides: Record<string, unknown> = {}) {
  return {
    title: "Zimske pnevmatike (primer)",
    slug: "zimske-pnevmatike",
    date: Timestamp.fromDate(new Date("2026-12-01")),
    excerpt: "Kdaj je čas za menjavo.",
    body: "Besedilo **novice**.",
    published: true,
    createdAt: serverTimestamp(),
    createdBy: `${visitor}-uid`,
    updatedAt: serverTimestamp(),
    updatedBy: `${visitor}-uid`,
    ...overrides,
  };
}

const stored = (data: Record<string, unknown>) => ({
  ...data,
  createdAt: past,
  createdBy: "someone-else",
  updatedAt: past,
  updatedBy: "someone-else",
});

describe("news: reading", () => {
  beforeEach(async () => {
    await seed("news/published", stored(newNews("editor")));
    await seed("news/draft", stored(newNews("editor", { published: false, slug: "osnutek" })));
  });

  for (const visitor of VISITORS) {
    it(`${visitor} reads published news, also as a filtered list`, async () => {
      await assertSucceeds(getDoc(doc(db(visitor), "news/published")));
      await assertSucceeds(
        getDocs(query(collection(db(visitor), "news"), where("published", "==", true))),
      );
    });
  }

  for (const visitor of NOT_EDITORS) {
    it(`${visitor} can't read drafts or list unfiltered`, async () => {
      await assertFails(getDoc(doc(db(visitor), "news/draft")));
      await assertFails(getDocs(collection(db(visitor), "news")));
    });
  }

  for (const visitor of EDITORS) {
    it(`${visitor} reads drafts and lists everything`, async () => {
      await assertSucceeds(getDoc(doc(db(visitor), "news/draft")));
      await assertSucceeds(getDocs(collection(db(visitor), "news")));
    });
  }
});

describe("news: writing", () => {
  const create = (visitor: Visitor, data: Record<string, unknown>) =>
    setDoc(doc(collection(db(visitor), "news")), data);

  for (const visitor of EDITORS) {
    it(`${visitor} creates and updates news`, async () => {
      await assertSucceeds(create(visitor, newNews(visitor)));
      await seed("news/n1", stored(newNews("editor")));
      await assertSucceeds(
        updateDoc(doc(db(visitor), "news/n1"), {
          published: false,
          updatedAt: serverTimestamp(),
          updatedBy: `${visitor}-uid`,
        }),
      );
    });
  }

  for (const visitor of NOT_EDITORS) {
    it(`${visitor} can't write news`, async () => {
      await assertFails(create(visitor, newNews(visitor)));
    });
  }

  it("only an admin deletes", async () => {
    await seed("news/n1", stored(newNews("editor")));
    await assertFails(deleteDoc(doc(db("editor"), "news/n1")));
    await assertSucceeds(deleteDoc(doc(db("admin"), "news/n1")));
  });

  it("checks title, slug, date, sizes and fields", async () => {
    const bad = (overrides: Record<string, unknown>) =>
      assertFails(create("editor", newNews("editor", overrides)));
    await bad({ title: " " });
    await bad({ title: "x".repeat(CONTENT_LIMITS.title + 1) });
    await bad({ slug: "Zimske pnevmatike" });
    await bad({ slug: "-zimske" });
    await bad({ slug: "x".repeat(CONTENT_LIMITS.slug + 1) });
    await bad({ date: "2026-12-01" });
    await bad({ excerpt: "x".repeat(CONTENT_LIMITS.excerpt + 1) });
    await bad({ body: "x".repeat(CONTENT_LIMITS.body + 1) });
    await bad({ published: "da" });
    await bad({ photo: "x.jpg" });
    await bad({ createdBy: "admin-uid" });
    await assertSucceeds(
      create("editor", newNews("editor", { body: "x".repeat(CONTENT_LIMITS.body) })),
    );
  });

  it("never changes who created a news item", async () => {
    await seed("news/n1", stored(newNews("editor")));
    await assertFails(
      updateDoc(doc(db("editor"), "news/n1"), {
        createdBy: "editor-uid",
        updatedAt: serverTimestamp(),
        updatedBy: "editor-uid",
      }),
    );
  });
});

// ---- Pages --------------------------------------------------------------------------------

function page(visitor: Visitor, overrides: Record<string, unknown> = {}) {
  return {
    title: "Storitve",
    intro: "Kratek uvod.",
    body: "",
    services: [{ name: "Diagnostika", text: "Računalniška diagnostika." }],
    published: true,
    updatedAt: serverTimestamp(),
    updatedBy: `${visitor}-uid`,
    ...overrides,
  };
}

describe("pages", () => {
  beforeEach(async () => {
    await seed("pages/services", { ...page("admin"), updatedAt: past });
    await seed("pages/privacy", { ...page("admin"), published: false, updatedAt: past });
  });

  for (const visitor of VISITORS) {
    it(`${visitor} reads a published page`, async () => {
      await assertSucceeds(getDoc(doc(db(visitor), "pages/services")));
    });
  }

  it("hides unpublished pages from the public", async () => {
    await assertFails(getDoc(doc(db("anonymous"), "pages/privacy")));
    await assertSucceeds(getDoc(doc(db("editor"), "pages/privacy")));
  });

  for (const visitor of EDITORS) {
    it(`${visitor} edits a page`, async () => {
      await assertSucceeds(setDoc(doc(db(visitor), "pages/services"), page(visitor)));
    });
  }

  for (const visitor of NOT_EDITORS) {
    it(`${visitor} can't edit a page`, async () => {
      await assertFails(setDoc(doc(db(visitor), "pages/services"), page(visitor)));
    });
  }

  it("lets only an admin create the known pages, and nobody delete them", async () => {
    await assertFails(setDoc(doc(db("editor"), "pages/home"), page("editor")));
    await assertSucceeds(setDoc(doc(db("admin"), "pages/home"), page("admin")));
    await assertFails(setDoc(doc(db("admin"), "pages/cenik"), page("admin")));
    await assertFails(deleteDoc(doc(db("admin"), "pages/services")));
  });

  it("knows every page the site needs", async () => {
    for (const id of PAGE_IDS) {
      await assertSucceeds(setDoc(doc(db("admin"), `pages/${id}`), page("admin")));
    }
  });

  it("checks the shape", async () => {
    const ref = doc(db("editor"), "pages/services");
    await assertFails(setDoc(ref, page("editor", { title: "" })));
    await assertFails(setDoc(ref, page("editor", { intro: "x".repeat(CONTENT_LIMITS.intro + 1) })));
    await assertFails(
      setDoc(ref, page("editor", { services: Array(CONTENT_LIMITS.services + 1).fill({}) })),
    );
    await assertFails(setDoc(ref, page("editor", { prices: [] })));
    await assertFails(setDoc(ref, page("editor", { updatedBy: "admin-uid" })));
  });
});

// ---- Site settings --------------------------------------------------------------------------

const open = { open: "07:00", close: "16:00" };
const closed = { open: "", close: "" };

function site(visitor: Visitor, overrides: Record<string, unknown> = {}) {
  return {
    name: "AVTODIAGNOSTIKA",
    legalName: "Avtodiagnostika, Danijel Paler, s.p.",
    street: "Lendavska ulica 29B",
    postcode: "9000",
    town: "Murska Sobota",
    phone: "031 333 967",
    email: "",
    openingHours: [open, open, open, open, open, closed, closed],
    openingNote: "",
    map: { lat: 46.65, lng: 16.17 },
    published: true,
    updatedAt: serverTimestamp(),
    updatedBy: `${visitor}-uid`,
    ...overrides,
  };
}

describe("site settings", () => {
  beforeEach(() => seed("settings/site", { ...site("admin"), updatedAt: past }));

  for (const visitor of VISITORS) {
    it(`${visitor} reads the business details`, async () => {
      await assertSucceeds(getDoc(doc(db(visitor), "settings/site")));
    });
  }

  for (const visitor of EDITORS) {
    it(`${visitor} edits them`, async () => {
      await assertSucceeds(setDoc(doc(db(visitor), "settings/site"), site(visitor)));
    });
  }

  for (const visitor of NOT_EDITORS) {
    it(`${visitor} can't edit them`, async () => {
      await assertFails(setDoc(doc(db(visitor), "settings/site"), site(visitor)));
    });
  }

  it("has only the site document, never deleted", async () => {
    await assertFails(setDoc(doc(db("admin"), "settings/other"), site("admin")));
    await assertFails(deleteDoc(doc(db("admin"), "settings/site")));
  });

  it("checks opening hours", async () => {
    const save = (openingHours: unknown) =>
      setDoc(doc(db("editor"), "settings/site"), site("editor", { openingHours }));
    await assertFails(save([open, open, open, open, open, closed]));
    await assertFails(
      save([open, open, open, open, open, closed, { open: "7:00", close: "16:00" }]),
    );
    await assertFails(save([open, open, open, open, open, closed, { open: "07:00", close: "" }]));
    await assertFails(
      save([open, open, open, open, open, closed, { open: "25:00", close: "26:00" }]),
    );
    await assertFails(
      save([open, open, open, open, open, closed, { open: "07:00", close: "16:00", lunch: "" }]),
    );
    await assertSucceeds(
      save([open, open, open, open, open, { open: "08:00", close: "12:00" }, closed]),
    );
  });

  it("checks the map pin and fields", async () => {
    const ref = doc(db("editor"), "settings/site");
    await assertSucceeds(setDoc(ref, site("editor", { map: null })));
    await assertFails(setDoc(ref, site("editor", { map: { lat: "46.65", lng: 16.17 } })));
    await assertFails(setDoc(ref, site("editor", { map: { lat: 46.65 } })));
    await assertFails(setDoc(ref, site("editor", { name: "" })));
    await assertFails(setDoc(ref, site("editor", { iban: "SI56" })));
  });
});
