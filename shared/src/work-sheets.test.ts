import { describe, expect, it } from "vitest";

import {
  type SheetInput,
  isDay,
  sheetNumber,
  sheetSearchTokens,
  validateNewSheet,
  validateSheet,
} from "./work-sheets";
import { LIMITS, matchesSearch, parseSearch } from "./workshop";

const sheet: SheetInput = {
  status: "odprt",
  receivedOn: "2026-12-24",
  promisedOn: "",
  finishedOn: "",
  mileage: null,
  request: "Menjava olja",
  findings: "",
  workDone: "",
  parts: [{ name: "Oljni filter", code: "", quantity: 1, unit: "kos" }],
  labour: [{ description: "Menjava", hours: null }],
  note: "",
};

describe("work sheets", () => {
  it("numbers sheets per year", () => {
    expect(sheetNumber(2027, 1)).toBe("2027-0001");
    expect(sheetNumber(2027, 12345)).toBe("2027-12345");
  });

  it("knows real days", () => {
    expect(isDay("2028-02-29")).toBe(true);
    expect(isDay("2027-02-29")).toBe(false);
    expect(isDay("24. 12. 2026")).toBe(false);
  });

  it("finds a sheet by number, plate, customer or phone", () => {
    const tokens = sheetSearchTokens({
      number: "2026-0012",
      customer: {
        type: "oseba",
        name: "Janez Novak",
        phone: "031 333 967",
        email: "",
        street: "",
        postcode: "",
        town: "",
        taxNumber: "",
      },
      vehicle: { plate: "MS AB-123", make: "Škoda", model: "Octavia", year: null, vin: "" },
    });
    for (const text of ["2026-0012", "0012", "ms ab-123", "novak skoda", "031333967"]) {
      expect(matchesSearch(tokens, parseSearch(text)!), text).toBe(true);
    }
    expect(matchesSearch(tokens, parseSearch("2026-0013")!)).toBe(false);
    expect(tokens.length).toBeLessThanOrEqual(LIMITS.searchTokens);
  });

  it("accepts a correct sheet and reports wrong fields and lines", () => {
    expect(validateSheet(sheet)).toEqual({});
    const wrong = validateSheet({
      ...sheet,
      receivedOn: "",
      mileage: -1,
      parts: [{ name: "Olje", code: "", quantity: NaN, unit: "l" }],
      labour: [{ description: " ", hours: 1 }],
    });
    expect(Object.keys(wrong).sort()).toEqual(["labour", "mileage", "parts", "receivedOn"]);
  });

  it("needs a vehicle, a day and the request for a new sheet", () => {
    const input = { id: "a".repeat(32), vehicleId: "v", receivedOn: "2026-12-24" };
    const rest = { promisedOn: "", mileage: null, request: "Zavore" };
    expect(validateNewSheet({ ...input, ...rest })).toEqual({});
    const empty = validateNewSheet({ ...input, ...rest, id: "../x", vehicleId: "", request: " " });
    expect(Object.keys(empty).sort()).toEqual(["id", "request", "vehicleId"]);
  });
});
