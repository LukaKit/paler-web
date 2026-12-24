import {
  type RulesTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import { deleteObject, getBytes, listAll, ref, uploadBytes } from "firebase/storage";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

import { MAX_PHOTO_BYTES } from "../../../shared/src";
import { VISITORS, type Visitor, as, createTestEnv } from "./setup";

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await createTestEnv();
});
afterAll(() => env.cleanup());

const stored = "workSheets/s1/0123456789abcdef.webp";
// A new name each time: clearStorage() leaves files in folders, and photos are never replaced.
let count = 0;
const fresh = () => `workSheets/s1/fedcba9876543210${count++}.jpg`;
const file = (visitor: Visitor, path: string) => ref(as(env, visitor).storage(), path);
const upload = (visitor: Visitor, path: string, type = "image/jpeg", size = 10) =>
  uploadBytes(file(visitor, path), new Uint8Array(size), { contentType: type });

beforeEach(async () => {
  await env.clearStorage();
  await env.withSecurityRulesDisabled(async (context) => {
    await uploadBytes(ref(context.storage(), stored), new Uint8Array(10), {
      contentType: "image/webp",
    });
  });
});

describe("work-sheet photos", () => {
  for (const visitor of VISITORS) {
    const staff = visitor === "mechanic" || visitor === "admin";
    it(`${visitor} ${staff ? "can" : "can't"} read and add photos`, async () => {
      const check = staff ? assertSucceeds : assertFails;
      await check(getBytes(file(visitor, stored)));
      await check(upload(visitor, fresh()));
    });
    it(`${visitor} ${visitor === "admin" ? "can" : "can't"} delete a photo`, async () => {
      await (visitor === "admin" ? assertSucceeds : assertFails)(
        deleteObject(file(visitor, stored)),
      );
    });
  }

  it("refuses other types, names, large files and replacing a photo", async () => {
    await assertFails(upload("admin", fresh(), "image/svg+xml"));
    await assertFails(upload("admin", "workSheets/s1/avto.jpg"));
    await assertFails(upload("admin", fresh(), "image/jpeg", MAX_PHOTO_BYTES + 1));
    await assertFails(upload("admin", stored, "image/webp"));
  });
});

describe("everything else in storage", () => {
  for (const visitor of VISITORS) {
    it(`${visitor} can't read, list or upload files`, async () => {
      await assertFails(getBytes(file(visitor, "images/news/x.webp")));
      await assertFails(listAll(file(visitor, "images")));
      await assertFails(upload(visitor, "images/news/0123456789abcdef.jpg"));
    });
  }
});
