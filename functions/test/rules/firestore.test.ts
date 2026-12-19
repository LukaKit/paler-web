import {
  type RulesTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import {
  Timestamp,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  collection,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  COLLECTIONS,
  LIMITS,
  MAX_MILEAGE_KM,
  customerSearchTokens,
  plateKey,
  vehicleSearchTokens,
} from "../../../shared/src";
import { VISITORS, type Visitor, as, createTestEnv } from "./setup";

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await createTestEnv();
});
beforeEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

const WORKSHOP: Visitor[] = ["mechanic", "admin"];
const NOT_WORKSHOP: Visitor[] = ["anonymous", "user", "editor"];

function db(visitor: Visitor) {
  return as(env, visitor).firestore();
}

/** Writes test data without rules (as the seed or a function would). */
async function seed(path: string, data: Record<string, unknown>) {
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), path), data);
  });
}

const past = Timestamp.fromDate(new Date("2026-01-01"));

function newCustomer(visitor: Visitor, overrides: Record<string, unknown> = {}) {
  const base = {
    type: "podjetje",
    name: "Pomgrad d.d. (primer)",
    phone: "02 000 00 00",
    email: "",
    street: "",
    postcode: "",
    town: "Murska Sobota",
    taxNumber: "SI00000000",
    note: "",
  };
  return {
    ...base,
    search: customerSearchTokens(base),
    createdAt: serverTimestamp(),
    createdBy: `${visitor}-uid`,
    updatedAt: serverTimestamp(),
    updatedBy: `${visitor}-uid`,
    ...overrides,
  };
}

function storedCustomer() {
  return {
    ...newCustomer("mechanic"),
    createdAt: past,
    createdBy: "someone-else",
    updatedAt: past,
    updatedBy: "someone-else",
  };
}

function newVehicle(visitor: Visitor, overrides: Record<string, unknown> = {}) {
  const base = { plate: "MS AB-123", make: "Škoda", model: "Octavia", vin: "TMBJJ7NE8J0123456" };
  return {
    ...base,
    plateKey: plateKey(base.plate),
    year: 2018,
    mileage: 154000,
    customerId: "c1",
    search: vehicleSearchTokens(base),
    createdAt: serverTimestamp(),
    createdBy: `${visitor}-uid`,
    updatedAt: serverTimestamp(),
    updatedBy: `${visitor}-uid`,
    ...overrides,
  };
}

function storedVehicle() {
  return {
    ...newVehicle("mechanic"),
    createdAt: past,
    createdBy: "someone-else",
    updatedAt: past,
    updatedBy: "someone-else",
  };
}

// ---- Collections not opened yet ----------------------------------------------------------

describe("collections that stay closed for now", () => {
  const closed = [
    COLLECTIONS.news,
    COLLECTIONS.pages,
    COLLECTIONS.settings,
    COLLECTIONS.workSheets,
    COLLECTIONS.counters,
    COLLECTIONS.contactMessages,
    COLLECTIONS.privateSettings,
    COLLECTIONS.users,
  ];
  for (const name of closed) {
    for (const visitor of VISITORS) {
      it(`${visitor} can't read or write ${name}`, async () => {
        await assertFails(getDoc(doc(db(visitor), name, "x")));
        await assertFails(setDoc(doc(db(visitor), name, "x"), { published: true }));
      });
    }
  }
});

// ---- Customers --------------------------------------------------------------------------

describe("customers: who", () => {
  for (const visitor of WORKSHOP) {
    it(`${visitor} can list, read, create and update`, async () => {
      await seed("customers/c1", storedCustomer());
      await assertSucceeds(getDocs(collection(db(visitor), "customers")));
      await assertSucceeds(getDoc(doc(db(visitor), "customers/c1")));
      await assertSucceeds(setDoc(doc(db(visitor), "customers/c2"), newCustomer(visitor)));
      await assertSucceeds(
        updateDoc(doc(db(visitor), "customers/c1"), {
          phone: "031 000 000",
          updatedAt: serverTimestamp(),
          updatedBy: `${visitor}-uid`,
        }),
      );
    });
  }

  for (const visitor of NOT_WORKSHOP) {
    it(`${visitor} can't read or write customers`, async () => {
      await seed("customers/c1", storedCustomer());
      await assertFails(getDoc(doc(db(visitor), "customers/c1")));
      await assertFails(getDocs(collection(db(visitor), "customers")));
      await assertFails(setDoc(doc(db(visitor), "customers/c2"), newCustomer(visitor)));
    });
  }

  it("only an admin deletes", async () => {
    await seed("customers/c1", storedCustomer());
    await assertFails(deleteDoc(doc(db("mechanic"), "customers/c1")));
    await assertSucceeds(deleteDoc(doc(db("admin"), "customers/c1")));
  });
});

