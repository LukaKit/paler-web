import { FieldValue, type Firestore } from "firebase-admin/firestore";
import { HttpsError } from "firebase-functions/v2/https";

import {
  COLLECTIONS,
  type Customer,
  type NewSheetInput,
  type Vehicle,
  sheetCounterId,
  sheetCustomer,
  sheetNumber,
  sheetSearchTokens,
  sheetVehicle,
  validateNewSheet,
} from "../../shared/src";

/** Checks what came from the browser; never trusts its types. */
export function parseNewSheet(data: unknown): NewSheetInput {
  const raw = (data ?? {}) as Record<string, unknown>;
  const text = (key: string) => (typeof raw[key] === "string" ? raw[key].trim() : "");
  const input: NewSheetInput = {
    id: text("id"),
    vehicleId: text("vehicleId"),
    receivedOn: text("receivedOn"),
    promisedOn: text("promisedOn"),
    mileage: raw.mileage == null ? null : typeof raw.mileage === "number" ? raw.mileage : NaN,
    request: text("request"),
  };
  const errors = Object.values(validateNewSheet(input));
  if (errors.length || input.vehicleId.includes("/")) {
    throw new HttpsError("invalid-argument", errors.join(" ") || "Napačno vozilo.");
  }
  return input;
}

/**
 * Creates a sheet with the next number of the year. All in one transaction, so two devices
 * never get the same number and a failed save leaves no gap. Repeating a request (the same
 * ID, e.g. after a lost connection) returns the sheet that already exists.
 */
export async function createSheet(
  db: Firestore,
  uid: string,
  input: NewSheetInput,
  now = new Date(),
): Promise<{ number: string }> {
  const year = Number(
    new Intl.DateTimeFormat("en", { timeZone: "Europe/Ljubljana", year: "numeric" }).format(now),
  );
  const sheetRef = db.collection(COLLECTIONS.workSheets).doc(input.id);
  const vehicleRef = db.collection(COLLECTIONS.vehicles).doc(input.vehicleId);
  const counterRef = db.collection(COLLECTIONS.counters).doc(sheetCounterId(year));

  return db.runTransaction(async (transaction) => {
    const [existing, vehicleDoc, counter] = await transaction.getAll(
      sheetRef,
      vehicleRef,
      counterRef,
    );
    if (existing.exists) {
      if (existing.get("createdBy") !== uid)
        throw new HttpsError("already-exists", "Nalog obstaja.");
      return { number: existing.get("number") as string };
    }
    if (!vehicleDoc.exists) throw new HttpsError("not-found", "Vozilo ne obstaja več.");
    const vehicle = vehicleDoc.data() as Vehicle;
    const customerDoc = await transaction.get(
      db.collection(COLLECTIONS.customers).doc(vehicle.customerId),
    );
    if (!customerDoc.exists) throw new HttpsError("not-found", "Lastnik vozila ne obstaja več.");

    const count = ((counter.get("last") as number | undefined) ?? 0) + 1;
    const number = sheetNumber(year, count);
    const copies = {
      customer: sheetCustomer(customerDoc.data() as Customer),
      vehicle: sheetVehicle(vehicle),
    };
    const stamp = { updatedAt: FieldValue.serverTimestamp(), updatedBy: uid };
    transaction.set(counterRef, { last: count });
    transaction.create(sheetRef, {
      number,
      status: "odprt",
      customerId: vehicle.customerId,
      vehicleId: input.vehicleId,
      ...copies,
      receivedOn: input.receivedOn,
      promisedOn: input.promisedOn,
      finishedOn: "",
      mileage: input.mileage,
      request: input.request,
      findings: "",
      workDone: "",
      parts: [],
      labour: [],
      note: "",
      photos: [],
      search: sheetSearchTokens({ number, ...copies }),
      ...stamp,
      createdAt: stamp.updatedAt,
      createdBy: uid,
    });
    // The vehicle's own record keeps the latest reading.
    if (input.mileage !== null && input.mileage > (vehicle.mileage ?? -1)) {
      transaction.update(vehicleRef, { mileage: input.mileage, ...stamp });
    }
    return { number };
  });
}
