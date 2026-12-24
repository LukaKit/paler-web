import { describe, expect, it } from "vitest";

import { catalogueName, parseNumber, toForm, toInput, validateForm } from "./vehicle-form";

const form = {
  plate: "ms ab-123",
  make: "Škoda",
  model: "Octavia",
  year: "2014",
  vin: "tmbag7ne 0e0000001",
  mileage: "187.300 km",
  owner: { id: "a", name: "Janez Novak" },
};

describe("vehicle form", () => {
  it("reads numbers the way people write them", () => {
    expect(parseNumber("212 000")).toBe(212000);
    expect(parseNumber(" ")).toBeNull();
    expect(parseNumber("veliko")).toBeNaN();
  });

  it("uses the catalogue's spelling when there is one", () => {
    expect(catalogueName(["Škoda", "Volkswagen"], "skoda ")).toBe("Škoda");
    expect(catalogueName(["Škoda"], "Tatra")).toBe("Tatra");
  });

  it("turns the typed values into a valid vehicle and back", () => {
    expect(validateForm(form)).toEqual({});
    const input = toInput(form);
    expect(input).toMatchObject({ year: 2014, mileage: 187300, vin: "TMBAG7NE0E0000001" });
    expect(toInput(toForm(input, form.owner))).toEqual(input);
  });

  it("reports a wrong number and a missing owner on their own fields", () => {
    expect(Object.keys(validateForm({ ...form, mileage: "?", owner: null })).sort()).toEqual([
      "mileage",
      "owner",
    ]);
  });
});
