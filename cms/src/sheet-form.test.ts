import { describe, expect, it } from "vitest";

import {
  EMPTY_LABOUR,
  EMPTY_PART,
  type SheetForm,
  parseDecimal,
  toSheetForm,
  toSheetInput,
  validateSheetForm,
  withStatus,
} from "./sheet-form";

const form: SheetForm = {
  status: "odprt",
  receivedOn: "2026-12-24",
  promisedOn: "",
  finishedOn: "",
  mileage: "187.300",
  request: "Servis",
  findings: "",
  workDone: "",
  parts: [{ name: "Olje", code: "", quantity: "4,5", unit: "l" }],
  labour: [{ description: "Menjava", hours: "" }],
  note: "",
};

describe("work-sheet form", () => {
  it("reads decimals with a comma or a point", () => {
    expect(parseDecimal("1,5")).toBe(1.5);
    expect(parseDecimal("2.25")).toBe(2.25);
    expect(parseDecimal("")).toBeNull();
    expect(parseDecimal("1,5 h")).toBeNaN();
  });

  it("turns typed values into a sheet and back", () => {
    expect(validateSheetForm(form)).toEqual({});
    const input = toSheetInput(form);
    expect(input).toMatchObject({ mileage: 187300, parts: [{ quantity: 4.5 }] });
    expect(input.labour).toEqual([{ description: "Menjava", hours: null }]);
    expect(toSheetInput(toSheetForm(input))).toEqual(input);
  });

  it("leaves out untouched lines but reports half-filled ones", () => {
    const added = { ...form, parts: [EMPTY_PART], labour: [EMPTY_LABOUR] };
    expect(toSheetInput(added)).toMatchObject({ parts: [], labour: [] });
    expect(validateSheetForm(added)).toEqual({});
    const half = { ...form, parts: [{ ...EMPTY_PART, code: "X1" }] };
    expect(validateSheetForm(half).parts).toBe("Vpišite naziv dela.");
  });

  it("dates finished work once", () => {
    expect(withStatus(form, "zakljucen", "2026-12-27")).toHaveProperty("finishedOn", "2026-12-27");
    expect(withStatus({ ...form, finishedOn: "2026-12-25" }, "prevzet", "2026-12-27")).toEqual({
      status: "prevzet",
    });
    expect(withStatus(form, "v_delu", "2026-12-27")).toEqual({ status: "v_delu" });
  });
});
