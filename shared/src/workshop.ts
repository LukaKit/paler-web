// Customers, vehicles and the car makes catalogue (staff only, never public).
// Decided in the kickoff (docs/KICKOFF.md 3.4, 2026-12-19):
// - a customer is a natural person or a legal entity (company, s.p., public body); only the
//   name is required, every other field is optional (stored as "" or null, never missing);
// - an organisation is simply a legal-entity customer with many vehicles; no contact persons;
// - a vehicle has exactly one current owner (customerId); when it changes hands it is moved
//   to the new customer, and old work sheets keep their own copy of the previous owner.
// firestore.rules repeats these shapes and limits; the rules tests check both agree.

/** Firestore timestamp, without depending on a Firebase SDK. */
export interface TimestampLike {
  toDate(): Date;
}

export const CUSTOMER_TYPES = ["oseba", "podjetje"] as const;
export type CustomerType = (typeof CUSTOMER_TYPES)[number];

export const CUSTOMER_TYPE_LABELS: Record<CustomerType, string> = {
  oseba: "Fizična oseba",
  podjetje: "Pravna oseba",
};

/** Maximum lengths (characters) and sizes, enforced by firestore.rules. */
export const LIMITS = {
  name: 120,
  phone: 40,
  email: 120,
  street: 120,
  postcode: 10,
  town: 60,
  taxNumber: 20,
  note: 2000,
  plate: 15,
  make: 60,
  model: 80,
  vin: 17,
  searchTokens: 150,
  makeModels: 1000,
} as const;

export const MIN_VEHICLE_YEAR = 1900;
export const MAX_MILEAGE_KM = 3_000_000;

/** Who changed a document and when; set by the app, checked by the rules. */
export interface Stamps {
  createdAt: TimestampLike;
  createdBy: string;
  updatedAt: TimestampLike;
  updatedBy: string;
}

/** `customers/{id}` */
export interface Customer extends Stamps {
  type: CustomerType;
  /** Name and surname, or the company's name. Required. */
  name: string;
  phone: string;
  email: string;
  street: string;
  postcode: string;
  town: string;
  /** Davčna številka; legal entities only ("" for a person). */
  taxNumber: string;
  note: string;
  /** Search tokens (see searchTokens), written by the app on every save. */
  search: string[];
}

/** `vehicles/{id}` (random ID: in Slovenia the plate belongs to the owner, not the car). */
export interface Vehicle extends Stamps {
  /** Registration plate as written, e.g. "MS AB-123". Required. */
  plate: string;
  /** Plate without spaces and dashes, upper case, for exact lookups: "MSAB123". */
  plateKey: string;
  make: string;
  model: string;
  year: number | null;
  vin: string;
  mileage: number | null;
  /** The current owner (`customers/{id}`). */
  customerId: string;
  search: string[];
}

export const CAR_MAKE_SOURCES = ["seed", "online", "manual"] as const;
export type CarMakeSource = (typeof CAR_MAKE_SOURCES)[number];

/** `carMakes/{slug}`: one document per make, its models inside (one read per make). */
export interface CarMake {
  name: string;
  models: string[];
  source: CarMakeSource;
  updatedAt: TimestampLike;
  updatedBy: string;
}

// ---- Helpers --------------------------------------------------------------------------

