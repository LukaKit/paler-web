// Seeds the local Firebase emulators with test staff users (one per role) and the website
// settings. Sample news, customers, vehicles and work sheets come with the data model
// (KICKOFF step 2).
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
import { getFirestore } from "firebase-admin/firestore";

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
  `Seed: ${USERS.length} users, ${created} new documents. Login: ${USERS[0].email} / ${PASSWORD}`,
);
