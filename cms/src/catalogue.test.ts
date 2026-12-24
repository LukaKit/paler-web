import { describe, expect, it, vi } from "vitest";

import { CAR_MAKE_SOURCES, LIMITS } from "@paler/shared";

import base from "./car-makes.json";
import { REGISTER_MAKES, type RegisterRow, mergeMakes, newModels, readRegister } from "./catalogue";

const row = (merk: string, handelsbenaming: string, n = 5000): RegisterRow => ({
  merk,
  handelsbenaming,
  n: String(n),
});

describe("starting list", () => {
  it("fits the form and has no repeated names", () => {
    const makes = Object.entries(base).map(([name, models]) => ({ name, models }));
    expect(mergeMakes(makes).flatMap(({ models }) => models)).toHaveLength(
      makes.flatMap(({ models }) => models).length,
    );
    for (const { name, models } of makes) {
      expect(name.length).toBeLessThanOrEqual(LIMITS.make);
      for (const model of models) expect(model.length).toBeLessThanOrEqual(LIMITS.model);
    }
    expect(CAR_MAKE_SOURCES).toContain("online");
  });
});

describe("mergeMakes", () => {
  it("adds models to a make and ignores the spelling of repeated ones", () => {
    const merged = mergeMakes(
      [{ name: "Škoda", models: ["Octavia"] }],
      [
        { name: "Skoda", models: ["OCTAVIA", "Epiq"] },
        { name: "Dacia", models: ["Logan"] },
      ],
    );
    expect(merged).toEqual([
      { name: "Dacia", models: ["Logan"] },
      { name: "Škoda", models: ["Epiq", "Octavia"] },
    ]);
  });
});

describe("newModels", () => {
  const catalogue = [
    { name: "Škoda", models: ["Octavia", "Enyaq"] },
    { name: "Fiat", models: ["500", "Panda"] },
    { name: "BMW", models: ["Serija 3", "X1"] },
    { name: "Mercedes-Benz", models: ["Razred A"] },
    { name: "Mazda", models: ["6"] },
  ];

  it("offers only models that are missing, without versions of known ones", () => {
    const rows = [
      row("SKODA", "OCTAVIA RS"),
      row("SKODA", "ENYAQ 80X"),
      row("SKODA", "ENYAQ80"),
      row("SKODA", "PEAQ"),
      row("SKODA", "PEAQ 90"),
      row("FIAT", "FIAT 500"),
      row("FIAT", "NUOVA 500"),
      row("FIAT", "FIAT TALENTO"),
      row("MAZDA", "EZ-6"),
      row("SKODA", "EPIQ 155KW"),
    ];
    expect(newModels(rows, catalogue)).toEqual([
      { name: "Škoda", models: ["Peaq", "Epiq"] },
      { name: "Fiat", models: ["Talento"] },
      { name: "Mazda", models: ["EZ-6"] },
    ]);
  });

  it("leaves out type codes, engine names and rare names", () => {
    const rows = [
      row("BMW", "320I"),
      row("BMW", "M340I XDRIVE"),
      row("BMW", "3ER REIHE"),
      row("MERCEDES-BENZ", "A 180"),
      row("FIAT", "230"),
      row("FIAT", "0*****"),
      row("MAZDA", "MAZDA6"),
      row("SKODA", "1000 MB K6"),
      row("SKODA", "SOMETHING", 20),
    ];
    expect(newModels(rows, catalogue)).toEqual([]);
  });

  it("puts makes with another name in the register under ours", () => {
    expect(newModels([row("BMW I", "IX9")], catalogue)).toEqual([{ name: "BMW", models: ["IX9"] }]);
  });

  it("knows every make it looks for", () => {
    const makes = Object.entries(base).map(([name, models]) => ({ name, models }));
    const names = makes.map(({ name }) => name);
    const found = newModels(
      REGISTER_MAKES.map((make) => row(make, "WHOLLY NEW")),
      makes,
    );
    expect(found.filter(({ name }) => !names.includes(name))).toEqual([]);
    expect(found).toHaveLength(REGISTER_MAKES.length - 1); // BMW I belongs to BMW
  });
});

describe("readRegister", () => {
  it("keeps what it could read and says which makes failed", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const progress = vi.fn();
    const result = await readRegister(["A", "B", "C"], progress, async (make) => {
      if (make === "B") throw new Error("down");
      return [row(make, "ONE")];
    });
    expect(result.rows.map(({ merk }) => merk).sort()).toEqual(["A", "C"]);
    expect(result.failed).toEqual(["B"]);
    expect(progress).toHaveBeenLastCalledWith(3);
  });
});
