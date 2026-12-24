// Creates the first website content (site details and the five pages) in production. The build
// reads them, so this must run once before the first deploy. Run by the owner in Cloud Shell:
//   node scripts/seed-production.mjs <PROJECT_ID>
// Safe to repeat: a document that already exists is left exactly as it is.
import { pages, site } from "./first-content.mjs";
import { googleApi, projectArgument } from "./google-api.mjs";

const project = projectArgument("node scripts/seed-production.mjs <PROJECT_ID>");
const emulator = process.env.FIRESTORE_EMULATOR_HOST;
// The Firestore emulator has the same paths, without the host name in front.
const call = googleApi(project, emulator ? "" : "firestore.googleapis.com", emulator);
const root = `projects/${project}/databases/(default)/documents`;

/** A plain value in the form the Firestore REST API takes. */
function toValue(value) {
  if (value === null) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") return { doubleValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toValue) } };
  return { mapValue: { fields: toFields(value) } };
}
const toFields = (object) =>
  Object.fromEntries(Object.entries(object).map(([key, value]) => [key, toValue(value)]));

const docs = { "settings/site": site };
for (const [id, page] of Object.entries(pages)) docs[`pages/${id}`] = page;

console.log(`Projekt: ${project}`);
for (const [path, data] of Object.entries(docs)) {
  const { status, data: answer } = await call(`v1/${root}:commit`, {
    writes: [
      {
        update: { name: `${root}/${path}`, fields: toFields({ ...data, updatedBy: "seed" }) },
        updateTransforms: [{ fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }],
        // Never overwrites: the write fails if the document exists.
        currentDocument: { exists: false },
      },
    ],
  });
  if (status === 200) console.log(`ustvarjeno:   ${path}`);
  else if (status === 409) console.log(`že obstaja:   ${path} (nespremenjeno)`);
  else {
    console.error(`napaka ${status}: ${path}: ${answer.error?.message ?? JSON.stringify(answer)}`);
    process.exit(1);
  }
}
console.log("Končano.");
