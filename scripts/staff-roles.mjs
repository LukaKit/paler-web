// Sets the roles of a staff account that already exists (created in the Firebase console under
// Authentication). Replaces the account's roles with the given ones. Run by the owner in
// Cloud Shell:
//   node scripts/staff-roles.mjs <PROJECT_ID> <EMAIL> admin,editor,mechanic
// The person must sign out and in again to get the new roles.
import { googleApi, projectArgument } from "./google-api.mjs";

const ROLES = ["admin", "editor", "mechanic"]; // shared/src/roles.ts
const usage = "node scripts/staff-roles.mjs <PROJECT_ID> <EMAIL> admin,editor,mechanic";
const project = projectArgument(usage);
const [email, list = ""] = process.argv.slice(3);
const roles = list.split(",").filter(Boolean);
if (!email?.includes("@") || !roles.length || !roles.every((role) => ROLES.includes(role))) {
  console.error(`Uporaba: ${usage}`);
  process.exit(1);
}

const call = googleApi(
  project,
  "identitytoolkit.googleapis.com",
  process.env.FIREBASE_AUTH_EMULATOR_HOST,
);
async function accounts(action, body) {
  const { status, data } = await call(`v1/projects/${project}/accounts:${action}`, body);
  if (status === 200) return data;
  console.error(`napaka ${status}: ${data.error?.message ?? JSON.stringify(data)}`);
  process.exit(1);
}

const user = (await accounts("lookup", { email: [email] })).users?.[0];
if (!user) {
  console.error(`Računa ${email} v projektu ${project} ni. Najprej ga ustvarite v konzoli.`);
  process.exit(1);
}
const claims = Object.fromEntries(roles.map((role) => [role, true]));
await accounts("update", { localId: user.localId, customAttributes: JSON.stringify(claims) });
const saved = (await accounts("lookup", { localId: [user.localId] })).users[0];
console.log(`${saved.email}: ${saved.customAttributes}`);
