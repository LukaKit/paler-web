// Seeds the local Firebase emulators with test staff users (one per role), the website
// settings, sample customers, vehicles and work sheets (all marked "(primer)", invented) and a few car
// makes.
// Emulator-only: it points the Admin SDK at the local emulators and refuses non-demo projects.
// Existing documents and users are left alone, so re-running never overwrites local edits.
//
// Test logins for http://localhost:5274/admin/ (and http://127.0.0.1:5202/admin/):
//   all roles:      skrbnik@paler.test  / paler-test-123
//   editor only:    urednik@paler.test  / paler-test-123  (website content)
//   mechanic only:  mehanik@paler.test  / paler-test-123  (work sheets)
//   no role:        brez-vloge@paler.test / paler-test-123 (sees "Ni dostopa")
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, Timestamp, getFirestore } from "firebase-admin/firestore";
import { build } from "esbuild";

// Same as firebase.json and shared/src/collections.ts (EMULATOR_PORTS).
const AUTH_EMULATOR = "127.0.0.1:9390";
const FIRESTORE_EMULATOR = "127.0.0.1:8285";
const PROJECT_ID = "demo-paler";
const PASSWORD = "paler-test-123";
const USERS = [
  {
    email: "skrbnik@paler.test",
    displayName: "Testni skrbnik",
    claims: { admin: true, editor: true, mechanic: true },
  },
  { email: "urednik@paler.test", displayName: "Testni urednik", claims: { editor: true } },
  { email: "mehanik@paler.test", displayName: "Testni mehanik", claims: { mechanic: true } },
  { email: "brez-vloge@paler.test", displayName: "Brez vloge", claims: {} },
];

process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH_EMULATOR;
process.env.FIRESTORE_EMULATOR_HOST = FIRESTORE_EMULATOR;
if (!PROJECT_ID.startsWith("demo-")) throw new Error("Seeding is only allowed for demo projects");

