import {
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
  addDoc,
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  startAfter,
  updateDoc,
  where,
} from "firebase/firestore/lite";

import {
  COLLECTIONS,
  type CarMake,
  type Customer,
  type CustomerInput,
  type Vehicle,
  type VehicleInput,
  customerSearchTokens,
  makeSlug,
  matchesSearch,
  parseSearch,
  plateKey,
  vehicleSearchTokens,
} from "@paler/shared";

import { type Make, mergeMakes } from "./catalogue";
import { getFirebase } from "./firebase";
import { patient } from "./patient";
import { stamp } from "./stamp";
import { UserError } from "./use-content-form";

// Reads and writes of customers and vehicles. firestore.rules checks every write again.

export const PAGE_SIZE = 20;
/** Reads per step while searching, and the most steps for one "page" of results. */
const SEARCH_STEP = 50;
const SEARCH_STEPS = 6;

export type Cursor = QueryDocumentSnapshot<DocumentData>;
export interface Results<Row> {
  rows: Row[];
  /** Where the next page starts; null when there is nothing more. */
  next: Cursor | null;
}

/**
 * Without a search text: the given list, by default the most recently changed first. With one: Firestore finds documents
 * with the most telling word (or everything typed together), the other words are checked
 * here. Search results have no order of their own, so no composite index is needed.
 */
export async function find<T extends { search: string[] }>(
  name: string,
  text: string,
  after?: Cursor,
  list: QueryConstraint[] = [orderBy("updatedAt", "desc")],
): Promise<Results<{ id: string; data: T }>> {
  const { db } = await getFirebase();
  const all = collection(db, name);
  const search = parseSearch(text);

  if (!search) {
    const { docs } = await getDocs(
      query(all, ...list, ...(after ? [startAfter(after)] : []), limit(PAGE_SIZE + 1)),
    );
    const page = docs.slice(0, PAGE_SIZE);
    return {
      rows: page.map((item) => ({ id: item.id, data: item.data() as T })),
      next: docs.length > PAGE_SIZE ? page[page.length - 1] : null,
    };
  }

  const longest = [...search.words].sort((a, b) => b.length - a.length)[0] ?? search.joined;
  const tokens = [...new Set([search.joined, longest])];
  const rows: { id: string; data: T }[] = [];
  let cursor = after;
  for (let step = 0; step < SEARCH_STEPS; step++) {
    const { docs } = await getDocs(
      query(
        all,
        where("search", "array-contains-any", tokens),
        ...(cursor ? [startAfter(cursor)] : []),
        limit(SEARCH_STEP),
      ),
    );
    for (const item of docs) {
      const data = item.data() as T;
      if (matchesSearch(data.search, search)) rows.push({ id: item.id, data });
    }
    if (docs.length < SEARCH_STEP) return { rows, next: null };
    cursor = docs[docs.length - 1];
    if (rows.length >= PAGE_SIZE) break;
  }
  return { rows, next: cursor ?? null };
}

const compare = new Intl.Collator("sl", { numeric: true }).compare;

// ---- Customers -----------------------------------------------------------------------------

export interface CustomerRow {
  id: string;
  type: Customer["type"];
  name: string;
  phone: string;
  town: string;
}

export async function findCustomers(text: string, after?: Cursor): Promise<Results<CustomerRow>> {
  const { rows, next } = await find<Customer>(COLLECTIONS.customers, text, after);
  const customers = rows.map(({ id, data }) => ({
    id,
    type: data.type,
    name: data.name,
    phone: data.phone,
    town: data.town,
  }));
  if (parseSearch(text)) customers.sort((a, b) => compare(a.name, b.name));
  return { rows: customers, next };
}

