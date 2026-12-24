import {
  type DocumentData,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  where,
} from "firebase/firestore/lite";
import { httpsCallable } from "firebase/functions";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";

import {
  ACTIVE_STATUSES,
  COLLECTIONS,
  type Customer,
  type NewSheetInput,
  SHEET_LIMITS,
  type SheetPhoto,
  type Vehicle,
  type WorkSheet,
  type WorkSheetStatus,
  sheetCustomer,
  sheetSearchTokens,
  sheetVehicle,
} from "@paler/shared";

import { getFirebase } from "./firebase";
import { shrinkPhoto } from "./photo";
import { type SheetForm, toSheetForm, toSheetInput } from "./sheet-form";
import { stamp } from "./stamp";
import { UserError } from "./use-content-form";
import { type Cursor, type Results, describeVehicle, find } from "./workshop-store";

// Reads and writes of work sheets. The number comes from the createWorkSheet function;
// firestore.rules check every other write.

export interface SheetRow {
  id: string;
  number: string;
  status: WorkSheetStatus;
  plate: string;
  vehicle: string;
  customer: string;
  receivedOn: string;
}

function toRow(id: string, sheet: WorkSheet): SheetRow {
  return {
    id,
    number: sheet.number,
    status: sheet.status,
    plate: sheet.vehicle.plate,
    vehicle: describeVehicle(sheet.vehicle),
    customer: sheet.customer.name,
    receivedOn: sheet.receivedOn,
  };
}

/** "aktivni": every sheet whose vehicle is still in the workshop. */
export type SheetFilter = "aktivni" | "vsi" | WorkSheetStatus;

/** Newest number first. A search looks through all sheets, whatever the filter. */
export async function findSheets(
  filter: SheetFilter,
  text: string,
  after?: Cursor,
): Promise<Results<SheetRow>> {
  const statuses = filter === "aktivni" ? ACTIVE_STATUSES : [filter];
  const { rows, next } = await find<WorkSheet>(COLLECTIONS.workSheets, text, after, [
    ...(filter === "vsi" ? [] : [where("status", "in", statuses)]),
    orderBy("number", "desc"),
  ]);
  const sheets = rows.map(({ id, data }) => toRow(id, data));
  return { rows: sheets.sort((a, b) => b.number.localeCompare(a.number)), next };
}

/** The most sheets shown on a vehicle's or customer's page. */
export const MAX_HISTORY = 50;

export async function sheetsOf(field: "vehicleId" | "customerId", id: string): Promise<SheetRow[]> {
  const { db } = await getFirebase();
  const { docs } = await getDocs(
    query(
      collection(db, COLLECTIONS.workSheets),
      where(field, "==", id),
      orderBy("number", "desc"),
      limit(MAX_HISTORY),
    ),
  );
  return docs.map((item) => toRow(item.id, item.data() as WorkSheet));
}

export async function loadSheet(id: string): Promise<WorkSheet | null> {
  const { db } = await getFirebase();
  const snapshot = await getDoc(doc(db, COLLECTIONS.workSheets, id));
  return snapshot.exists() ? (snapshot.data() as WorkSheet) : null;
}

export async function createSheet(input: NewSheetInput): Promise<void> {
  const { functions } = await getFirebase();
  await httpsCallable<NewSheetInput, { number: string }>(functions, "createWorkSheet")(input);
}

/** Changes a sheet as it is now on the server; `change` returns the fields to write. */
async function changeSheet<T extends Partial<WorkSheet>>(
  id: string,
  change: (sheet: WorkSheet) => T | Promise<T>,
): Promise<T> {
  const { db } = await getFirebase();
  const stamps = await stamp();
  return runTransaction(db, async (transaction) => {
    const target = doc(db, COLLECTIONS.workSheets, id);
    const snapshot = await transaction.get(target);
    if (!snapshot.exists()) throw new UserError("Tega naloga ni več.");
    const data = await change(snapshot.data() as WorkSheet);
    transaction.update(target, { ...data, ...stamps } as DocumentData);
    return data;
  });
}