describe("customers: what", () => {
  // A new document each time: a second write to the same ID would be an update.
  const create = (data: Record<string, unknown>) =>
    setDoc(doc(collection(db("mechanic"), "customers")), data);

  it("accepts a person with only a name", async () => {
    await assertSucceeds(
      create(
        newCustomer("mechanic", {
          type: "oseba",
          name: "Janez Novak",
          phone: "",
          town: "",
          taxNumber: "",
          search: [],
        }),
      ),
    );
  });

  it("needs a name that isn't blank", async () => {
    await assertFails(create(newCustomer("mechanic", { name: "" })));
    await assertFails(create(newCustomer("mechanic", { name: "   " })));
  });

  it("knows only the two customer types", async () => {
    await assertFails(create(newCustomer("mechanic", { type: "organizacija" })));
  });

  it("keeps the tax number for legal entities", async () => {
    await assertFails(create(newCustomer("mechanic", { type: "oseba" })));
  });

  it("needs every field, and no others", async () => {
    const { note: _note, ...missing } = newCustomer("mechanic");
    await assertFails(create(missing));
    await assertFails(create(newCustomer("mechanic", { vip: true })));
  });

  it("enforces the length limits from shared/src/workshop.ts", async () => {
    await assertSucceeds(create(newCustomer("mechanic", { name: "x".repeat(LIMITS.name) })));
    await assertFails(create(newCustomer("mechanic", { name: "x".repeat(LIMITS.name + 1) })));
    await assertSucceeds(create(newCustomer("mechanic", { note: "x".repeat(LIMITS.note) })));
    await assertFails(create(newCustomer("mechanic", { note: "x".repeat(LIMITS.note + 1) })));
    await assertFails(create(newCustomer("mechanic", { phone: "1".repeat(LIMITS.phone + 1) })));
    await assertFails(
      create(newCustomer("mechanic", { search: Array(LIMITS.searchTokens + 1).fill("a") })),
    );
  });

  it("stamps the author and time; they can't be faked", async () => {
    await assertFails(create(newCustomer("mechanic", { createdBy: "admin-uid" })));
    await assertFails(create(newCustomer("mechanic", { createdAt: past })));
    await assertFails(create(newCustomer("mechanic", { updatedBy: "admin-uid" })));
  });

  it("never changes who created a customer, or when", async () => {
    await seed("customers/c1", storedCustomer());
    const ref = doc(db("mechanic"), "customers/c1");
    const save = { updatedAt: serverTimestamp(), updatedBy: "mechanic-uid" };
    await assertFails(updateDoc(ref, { ...save, createdBy: "mechanic-uid" }));
    await assertFails(updateDoc(ref, { ...save, createdAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, { phone: "031 000 000" })); // without the save stamps
    await assertSucceeds(updateDoc(ref, { ...save, phone: "031 000 000" }));
  });
});

// ---- Vehicles ---------------------------------------------------------------------------

describe("vehicles: who", () => {
  beforeEach(() => seed("customers/c1", storedCustomer()));

  for (const visitor of WORKSHOP) {
    it(`${visitor} can list, read, create and update`, async () => {
      await seed("vehicles/v1", storedVehicle());
      await assertSucceeds(getDocs(collection(db(visitor), "vehicles")));
      await assertSucceeds(getDoc(doc(db(visitor), "vehicles/v1")));
      await assertSucceeds(setDoc(doc(db(visitor), "vehicles/v2"), newVehicle(visitor)));
      await assertSucceeds(
        updateDoc(doc(db(visitor), "vehicles/v1"), {
          mileage: 160000,
          updatedAt: serverTimestamp(),
          updatedBy: `${visitor}-uid`,
        }),
      );
    });
  }

  for (const visitor of NOT_WORKSHOP) {
    it(`${visitor} can't read or write vehicles`, async () => {
      await seed("vehicles/v1", storedVehicle());
      await assertFails(getDoc(doc(db(visitor), "vehicles/v1")));
      await assertFails(setDoc(doc(db(visitor), "vehicles/v2"), newVehicle(visitor)));
    });
  }

  it("only an admin deletes", async () => {
    await seed("vehicles/v1", storedVehicle());
    await assertFails(deleteDoc(doc(db("mechanic"), "vehicles/v1")));
    await assertSucceeds(deleteDoc(doc(db("admin"), "vehicles/v1")));
  });
});

describe("vehicles: what", () => {
  beforeEach(async () => {
    await seed("customers/c1", storedCustomer());
    await seed("customers/c2", storedCustomer());
  });
  const create = (data: Record<string, unknown>) =>
    setDoc(doc(collection(db("mechanic"), "vehicles")), data);

  it("accepts a vehicle with only a plate and an owner", async () => {
    await assertSucceeds(
      create(newVehicle("mechanic", { make: "", model: "", year: null, vin: "", mileage: null })),
    );
  });

  it("needs an owner that exists", async () => {
    await assertFails(create(newVehicle("mechanic", { customerId: "missing" })));
  });

  it("moves to a new owner", async () => {
    await seed("vehicles/v1", storedVehicle());
    await assertSucceeds(
      updateDoc(doc(db("mechanic"), "vehicles/v1"), {
        customerId: "c2",
        updatedAt: serverTimestamp(),
        updatedBy: "mechanic-uid",
      }),
    );
    let owner: unknown;
    await env.withSecurityRulesDisabled(async (context) => {
      owner = (await getDoc(doc(context.firestore(), "vehicles/v1"))).get("customerId");
    });
    expect(owner).toBe("c2");
  });

  it("needs a plate", async () => {
    await assertFails(create(newVehicle("mechanic", { plate: "" })));
    await assertFails(create(newVehicle("mechanic", { plate: "x".repeat(LIMITS.plate + 1) })));
  });

  it("accepts only a valid upper-case VIN or none", async () => {
    await assertFails(create(newVehicle("mechanic", { vin: "TMBJJ7NE8J012345" })));
    await assertFails(create(newVehicle("mechanic", { vin: "TMBJJ7NE8J012345O" })));
    await assertFails(create(newVehicle("mechanic", { vin: "tmbjj7ne8j0123456" })));
  });

  it("checks year and mileage", async () => {
    const nextYear = new Date().getFullYear() + 1;
    await assertSucceeds(create(newVehicle("mechanic", { year: nextYear })));
    await assertFails(create(newVehicle("mechanic", { year: nextYear + 1 })));
    await assertFails(create(newVehicle("mechanic", { year: 1899 })));
    await assertFails(create(newVehicle("mechanic", { year: "2018" })));
    await assertSucceeds(create(newVehicle("mechanic", { mileage: MAX_MILEAGE_KM })));
    await assertFails(create(newVehicle("mechanic", { mileage: MAX_MILEAGE_KM + 1 })));
    await assertFails(create(newVehicle("mechanic", { mileage: -1 })));
    await assertFails(create(newVehicle("mechanic", { mileage: 1.5 })));
  });

  it("needs every field, and no others", async () => {
    const { vin: _vin, ...missing } = newVehicle("mechanic");
    await assertFails(create(missing));
    await assertFails(create(newVehicle("mechanic", { colour: "rdeča" })));
  });

  it("stamps the author; it can't be faked", async () => {
    await assertFails(create(newVehicle("mechanic", { createdBy: "admin-uid" })));
  });
});

// ---- Car makes ----------------------------------------------------------------------------

describe("car makes", () => {
  const make = (visitor: Visitor, overrides: Record<string, unknown> = {}) => ({
    name: "Škoda",
    models: ["Fabia", "Octavia", "Superb"],
    source: "manual",
    updatedAt: serverTimestamp(),
    updatedBy: `${visitor}-uid`,
    ...overrides,
  });

  for (const visitor of WORKSHOP) {
    it(`${visitor} can read the catalogue and add a make or model`, async () => {
      await assertSucceeds(setDoc(doc(db(visitor), "carMakes/skoda"), make(visitor)));
      await assertSucceeds(getDocs(collection(db(visitor), "carMakes")));
    });
  }

  for (const visitor of NOT_WORKSHOP) {
    it(`${visitor} can't read or change the catalogue`, async () => {
      await assertFails(getDocs(collection(db(visitor), "carMakes")));
      await assertFails(setDoc(doc(db(visitor), "carMakes/skoda"), make(visitor)));
    });
  }

  it("checks the shape", async () => {
    const ref = doc(db("mechanic"), "carMakes/skoda");
    await assertFails(setDoc(ref, make("mechanic", { name: "" })));
    await assertFails(setDoc(ref, make("mechanic", { source: "wikipedia" })));
    await assertFails(setDoc(ref, make("mechanic", { models: "Octavia" })));
    await assertFails(
      setDoc(ref, make("mechanic", { models: Array(LIMITS.makeModels + 1).fill("x") })),
    );
    await assertFails(setDoc(ref, make("mechanic", { updatedBy: "admin-uid" })));
  });

  it("only an admin deletes a make", async () => {
    await seed("carMakes/skoda", { ...make("admin"), updatedAt: past });
    await assertFails(deleteDoc(doc(db("mechanic"), "carMakes/skoda")));
    await assertSucceeds(deleteDoc(doc(db("admin"), "carMakes/skoda")));
  });
});