export async function loadCustomer(id: string): Promise<CustomerInput | null> {
  const { db } = await getFirebase();
  const snapshot = await getDoc(doc(db, COLLECTIONS.customers, id));
  if (!snapshot.exists()) return null;
  const data = snapshot.data() as Customer;
  return {
    type: data.type,
    name: data.name,
    phone: data.phone,
    email: data.email,
    street: data.street,
    postcode: data.postcode,
    town: data.town,
    taxNumber: data.taxNumber,
    note: data.note,
  };
}

/** Creates (no `id`) or updates a customer; returns the ID. */
export async function saveCustomer(input: CustomerInput, id: string | null): Promise<string> {
  const { db } = await getFirebase();
  const clean: CustomerInput = {
    type: input.type,
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    street: input.street.trim(),
    postcode: input.postcode.trim(),
    town: input.town.trim(),
    taxNumber: input.type === "podjetje" ? input.taxNumber.trim() : "",
    note: input.note.trim(),
  };
  return write(COLLECTIONS.customers, { ...clean, search: customerSearchTokens(clean) }, id, db);
}

export async function deleteCustomer(id: string): Promise<void> {
  const { db } = await getFirebase();
  const owned = await getDocs(
    query(collection(db, COLLECTIONS.vehicles), where("customerId", "==", id), limit(1)),
  );
  if (!owned.empty) {
    throw new UserError(
      "Stranka ima vozila, zato je ni mogoče izbrisati. Najprej jih prenesite na drugo stranko ali izbrišite.",
    );
  }
  await deleteDoc(doc(db, COLLECTIONS.customers, id));
}

async function write(
  name: string,
  data: DocumentData,
  id: string | null,
  db: Awaited<ReturnType<typeof getFirebase>>["db"],
): Promise<string> {
  const stamps = await stamp();
  if (id) {
    await updateDoc(doc(db, name, id), { ...data, ...stamps });
    return id;
  }
  const created = await addDoc(collection(db, name), {
    ...data,
    ...stamps,
    createdAt: stamps.updatedAt,
    createdBy: stamps.updatedBy,
  });
  return created.id;
}

// ---- Vehicles ------------------------------------------------------------------------------

export interface VehicleRow {
  id: string;
  plate: string;
  /** "Škoda Octavia, 2014"; may be empty. */
  description: string;
  owner: string;
}

export function describeVehicle(vehicle: Pick<Vehicle, "make" | "model" | "year">): string {
  const name = [vehicle.make, vehicle.model].filter(Boolean).join(" ");
  return [name, vehicle.year].filter(Boolean).join(", ");
}

/** Names of these customers, read together (Firestore takes up to 30 IDs at once). */
async function customerNames(ids: string[]): Promise<Map<string, string>> {
  const { db } = await getFirebase();
  const unique = [...new Set(ids)];
  const groups = Array.from({ length: Math.ceil(unique.length / 30) }, (_, i) =>
    unique.slice(i * 30, i * 30 + 30),
  );
  const snapshots = await Promise.all(
    groups.map((group) =>
      getDocs(query(collection(db, COLLECTIONS.customers), where(documentId(), "in", group))),
    ),
  );
  return new Map(
    snapshots.flatMap(({ docs }) => docs.map((item) => [item.id, (item.data() as Customer).name])),
  );
}

export async function findVehicles(text: string, after?: Cursor): Promise<Results<VehicleRow>> {
  const { rows, next } = await find<Vehicle>(COLLECTIONS.vehicles, text, after);
  const names = await customerNames(rows.map(({ data }) => data.customerId));
  const vehicles = rows.map(({ id, data }) => ({
    id,
    plate: data.plate,
    description: describeVehicle(data),
    owner: names.get(data.customerId) ?? "",
  }));
  if (parseSearch(text)) vehicles.sort((a, b) => compare(a.plate, b.plate));
  return { rows: vehicles, next };
}

/** The most vehicles shown on a customer's page. */
export const MAX_OWNED = 200;