/** Lower case, without diacritics (č → c), single spaces: for search. */
export function normalizeText(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Plate without spaces, dashes or dots, upper case: "ms ab-123" → "MSAB123". */
export function plateKey(plate: string): string {
  return plate.toUpperCase().replace(/[^\p{L}\p{N}]/gu, "");
}

const MAX_PREFIX = 15;

/**
 * Tokens for searching with `array-contains`: every word of the given texts and its
 * prefixes from 2 characters on, so typing "pom" finds "Pomgrad". Phone numbers and tax
 * numbers count as one word each (spaces removed).
 */
export function searchTokens(...texts: string[]): string[] {
  const tokens = new Set<string>();
  for (const text of texts) {
    for (const word of normalizeText(text).split(/[^\p{L}\p{N}]+/u)) {
      if (!word) continue;
      const max = Math.min(word.length, MAX_PREFIX);
      for (let length = Math.min(2, word.length); length <= max; length++) {
        tokens.add(word.slice(0, length));
      }
      if (word.length > MAX_PREFIX) tokens.add(word);
    }
  }
  return [...tokens].slice(0, LIMITS.searchTokens);
}

/** Digits of a phone number, so "031 333 967" and "031333967" find the same customer. */
function phoneWord(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function customerSearchTokens(
  customer: Pick<Customer, "name" | "phone" | "email" | "town" | "taxNumber">,
): string[] {
  return searchTokens(
    customer.name,
    phoneWord(customer.phone),
    customer.email.split("@")[0] ?? "",
    customer.town,
    customer.taxNumber.replace(/\s/g, ""),
  );
}

export function vehicleSearchTokens(
  vehicle: Pick<Vehicle, "plate" | "make" | "model" | "vin">,
): string[] {
  const vin = vehicle.vin.toUpperCase();
  return searchTokens(plateKey(vehicle.plate), vehicle.make, vehicle.model, vin, vin.slice(-8));
}

/**
 * What the staff typed, prepared for searching. The words match in any order; `joined` is
 * everything together, because plates and phone numbers are often typed with spaces or
 * dashes ("ms ab-123", "031 333 967"). Null when there is too little to search for.
 */
export function parseSearch(text: string): { words: string[]; joined: string } | null {
  const all = normalizeText(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  const joined = all.join("").slice(0, MAX_PREFIX);
  if (joined.length < 2) return null;
  // Single letters have no token of their own (tokens start at 2 characters).
  const words = all.filter((word) => word.length > 1).map((word) => word.slice(0, MAX_PREFIX));
  return { words, joined };
}

/** Whether a document with these search tokens fits everything that was typed. */
export function matchesSearch(
  tokens: readonly string[],
  { words, joined }: { words: string[]; joined: string },
): boolean {
  return (
    tokens.includes(joined) || (words.length > 0 && words.every((word) => tokens.includes(word)))
  );
}

/** Document ID for a make: "Mercedes-Benz" → "mercedes-benz", "Škoda" → "skoda". */
export function makeSlug(name: string): string {
  return normalizeText(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// ---- Validation (forms; the rules check the same) --------------------------------------

export type Errors<T> = Partial<Record<keyof T, string>>;

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** VIN: 17 characters, letters I, O and Q are never used. */
const VIN = /^[A-HJ-NPR-Z0-9]{17}$/;

export type CustomerInput = Pick<
  Customer,
  "type" | "name" | "phone" | "email" | "street" | "postcode" | "town" | "taxNumber" | "note"
>;

export function tooLong(value: string, max: number): string | undefined {
  return value.length > max ? `Največ ${max} znakov.` : undefined;
}

export function validateCustomer(input: CustomerInput): Errors<CustomerInput> {
  const errors: Errors<CustomerInput> = {};
  if (!CUSTOMER_TYPES.includes(input.type)) errors.type = "Izberite vrsto stranke.";
  if (!input.name.trim()) {
    errors.name = input.type === "podjetje" ? "Vpišite naziv." : "Vpišite ime in priimek.";
  }
  if (input.email && !EMAIL.test(input.email)) errors.email = "E-naslov ni pravilen.";
  if (input.type === "oseba" && input.taxNumber) {
    errors.taxNumber = "Davčno številko vpišite samo pri pravni osebi.";
  }
  for (const field of [
    "name",
    "phone",
    "email",
    "street",
    "postcode",
    "town",
    "taxNumber",
    "note",
  ] as const) {
    errors[field] ??= tooLong(input[field], LIMITS[field]);
    if (!errors[field]) delete errors[field];
  }
  return errors;
}

export type VehicleInput = Pick<
  Vehicle,
  "plate" | "make" | "model" | "year" | "vin" | "mileage" | "customerId"
>;

export function validateVehicle(input: VehicleInput, now = new Date()): Errors<VehicleInput> {
  const errors: Errors<VehicleInput> = {};
  if (!plateKey(input.plate)) errors.plate = "Vpišite registrsko številko.";
  if (input.vin && !VIN.test(input.vin.toUpperCase())) {
    errors.vin = "VIN ima 17 znakov (brez črk I, O in Q).";
  }
  const maxYear = now.getFullYear() + 1;
  if (
    input.year !== null &&
    (!Number.isInteger(input.year) || input.year < MIN_VEHICLE_YEAR || input.year > maxYear)
  ) {
    errors.year = `Letnik mora biti med ${MIN_VEHICLE_YEAR} in ${maxYear}.`;
  }
  if (
    input.mileage !== null &&
    (!Number.isInteger(input.mileage) || input.mileage < 0 || input.mileage > MAX_MILEAGE_KM)
  ) {
    errors.mileage = "Kilometri morajo biti celo število, 0 ali več.";
  }
  if (!input.customerId) errors.customerId = "Izberite lastnika.";
  for (const field of ["plate", "make", "model"] as const) {
    errors[field] ??= tooLong(input[field], LIMITS[field]);
    if (!errors[field]) delete errors[field];
  }
  return errors;
}
