import { type RulesTestEnvironment, assertFails } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

import { COLLECTIONS } from "../../../shared/src";
import { VISITORS, as, createTestEnv } from "./setup";

// Skeleton: the database is closed to every client until the data model (KICKOFF step 2)
// opens what each role may do. These tests are replaced then, role by role.

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await createTestEnv();
});
beforeEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

describe("closed database", () => {
  for (const collection of Object.values(COLLECTIONS)) {
    for (const visitor of VISITORS) {
      it(`${visitor} can't read or write ${collection}`, async () => {
        const db = as(env, visitor).firestore();
        await assertFails(getDoc(doc(db, collection, "x")));
        await assertFails(setDoc(doc(db, collection, "x"), { published: true }));
      });
    }
  }
});