async function waitFor(host) {
  for (let attempt = 0; attempt < 120; attempt++) {
    try {
      await fetch(`http://${host}/`);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  throw new Error(`Emulator did not start on ${host}`);
}

await Promise.all([waitFor(AUTH_EMULATOR), waitFor(FIRESTORE_EMULATOR)]);

const app = initializeApp({ projectId: PROJECT_ID });

// ---- Staff users -------------------------------------------------------------------

const auth = getAuth(app);
for (const { claims, ...account } of USERS) {
  let user;
  try {
    user = await auth.getUserByEmail(account.email);
  } catch {
    user = await auth.createUser({ ...account, password: PASSWORD });
    await auth.setCustomUserClaims(user.uid, claims);
  }
}

// ---- Website content ---------------------------------------------------------------
// Business details from the kickoff (docs/KICKOFF.md 3.1). The email is not known yet.

const db = getFirestore(app);

const docs = {
  "settings/site": {
    name: "AVTODIAGNOSTIKA",
    legalName: "Avtodiagnostika, Danijel Paler, s.p.",
    street: "Lendavska ulica 29B",
    postcode: "9000",
    town: "Murska Sobota",
    phone: "031 333 967",
    email: "",
    // Not known yet (KICKOFF 3.1): sample hours and no map pin until the workshop confirms.
    openingHours: [
      ...Array(5).fill({ open: "07:00", close: "16:00" }),
      { open: "", close: "" },
      { open: "", close: "" },
    ],
    openingNote: "(primer) Delovni čas še ni potrjen.",
    map: null,
    published: true,
  },
};

// ---- Website pages and news ----------------------------------------------------------
// Draft texts (CLAUDE.md rule 10): marked OSNUTEK until the workshop gives the real ones.

const page = (title, intro, body, services = []) => ({
  title,
  intro,
  body,
  services,
  published: true,
});
const pages = {
  home: page(
    "Vaše vozilo pove, kaj ga muči. Mi ga razumemo.",
    "OSNUTEK: Avtomehanična delavnica v Murski Soboti za osebna in dostavna vozila vseh znamk.",
    "",
  ),
  services: page(
    "Storitve",
    "OSNUTEK: Opravljamo redne servise in popravila vozil vseh znamk.",
    "",
    [
      {
        name: "Računalniška diagnostika",
        text: "OSNUTEK: Odčitavanje in brisanje napak, iskanje vzrokov okvar.",
      },
      { name: "Redni servis", text: "OSNUTEK: Menjava olja in filtrov po navodilih proizvajalca." },
      {
        name: "Popravila motorja",
        text: "OSNUTEK: Jermeni, sklopka, izpušni sistem in druga popravila.",
      },
      {
        name: "Zavore in podvozje",
        text: "OSNUTEK: Zavorne ploščice, diski, amortizerji, krmilni sistem.",
      },
      { name: "Klimatske naprave", text: "OSNUTEK: Polnjenje in servis klimatskih naprav." },
      {
        name: "Priprava na tehnični pregled",
        text: "OSNUTEK: Pregled vozila in odprava pomanjkljivosti.",
      },
    ],
  ),
  about: page(
    "O nas",
    "OSNUTEK: Delavnica Avtodiagnostika deluje v Murski Soboti od leta 2014.",
    "OSNUTEK: Besedilo o delavnici pripravi delavnica.",
  ),
  contact: page("Kontakt", "OSNUTEK: Pokličite nas ali se oglasite v delavnici.", ""),
  privacy: page(
    "Politika zasebnosti",
    "OSNUTEK, ni končno besedilo.",
    "OSNUTEK: Politiko zasebnosti pripravi ali potrdi delavnica.",
  ),
};

// Search tokens and plate keys come from shared/src (TypeScript), bundled on the fly so the
// seed writes exactly what the staff app will write. esbuild is the functions' bundler.
const bundled = await build({
  entryPoints: [new URL("../shared/src/index.ts", import.meta.url).pathname],
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const shared = await import(
  `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString("base64")}`
);

const seeder = (await auth.getUserByEmail(USERS[0].email)).uid;
const stamps = () => ({
  createdAt: FieldValue.serverTimestamp(),
  createdBy: seeder,
  updatedAt: FieldValue.serverTimestamp(),
  updatedBy: seeder,
});

for (const [id, content] of Object.entries(pages)) {
  docs[`pages/${id}`] = {
    ...content,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: seeder,
  };
}
docs["settings/site"] = {
  ...docs["settings/site"],
  updatedAt: FieldValue.serverTimestamp(),
  updatedBy: seeder,
};

const news = [
  {
    title: "Čas za zimske pnevmatike (primer)",
    date: "2026-11-02",
    excerpt: "Primer novice: od 15. novembra morajo imeti vozila zimsko opremo.",
    body: "To je **primer novice** za lokalni razvoj.\n\n## Podnaslov\n\n- prva točka\n- druga točka",
    published: true,
  },
  {
    title: "Nova diagnostična naprava (primer)",
    date: "2026-12-10",
    excerpt: "Primer novice z dvema odstavkoma.",
    body: "Prvi odstavek primera.\n\nDrugi odstavek primera.",
    published: true,
  },
  {
    title: "Osnutek novice (primer)",
    date: "2026-12-18",
    excerpt: "Ta novica ni objavljena in je na strani ni.",
    body: "Osnutek.",
    published: false,
  },
];
for (const item of news) {
  const slug = shared.slugify(item.title);
  docs[`news/primer-${slug}`] = {
    ...item,
    slug,
    date: Timestamp.fromDate(new Date(`${item.date}T09:00:00+01:00`)),
    ...stamps(),
  };
}

const emptyCustomer = {
  phone: "",
  email: "",
  street: "",
  postcode: "",
  town: "",
  taxNumber: "",
  note: "",
};
const customers = {
  "primer-podjetje": {
    ...emptyCustomer,
    type: "podjetje",
    name: "Gradbeno podjetje Primer d.o.o. (primer)",
    phone: "02 000 00 00",
    email: "vozni.park@primer.test",
    street: "Industrijska ulica 1",
    postcode: "9000",
    town: "Murska Sobota",
    taxNumber: "SI00000001",
    note: "Vozni park, račun na podjetje.",
  },
  "primer-oseba": {
    ...emptyCustomer,
    type: "oseba",
    name: "Janez Novak (primer)",
    phone: "031 000 001",
    town: "Rakičan",
  },
  "primer-samo-ime": { ...emptyCustomer, type: "oseba", name: "Ana Kranjc (primer)" },
};
for (const [id, customer] of Object.entries(customers)) {
  docs[`customers/${id}`] = {
    ...customer,
    search: shared.customerSearchTokens(customer),
    ...stamps(),
  };
}

const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Ljubljana" }).format(new Date());

const vehicles = {
  "primer-kombi": {
    plate: "MS PR-001",
    make: "Volkswagen",
    model: "Transporter",
    year: 2019,
    vin: "WV1ZZZ7HZKH000001",
    mileage: 212000,
    customerId: "primer-podjetje",
  },
  "primer-tovornjak": {
    plate: "MS PR-002",
    make: "Iveco",
    model: "Daily",
    year: 2016,
    vin: "",
    mileage: 348500,
    customerId: "primer-podjetje",
  },
  "primer-osebni": {
    plate: "MS JN-123",
    make: "Škoda",
    model: "Octavia",
    year: 2014,
    vin: "TMBAG7NE0E0000001",
    mileage: 187300,
    customerId: "primer-oseba",
  },
};
for (const [id, vehicle] of Object.entries(vehicles)) {
  docs[`vehicles/${id}`] = {
    ...vehicle,
    plateKey: shared.plateKey(vehicle.plate),
    search: shared.vehicleSearchTokens(vehicle),
    ...stamps(),
  };
}

// A few makes until the catalogue is filled from a real source (KICKOFF 3.4).
const makes = {
  Škoda: ["Fabia", "Kamiq", "Karoq", "Kodiaq", "Octavia", "Scala", "Superb"],
  Volkswagen: ["Caddy", "Golf", "Passat", "Polo", "T-Roc", "Tiguan", "Transporter"],
  Renault: ["Captur", "Clio", "Kangoo", "Master", "Megane", "Trafic"],
  Iveco: ["Daily"],
};
for (const [name, models] of Object.entries(makes)) {
  docs[`carMakes/${shared.makeSlug(name)}`] = {
    name,
    models,
    source: "seed",
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: seeder,
  };
}

const year = Number(today.slice(0, 4));
const sheets = [
  {
    vehicle: "primer-osebni",
    status: "zakljucen",
    finishedOn: today,
    request: "Redni servis, menjava olja in filtrov.",
    findings: "Zadnje zavorne ploščice so obrabljene, kmalu za menjavo.",
    workDone: "Zamenjani olje, oljni in zračni filter.",
    parts: [
      { name: "Motorno olje 5W-30", code: "", quantity: 4.5, unit: "l" },
      { name: "Oljni filter", code: "PRIMER-01", quantity: 1, unit: "kos" },
    ],
    labour: [{ description: "Redni servis", hours: 1.5 }],
  },
  { vehicle: "primer-kombi", status: "v_delu", request: "Ropotanje pri zaviranju." },
  { vehicle: "primer-tovornjak", status: "odprt", request: "Sveti lučka za motor." },
];
sheets.forEach(({ vehicle: vehicleId, ...sheet }, index) => {
  const vehicle = vehicles[vehicleId];
  const number = shared.sheetNumber(year, index + 1);
  const copies = {
    customer: shared.sheetCustomer(customers[vehicle.customerId]),
    vehicle: shared.sheetVehicle(vehicle),
  };
  docs[`workSheets/primer-${index + 1}`] = {
    number,
    vehicleId,
    customerId: vehicle.customerId,
    ...copies,
    receivedOn: today,
    promisedOn: "",
    finishedOn: "",
    mileage: vehicle.mileage,
    findings: "",
    workDone: "",
    parts: [],
    labour: [],
    note: "",
    photos: [],
    ...sheet,
    search: shared.sheetSearchTokens({ number, ...copies }),
    ...stamps(),
  };
});
docs[`counters/${shared.sheetCounterId(year)}`] = { last: sheets.length };

let created = 0;
for (const [path, data] of Object.entries(docs)) {
  // create() fails if the document exists: local edits are never overwritten.
  try {
    await db.doc(path).create(data);
    created++;
  } catch (error) {
    if (error?.code !== 6) throw error; // 6 = ALREADY_EXISTS
  }
}

console.log(
  `Seed: ${USERS.length} users, ${created} new of ${Object.keys(docs).length} documents. Login: ${USERS[0].email} / ${PASSWORD}`,
);