export async function vehiclesOf(customerId: string): Promise<VehicleRow[]> {
  const { db } = await getFirebase();
  const { docs } = await getDocs(
    query(
      collection(db, COLLECTIONS.vehicles),
      where("customerId", "==", customerId),
      limit(MAX_OWNED),
    ),
  );
  return docs
    .map((item) => {
      const data = item.data() as Vehicle;
      return { id: item.id, plate: data.plate, description: describeVehicle(data), owner: "" };
    })
    .sort((a, b) => compare(a.plate, b.plate));
}

export interface Owner {
  id: string;
  name: string;
}

export async function loadOwner(id: string): Promise<Owner | null> {
  const customer = await loadCustomer(id);
  return customer && { id, name: customer.name };
}

export async function loadVehicle(
  id: string,
): Promise<{ input: VehicleInput; owner: Owner | null } | null> {
  const { db } = await getFirebase();
  const snapshot = await getDoc(doc(db, COLLECTIONS.vehicles, id));
  if (!snapshot.exists()) return null;
  const { plate, make, model, year, vin, mileage, customerId } = snapshot.data() as Vehicle;
  return {
    input: { plate, make, model, year, vin, mileage, customerId },
    owner: await loadOwner(customerId),
  };
}

export async function saveVehicle(input: VehicleInput, id: string | null): Promise<string> {
  const { db } = await getFirebase();
  const clean: VehicleInput = {
    plate: input.plate.trim().replace(/\s+/g, " ").toUpperCase(),
    make: input.make.trim(),
    model: input.model.trim(),
    year: input.year,
    vin: input.vin.toUpperCase(),
    mileage: input.mileage,
    customerId: input.customerId,
  };
  return write(
    COLLECTIONS.vehicles,
    { ...clean, plateKey: plateKey(clean.plate), search: vehicleSearchTokens(clean) },
    id,
    db,
  );
}

/** Another vehicle with the same plate, if there is one. */
export async function samePlate(plate: string, ownId: string | null): Promise<VehicleRow | null> {
  const { db } = await getFirebase();
  const { docs } = await getDocs(
    query(collection(db, COLLECTIONS.vehicles), where("plateKey", "==", plateKey(plate)), limit(2)),
  );
  const other = docs.find((item) => item.id !== ownId);
  if (!other) return null;
  const data = other.data() as Vehicle;
  const owner = await loadOwner(data.customerId);
  return {
    id: other.id,
    plate: data.plate,
    description: describeVehicle(data),
    owner: owner?.name ?? "",
  };
}

export async function deleteVehicle(id: string): Promise<void> {
  const { db } = await getFirebase();
  await deleteDoc(doc(db, COLLECTIONS.vehicles, id));
}

// ---- Makes and models ------------------------------------------------------------------------

let makes: Promise<Make[]> | undefined;

/** The starting list with everything added later; read once per visit, it hardly ever changes. */
export function loadMakes(): Promise<Make[]> {
  makes ??= Promise.all([
    import("./car-makes.json"),
    getFirebase().then(({ db }) =>
      patient(() => getDocs(query(collection(db, COLLECTIONS.carMakes), limit(500)))),
    ),
  ])
    .then(([base, { docs }]) =>
      mergeMakes(
        Object.entries(base.default).map(([name, models]) => ({ name, models })),
        docs.map((item) => item.data() as CarMake),
      ),
    )
    .catch((error: unknown) => {
      makes = undefined;
      throw error;
    });
  return makes;
}

/** Adds models found online; what is already in the catalogue stays. */
export async function addModels(added: Make[]): Promise<void> {
  const { db } = await getFirebase();
  const stamps = await stamp();
  try {
    for (const { name, models } of added) {
      const target = doc(db, COLLECTIONS.carMakes, makeSlug(name));
      await runTransaction(db, async (transaction) => {
        const saved = (await transaction.get(target)).data() as CarMake | undefined;
        const [merged] = mergeMakes([{ name, models: saved?.models ?? [] }], [{ name, models }]);
        transaction.set(target, { ...merged, source: "online", ...stamps });
      });
    }
  } finally {
    makes = undefined;
  }
}