/**
 * Saves the form. `base` is what the form was loaded with: if the sheet was changed on
 * another device in the meantime, nothing is overwritten.
 */
export async function saveSheet(id: string, form: SheetForm, base: SheetForm): Promise<SheetForm> {
  const input = toSheetInput(form);
  await changeSheet(id, (sheet) => {
    if (JSON.stringify(toSheetForm(sheet)) !== JSON.stringify(base)) {
      throw new UserError(
        "Nalog je bil medtem spremenjen na drugi napravi. Kopirajte svoje besedilo in osvežite stran.",
      );
    }
    return input;
  });
  return toSheetForm(input);
}

/** Copies the current data of the sheet's customer and vehicle onto the sheet again. */
export async function refreshCopies(id: string): Promise<Pick<WorkSheet, "customer" | "vehicle">> {
  const { db } = await getFirebase();
  const sheet = await loadSheet(id);
  if (!sheet) throw new UserError("Tega naloga ni več.");
  const [customer, vehicle] = await Promise.all([
    getDoc(doc(db, COLLECTIONS.customers, sheet.customerId)),
    getDoc(doc(db, COLLECTIONS.vehicles, sheet.vehicleId)),
  ]);
  const { customer: newCustomer, vehicle: newVehicle } = await changeSheet(id, (current) => {
    // What was deleted in the meantime stays on the sheet as it is.
    const copies = {
      customer: customer.exists() ? sheetCustomer(customer.data() as Customer) : current.customer,
      vehicle: vehicle.exists() ? sheetVehicle(vehicle.data() as Vehicle) : current.vehicle,
    };
    return { ...copies, search: sheetSearchTokens({ number: current.number, ...copies }) };
  });
  return { customer: newCustomer, vehicle: newVehicle };
}

// ---- Photos: saved at once, apart from the form ----------------------------------------------

export function randomId(): string {
  return crypto.randomUUID().replaceAll("-", "");
}

export async function addPhoto(sheetId: string, file: File, plate: string): Promise<SheetPhoto[]> {
  const { storage } = await getFirebase();
  let blob: Blob;
  try {
    blob = await shrinkPhoto(file);
  } catch (error) {
    console.error(error);
    throw new UserError(`Datoteke »${file.name}« ni mogoče odpreti kot fotografijo.`);
  }
  const extension = blob.type === "image/webp" ? "webp" : "jpg";
  const path = `${COLLECTIONS.workSheets}/${sheetId}/${randomId()}.${extension}`;
  await uploadBytes(ref(storage, path), blob, { contentType: blob.type });
  const { photos } = await changeSheet(sheetId, (sheet) => {
    if (sheet.photos.length >= SHEET_LIMITS.photos) {
      throw new UserError(`Na nalogu je lahko največ ${SHEET_LIMITS.photos} fotografij.`);
    }
    const alt = `${plate}, fotografija ${sheet.photos.length + 1}`;
    return { photos: [...sheet.photos, { path, alt }] };
  });
  return photos;
}

export async function describePhoto(
  sheetId: string,
  path: string,
  alt: string,
): Promise<SheetPhoto[]> {
  const { photos } = await changeSheet(sheetId, (sheet) => ({
    photos: sheet.photos.map((photo) => (photo.path === path ? { ...photo, alt } : photo)),
  }));
  return photos;
}

export async function deletePhoto(sheetId: string, path: string): Promise<SheetPhoto[]> {
  const { storage } = await getFirebase();
  const { photos } = await changeSheet(sheetId, (sheet) => ({
    photos: sheet.photos.filter((photo) => photo.path !== path),
  }));
  await deleteObject(ref(storage, path));
  return photos;
}

/** A temporary address for showing the photo; needs staff access and is never stored. */
export async function photoUrl(path: string): Promise<string> {
  const { storage } = await getFirebase();
  return getDownloadURL(ref(storage, path));
}
