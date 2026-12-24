import {
  type Errors,
  type LabourLine,
  type PartLine,
  type SheetInput,
  type WorkSheet,
  validateSheet,
} from "@paler/shared";

import { parseNumber } from "./vehicle-form";

/** The form holds numbers as typed. */
export interface PartForm extends Omit<PartLine, "quantity"> {
  quantity: string;
}
export interface LabourForm extends Omit<LabourLine, "hours"> {
  hours: string;
}
export interface SheetForm extends Omit<SheetInput, "mileage" | "parts" | "labour"> {
  mileage: string;
  parts: PartForm[];
  labour: LabourForm[];
}

export const EMPTY_PART: PartForm = { name: "", code: "", quantity: "1", unit: "kos" };
export const EMPTY_LABOUR: LabourForm = { description: "", hours: "" };

/** "1,5" or "1.5" → 1.5; empty → null; anything else → NaN, which validation refuses. */
export function parseDecimal(text: string): number | null {
  const clean = text.trim().replace(",", ".");
  if (!clean) return null;
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : NaN;
}

/** 1.5 → "1,5" */
export function formatDecimal(value: number): string {
  return String(value).replace(".", ",");
}

export function toPart(line: PartForm): PartLine {
  return {
    name: line.name.trim(),
    code: line.code.trim(),
    quantity: parseDecimal(line.quantity) ?? NaN,
    unit: line.unit.trim(),
  };
}

export function toLabour(line: LabourForm): LabourLine {
  return { description: line.description.trim(), hours: parseDecimal(line.hours) };
}

/** A line that was added but never filled in is left out. */
export const isEmptyPart = (line: PartForm) => !line.name.trim() && !line.code.trim();
export const isEmptyLabour = (line: LabourForm) => !line.description.trim() && !line.hours.trim();

export function toSheetInput(form: SheetForm): SheetInput {
  return {
    status: form.status,
    receivedOn: form.receivedOn,
    promisedOn: form.promisedOn,
    finishedOn: form.finishedOn,
    mileage: parseNumber(form.mileage),
    request: form.request.trim(),
    findings: form.findings.trim(),
    workDone: form.workDone.trim(),
    parts: form.parts.filter((line) => !isEmptyPart(line)).map(toPart),
    labour: form.labour.filter((line) => !isEmptyLabour(line)).map(toLabour),
    note: form.note.trim(),
  };
}

export function toSheetForm(sheet: SheetInput | WorkSheet): SheetForm {
  return {
    status: sheet.status,
    receivedOn: sheet.receivedOn,
    promisedOn: sheet.promisedOn,
    finishedOn: sheet.finishedOn,
    mileage: sheet.mileage === null ? "" : String(sheet.mileage),
    request: sheet.request,
    findings: sheet.findings,
    workDone: sheet.workDone,
    parts: sheet.parts.map(({ name, code, quantity, unit }) => ({
      name,
      code,
      quantity: formatDecimal(quantity),
      unit,
    })),
    labour: sheet.labour.map(({ description, hours }) => ({
      description,
      hours: hours === null ? "" : formatDecimal(hours),
    })),
    note: sheet.note,
  };
}

export function validateSheetForm(form: SheetForm): Errors<SheetForm> {
  return validateSheet(toSheetInput(form));
}

/** Finished work gets today's date unless one is already there. */
export function withStatus(
  form: SheetForm,
  status: SheetForm["status"],
  today: string,
): Partial<SheetForm> {
  const finished = status === "zakljucen" || status === "prevzet";
  return finished && !form.finishedOn ? { status, finishedOn: today } : { status };
}
