import { type RulesTestEnvironment, assertFails } from "@firebase/rules-unit-testing";
import { getBytes, ref, uploadString } from "firebase/storage";
import { afterAll, beforeAll, describe, it } from "vitest";

import { VISITORS, as, createTestEnv } from "./setup";

// Skeleton: Storage is closed until step 2 adds website images and work-sheet photos.

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await createTestEnv();
});
afterAll(() => env.cleanup());

describe("closed storage", () => {
  for (const visitor of VISITORS) {
    it(`${visitor} can't read or upload files`, async () => {
      const storage = as(env, visitor).storage();
      await assertFails(getBytes(ref(storage, "images/news/x.webp")));
      await assertFails(uploadString(ref(storage, "images/news/x.webp"), "x"));
    });
  }
});
