// Work sheets (delovni nalogi): staff only, never public.
// PROPOSAL built from the meeting notes (docs/KICKOFF.md 3.4, 2026-12-24); the workshop still
// has to confirm the fields and statuses. No prices: the owner decides about them at the end,
// and a work sheet is never an invoice.
// A sheet is created only by the createWorkSheet function, which assigns the number and copies
// the customer and the vehicle onto the sheet, so later changes of ownership don't touch it.
import {
  type Customer,
  type Errors,
  LIMITS,
  MAX_MILEAGE_KM,
  type Stamps,
  type Vehicle,
  customerSearchTokens,
  searchTokens,
  tooLong,
  vehicleSearchTokens,
} from "./workshop";

export const WORK_SHEET_STATUSES = [
  "odprt",
  "v_delu",
  "caka",
  "zakljucen",
  "prevzet",
  "preklican",
] as const;
export type WorkSheetStatus = (typeof WORK_SHEET_STATUSES)[number];

export const WORK_SHEET_STATUS_LABELS: Record<WorkSheetStatus, string> = {
  odprt: "Odprt",
  v_delu: "V delu",
  caka: "Čaka na dele",
  zakljucen: "Zaključen",
  prevzet: "Prevzet",
  preklican: "Preklican",
};

/** The vehicle is still in the workshop. */
export const ACTIVE_STATUSES: readonly WorkSheetStatus[] = ["odprt", "v_delu", "caka", "zakljucen"];

/** Only an admin may change a sheet that was picked up or cancelled. */
export function isLocked(status: WorkSheetStatus): boolean {
  return status === "prevzet" || status === "preklican";
}

export const SHEET_LIMITS = {
  text: 5000,
  partName: 200,
  partCode: 60,
  unit: 15,
  labour: 500,
  quantity: 100_000,
  hours: 1000,
  parts: 100,
  labourLines: 50,
  photos: 30,
  alt: 200,
} as const;

/** Largest photo file accepted by storage.rules. */
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export type SheetCustomer = Pick<
  Customer,
  "type" | "name" | "phone" | "email" | "street" | "postcode" | "town" | "taxNumber"
>;
export type SheetVehicle = Pick<Vehicle, "plate" | "make" | "model" | "year" | "vin">;

export interface PartLine {
  name: string;
  code: string;
  quantity: number;
  unit: string;
}

export interface LabourLine {
  description: string;
  hours: number | null;
}

export interface SheetPhoto {
  /** Storage path: workSheets/{sheetId}/{random}.webp or .jpg */
  path: string;
  alt: string;
}

/** `workSheets/{id}` */
export interface WorkSheet extends Stamps {
  /** "2027-0001", assigned by the function, never changed. */
  number: string;
  status: WorkSheetStatus;
  customerId: string;
  vehicleId: string;
  customer: SheetCustomer;
  vehicle: SheetVehicle;
  /** Days as "YYYY-MM-DD"; "" when not known. */
  receivedOn: string;
  promisedOn: string;
  finishedOn: string;
  /** On arrival. */
  mileage: number | null;
  /** What the customer asked for. */
  request: string;
  findings: string;
  workDone: string;
  parts: PartLine[];
  labour: LabourLine[];
  /** For the workshop only: not on the printed copy. */
  note: string;
  photos: SheetPhoto[];
  search: string[];
}

export function sheetCustomer(customer: SheetCustomer): SheetCustomer {
  const { type, name, phone, email, street, postcode, town, taxNumber } = customer;
  return { type, name, phone, email, street, postcode, town, taxNumber };
}

export function sheetVehicle(vehicle: SheetVehicle): SheetVehicle {
  const { plate, make, model, year, vin } = vehicle;
  return { plate, make, model, year, vin };
}

export function sheetSearchTokens(
  sheet: Pick<WorkSheet, "number" | "customer" | "vehicle">,
): string[] {
  const all = [
    ...searchTokens(sheet.number, sheet.number.replace("-", "")),
    ...vehicleSearchTokens(sheet.vehicle),
    ...customerSearchTokens(sheet.customer),
  ];
  return [...new Set(all)].slice(0, LIMITS.searchTokens);
}

/** 7 → "2027-0007" */
export function sheetNumber(year: number, count: number): string {
  return `${year}-${String(count).padStart(4, "0")}`;
}

