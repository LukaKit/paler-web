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
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

import {
  MAX_MILEAGE_KM,
  SHEET_LIMITS,
  WORK_SHEET_STATUSES,
  isLocked,
  sheetSearchTokens,
} from "../../../shared/src";
import { VISITORS, type Visitor, as, createTestEnv } from "./setup";

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await createTestEnv();
});
afterAll(() => env.cleanup());

const past = Timestamp.fromDate(new Date("2026-01-01"));
const copies = {
  number: "2026-0001",
  customer: {
    type: "oseba" as const,
    name: "Janez Novak (primer)",
    phone: "",
    email: "",
    street: "",
    postcode: "",
    town: "",
    taxNumber: "",
  },
  vehicle: { plate: "MS AB-123", make: "Škoda", model: "Octavia", year: 2014, vin: "" },
};
const stored = {
  ...copies,
  status: "odprt",
  customerId: "c1",
  vehicleId: "v1",
  receivedOn: "2026-12-24",
  promisedOn: "",
  finishedOn: "",
  mileage: null,
  request: "Menjava olja",
  findings: "",
  workDone: "",
  parts: [],
  labour: [],
  note: "",
  photos: [],
  search: sheetSearchTokens(copies),
  createdAt: past,
  createdBy: "someone-else",
  updatedAt: past,
  updatedBy: "someone-else",
};

async function store(overrides: Record<string, unknown> = {}) {
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "workSheets/s1"), { ...stored, ...overrides });
  });
}
beforeEach(async () => {
  await env.clearFirestore();
  await store();
});

const sheet = (visitor: Visitor) => doc(as(env, visitor).firestore(), "workSheets/s1");
const change = (visitor: Visitor, data: Record<string, unknown>) =>
  updateDoc(sheet(visitor), {
    updatedAt: serverTimestamp(),
    updatedBy: `${visitor}-uid`,
    ...data,
  });

describe("work sheets: who", () => {
  for (const visitor of VISITORS) {
    const staff = visitor === "mechanic" || visitor === "admin";
    it(`${visitor} ${staff ? "can" : "can't"} read and update`, async () => {
      const check = staff ? assertSucceeds : assertFails;
      await check(getDoc(sheet(visitor)));
      await check(getDocs(collection(as(env, visitor).firestore(), "workSheets")));
      await check(change(visitor, { status: "v_delu", workDone: "Zamenjano olje" }));
    });

    it(`${visitor} can't create or delete`, async () => {
      const db = as(env, visitor).firestore();
      await assertFails(
        setDoc(doc(db, "workSheets/s2"), {
          ...stored,
          createdAt: serverTimestamp(),
          createdBy: `${visitor}-uid`,
          updatedAt: serverTimestamp(),
          updatedBy: `${visitor}-uid`,
        }),
      );
      await assertFails(deleteDoc(sheet(visitor)));
    });
  }

  for (const status of WORK_SHEET_STATUSES) {
    it(`a mechanic ${isLocked(status) ? "can't" : "can"} change a sheet with status ${status}`, async () => {
      await store({ status });
      await (isLocked(status) ? assertFails : assertSucceeds)(change("mechanic", { note: "x" }));
      await assertSucceeds(change("admin", { note: "y" }));
    });
  }
});

describe("work sheets: what", () => {
  it("keeps the fields assigned by the server", async () => {
    for (const data of [
      { number: "2026-0002" },
      { customerId: "c2" },
      { vehicleId: "v2" },
      { createdAt: serverTimestamp() },
      { createdBy: "admin-uid" },
      { updatedBy: "someone-else" },
      { updatedAt: past },
    ]) {
      await assertFails(change("admin", data));
    }
  });

  it("accepts values at the limits", async () => {
    await assertSucceeds(
      change("mechanic", {
        mileage: MAX_MILEAGE_KM,
        request: "x".repeat(SHEET_LIMITS.text),
        parts: Array(SHEET_LIMITS.parts).fill({ name: "x", code: "", quantity: 1, unit: "kos" }),
        labour: Array(SHEET_LIMITS.labourLines).fill({ description: "x", hours: 1 }),
        photos: Array(SHEET_LIMITS.photos).fill({ path: "x", alt: "x" }),
      }),
    );
  });

  it("refuses wrong values", async () => {
    for (const data of [
      { status: "neznano" },
      { receivedOn: "" },
      { promisedOn: "24. 12. 2026" },
      { mileage: MAX_MILEAGE_KM + 1 },
      { mileage: 1.5 },
      { request: "x".repeat(SHEET_LIMITS.text + 1) },
      { parts: Array(SHEET_LIMITS.parts + 1).fill({}) },
      { labour: Array(SHEET_LIMITS.labourLines + 1).fill({}) },
      { photos: Array(SHEET_LIMITS.photos + 1).fill({}) },
      { customer: { ...copies.customer, name: "" } },
      { vehicle: { ...copies.vehicle, plate: " " } },
      { price: 100 },
    ]) {
      await assertFails(change("mechanic", data));
    }
  });
});
