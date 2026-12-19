// Seeds the local Firebase emulators with test staff users (one per role), the website
// settings, sample customers and vehicles (all marked "(primer)", invented) and a few car
// makes. Sample news and work sheets come once their fields are decided.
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
import { FieldValue, getFirestore } from "firebase-admin/firestore";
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
    published: true,
  },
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