/** `counters/{id}`: { last } per year, so numbering restarts every January. */
export function sheetCounterId(year: number): string {
  return `workSheets-${year}`;
}

// ---- Validation -------------------------------------------------------------------------

/** What the app sends to the createWorkSheet function. */
export interface NewSheetInput {
  /** Random ID chosen by the app, so a repeated request doesn't create a second sheet. */
  id: string;
  vehicleId: string;
  receivedOn: string;
  promisedOn: string;
  mileage: number | null;
  request: string;
}

export type SheetInput = Pick<
  WorkSheet,
  | "status"
  | "receivedOn"
  | "promisedOn"
  | "finishedOn"
  | "mileage"
  | "request"
  | "findings"
  | "workDone"
  | "parts"
  | "labour"
  | "note"
>;

/** A real calendar day as "YYYY-MM-DD". */
export function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function mileageError(mileage: number | null): string | undefined {
  const valid =
    mileage === null || (Number.isInteger(mileage) && mileage >= 0 && mileage <= MAX_MILEAGE_KM);
  return valid ? undefined : "Kilometri morajo biti celo število, 0 ali več.";
}

function dayErrors(input: { receivedOn: string; promisedOn: string; finishedOn?: string }) {
  const wrong = "Datum ni pravilen.";
  return {
    receivedOn: isDay(input.receivedOn) ? undefined : "Vpišite datum sprejema.",
    promisedOn: !input.promisedOn || isDay(input.promisedOn) ? undefined : wrong,
    finishedOn: !input.finishedOn || isDay(input.finishedOn) ? undefined : wrong,
  };
}

function onlyFound<T>(errors: Errors<T>): Errors<T> {
  return Object.fromEntries(Object.entries(errors).filter(([, error]) => error)) as Errors<T>;
}

export function validateNewSheet(input: NewSheetInput): Errors<NewSheetInput> {
  const { receivedOn, promisedOn } = dayErrors(input);
  return onlyFound<NewSheetInput>({
    id: /^[A-Za-z0-9]{16,64}$/.test(input.id) ? undefined : "Napačna oznaka naloga.",
    vehicleId: input.vehicleId ? undefined : "Izberite vozilo.",
    receivedOn,
    promisedOn,
    mileage: mileageError(input.mileage),
    request: input.request.trim()
      ? tooLong(input.request, SHEET_LIMITS.text)
      : "Vpišite, kaj želi stranka.",
  });
}

/** What is wrong with a line, or undefined. */
export function partError(line: PartLine): string | undefined {
  if (!line.name.trim()) return "Vpišite naziv dela.";
  if (!(line.quantity > 0 && line.quantity <= SHEET_LIMITS.quantity)) {
    return "Količina mora biti število, večje od 0.";
  }
  return (
    tooLong(line.name, SHEET_LIMITS.partName) ??
    tooLong(line.code, SHEET_LIMITS.partCode) ??
    tooLong(line.unit, SHEET_LIMITS.unit)
  );
}

export function labourError(line: LabourLine): string | undefined {
  if (!line.description.trim()) return "Vpišite opis dela.";
  if (line.hours !== null && !(line.hours > 0 && line.hours <= SHEET_LIMITS.hours)) {
    return "Ure morajo biti število, večje od 0.";
  }
  return tooLong(line.description, SHEET_LIMITS.labour);
}

export function validateSheet(input: SheetInput): Errors<SheetInput> {
  const long = (text: string) => tooLong(text, SHEET_LIMITS.text);
  return onlyFound<SheetInput>({
    status: WORK_SHEET_STATUSES.includes(input.status) ? undefined : "Izberite stanje.",
    ...dayErrors(input),
    mileage: mileageError(input.mileage),
    request: long(input.request),
    findings: long(input.findings),
    workDone: long(input.workDone),
    note: long(input.note),
    parts:
      input.parts.length > SHEET_LIMITS.parts
        ? `Največ ${SHEET_LIMITS.parts} vrstic.`
        : input.parts.map(partError).find(Boolean),
    labour:
      input.labour.length > SHEET_LIMITS.labourLines
        ? `Največ ${SHEET_LIMITS.labourLines} vrstic.`
        : input.labour.map(labourError).find(Boolean),
  });
}
