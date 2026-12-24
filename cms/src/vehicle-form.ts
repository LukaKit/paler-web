import { type Errors, type VehicleInput, normalizeText, validateVehicle } from "@paler/shared";

import type { Owner } from "./workshop-store";

/** The form holds numbers as typed, and the owner with the name to show. */
export interface VehicleForm {
  plate: string;
  make: string;
  model: string;
  year: string;
  vin: string;
  mileage: string;
  owner: Owner | null;
}

/** "212.000 km" → 212000; empty → null; anything else → NaN, which validation refuses. */
export function parseNumber(text: string): number | null {
  const digits = text.replace(/km\s*$/i, "").replace(/[\s.]/g, "");
  if (!digits) return null;
  return /^\d+$/.test(digits) ? Number(digits) : NaN;
}

/** The catalogue's spelling of a typed name ("škoda" → "Škoda"); others stay as typed. */
export function catalogueName(names: readonly string[], typed: string): string {
  return names.find((name) => normalizeText(name) === normalizeText(typed)) ?? typed;
}

export function toInput(form: VehicleForm): VehicleInput {
  return {
    plate: form.plate,
    make: form.make,
    model: form.model,
    year: parseNumber(form.year),
    vin: form.vin.replace(/\s/g, "").toUpperCase(),
    mileage: parseNumber(form.mileage),
    customerId: form.owner?.id ?? "",
  };
}

export function toForm(input: VehicleInput, owner: Owner | null): VehicleForm {
  return {
    plate: input.plate,
    make: input.make,
    model: input.model,
    year: input.year === null ? "" : String(input.year),
    vin: input.vin,
    mileage: input.mileage === null ? "" : String(input.mileage),
    owner,
  };
}

export function validateForm(form: VehicleForm): Errors<VehicleForm> {
  const { customerId, ...errors } = validateVehicle(toInput(form));
  return customerId ? { ...errors, owner: customerId } : errors;
}
