import { deleteApp, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { DEMO_PROJECT, type NewSheetInput } from "../../shared/src";
import { createSheet, parseNewSheet } from "../src/work-sheets";

// Runs against the Firestore emulator (FIRESTORE_EMULATOR_HOST from emulators:exec).
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Only against the emulator");
const app = initializeApp({ projectId: DEMO_PROJECT }, "work-sheets-test");
const db = getFirestore(app);
afterAll(() => deleteApp(app));

const id = (letter: string) => letter.repeat(20);
const input = (overrides: Partial<NewSheetInput> = {}): NewSheetInput => ({
  id: id("a"),
  vehicleId: "v1",
  receivedOn: "2026-12-24",
  promisedOn: "",
  mileage: null,
  request: "Menjava olja",
  ...overrides,
});
const now = new Date("2026-12-24T10:00:00Z");

beforeEach(async () => {
  for (const name of ["workSheets", "vehicles", "customers", "counters"]) {
    await db.recursiveDelete(db.collection(name));
  }
  await db.doc("customers/c1").set({
    type: "oseba",
    name: "Janez Novak (primer)",
    phone: "031 000 001",
    email: "",
    street: "",
    postcode: "",
    town: "",
    taxNumber: "",
    note: "zasebna opomba",
  });
  await db.doc("vehicles/v1").set({
    plate: "MS AB-123",
    make: "Škoda",
    model: "Octavia",
    year: 2014,
    vin: "",
    mileage: 1000,
    customerId: "c1",
  });
});

describe("createSheet", () => {
  it("gives different numbers to sheets created at the same time", async () => {
    const results = await Promise.all(
      ["a", "b", "c", "d"].map((letter) => createSheet(db, "u", input({ id: id(letter) }), now)),
    );
    expect(results.map(({ number }) => number).sort()).toEqual([
      "2026-0001",
      "2026-0002",
      "2026-0003",
      "2026-0004",
    ]);
  });

  it("returns the same sheet when the request is repeated", async () => {
    const first = await createSheet(db, "u", input(), now);
    expect(await createSheet(db, "u", input(), now)).toEqual(first);
    expect((await db.collection("workSheets").get()).size).toBe(1);
  });

  it("restarts in the new year, by Slovenian time", async () => {
    await createSheet(db, "u", input(), now);
    const midnight = new Date("2026-12-31T23:30:00Z"); // 00:30 on 1 January in Slovenia
    expect(await createSheet(db, "u", input({ id: id("b") }), midnight)).toEqual({
      number: "2027-0001",
    });
  });

  it("copies the customer and vehicle, without the customer's note", async () => {
    await createSheet(db, "u", input(), now);
    const sheet = (await db.doc(`workSheets/${id("a")}`).get()).data()!;
    expect(sheet).toMatchObject({ status: "odprt", customerId: "c1", createdBy: "u" });
    expect(sheet.customer.name).toBe("Janez Novak (primer)");
    expect(sheet.customer).not.toHaveProperty("note");
    expect(sheet.vehicle.plate).toBe("MS AB-123");
  });

  it("raises the vehicle's mileage but never lowers it", async () => {
    await createSheet(db, "u", input({ mileage: 2000 }), now);
    await createSheet(db, "u", input({ id: id("b"), mileage: 500 }), now);
    expect((await db.doc("vehicles/v1").get()).get("mileage")).toBe(2000);
  });

  it("uses no number when the vehicle doesn't exist", async () => {
    await expect(createSheet(db, "u", input({ vehicleId: "x" }), now)).rejects.toThrow("Vozilo");
    expect((await db.collection("counters").get()).size).toBe(0);
  });
});

describe("parseNewSheet", () => {
  it("refuses wrong types and paths", () => {
    expect(parseNewSheet(input())).toEqual(input());
    for (const wrong of [
      null,
      { ...input(), mileage: "12" },
      { ...input(), request: 5 },
      { ...input(), vehicleId: "a/b" },
      { ...input(), id: "a/b" },
    ]) {
      expect(() => parseNewSheet(wrong)).toThrow();
    }
  });
});
