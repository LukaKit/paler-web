import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import {
  type RulesTestContext,
  type RulesTestEnvironment,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";

import { DEMO_PROJECT } from "../../../shared/src";

const root = resolve(__dirname, "../../..");

/** Emulator hosts come from FIRESTORE_EMULATOR_HOST etc., set by `firebase emulators:exec`. */
export function createTestEnv(): Promise<RulesTestEnvironment> {
  return initializeTestEnvironment({
    projectId: DEMO_PROJECT,
    firestore: { rules: readFileSync(resolve(root, "firestore.rules"), "utf8") },
    storage: { rules: readFileSync(resolve(root, "storage.rules"), "utf8") },
  });
}

export type Visitor = "anonymous" | "user" | "editor" | "mechanic" | "admin";

export const VISITORS: Visitor[] = ["anonymous", "user", "editor", "mechanic", "admin"];

/** A client context for each kind of visitor. `user` is signed in without any role claim. */
export function as(
  env: RulesTestEnvironment,
  visitor: Visitor,
  uid = `${visitor}-uid`,
): RulesTestContext {
  switch (visitor) {
    case "anonymous":
      return env.unauthenticatedContext();
    case "user":
      return env.authenticatedContext(uid);
    default:
      return env.authenticatedContext(uid, { [visitor]: true });
  }
}
