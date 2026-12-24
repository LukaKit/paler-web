import { describe, expect, it } from "vitest";

import {
  LIMITS,
  customerSearchTokens,
  makeSlug,
  matchesSearch,
  normalizeText,
  parseSearch,
  plateKey,
  searchTokens,
  type CustomerInput,
  type VehicleInput,
  validateCustomer,
  validateVehicle,
  vehicleSearchTokens,
} from "./workshop";

describe("normalizeText", () => {
  it("drops diacritics and case", () => {
    expect(normalizeText("  Šoštanj   Čevljarna Žiga ")).toBe("sostanj cevljarna ziga");
  });
});

describe("plateKey", () => {
  it("removes spaces, dashes and dots", () => {
    expect(plateKey("ms ab-123")).toBe("MSAB123");
    expect(plateKey("MS.AB 123")).toBe("MSAB123");
  });
});

describe("searchTokens", () => {
  it("indexes every word with its prefixes from 2 characters", () => {
    expect(searchTokens("Pomgrad d.d.")).toEqual([
      "po",
      "pom",
      "pomg",
      "pomgr",
      "pomgra",
      "pomgrad",
      "d",
    ]);
  });

  it("finds names without diacritics", () => {
    expect(searchTokens("Čeh")).toContain("ceh");
  });

  it("never exceeds the limit", () => {
    const long = Array.from({ length: 50 }, (_, i) => `beseda${i}xxxxxxxx`).join(" ");
    expect(searchTokens(long).length).toBeLessThanOrEqual(LIMITS.searchTokens);
  });
});

describe("customerSearchTokens", () => {
  it("finds a customer by phone written with or without spaces", () => {
    const tokens = customerSearchTokens({
      name: "Pomgrad d.d.",
      phone: "02 530 82 00",
      email: "info@pomgrad.si",
      town: "Murska Sobota",
      taxNumber: "SI 12345678",
    });
    expect(tokens).toContain("025308200");
    expect(tokens).toContain("0253");
    expect(tokens).toContain("si12345678");
    expect(tokens).toContain("info");
    expect(tokens).toContain("sob");
  });
});

describe("vehicleSearchTokens", () => {
  it("finds a vehicle by plate prefix, model or the end of the VIN", () => {
    const tokens = vehicleSearchTokens({
      plate: "MS AB-123",
      make: "Škoda",
      model: "Octavia",
      vin: "TMBJJ7NE8J0123456",
    });
    expect(tokens).toContain("msab");
    expect(tokens).toContain("skoda");
    expect(tokens).toContain("oct");
    expect(tokens).toContain("j0123456");
  });
});

describe("makeSlug", () => {
  it("makes a document ID", () => {
    expect(makeSlug("Mercedes-Benz")).toBe("mercedes-benz");
    expect(makeSlug("Škoda")).toBe("skoda");
    expect(makeSlug("Alfa Romeo")).toBe("alfa-romeo");
  });
});

const customer: CustomerInput = {
  type: "oseba",
  name: "Janez Novak",
  phone: "",
  email: "",
  street: "",
  postcode: "",
  town: "",
  taxNumber: "",
  note: "",
};

describe("validateCustomer", () => {
  it("needs only the name", () => {
    expect(validateCustomer(customer)).toEqual({});
  });

  it("asks for a name in the words of the customer type", () => {
    expect(validateCustomer({ ...customer, name: " " }).name).toBe("Vpišite ime in priimek.");
    expect(validateCustomer({ ...customer, type: "podjetje", name: "" }).name).toBe(
      "Vpišite naziv.",
    );
  });

  it("allows a tax number only for legal entities", () => {
    expect(validateCustomer({ ...customer, taxNumber: "12345678" }).taxNumber).toBeDefined();
    expect(validateCustomer({ ...customer, type: "podjetje", taxNumber: "12345678" })).toEqual({});
  });

  it("checks email and lengths", () => {
    expect(validateCustomer({ ...customer, email: "janez@" }).email).toBeDefined();
    expect(validateCustomer({ ...customer, note: "x".repeat(LIMITS.note + 1) }).note).toBe(
      `Največ ${LIMITS.note} znakov.`,
    );
  });
});

const vehicle: VehicleInput = {
  plate: "MS AB-123",
  make: "",
  model: "",
  year: null,
  vin: "",
  mileage: null,
  customerId: "c1",
};

describe("validateVehicle", () => {
  const now = new Date("2026-12-19");

  it("needs only the plate and the owner", () => {
    expect(validateVehicle(vehicle, now)).toEqual({});
    expect(validateVehicle({ ...vehicle, plate: " - ", customerId: "" }, now)).toEqual({
      plate: "Vpišite registrsko številko.",
      customerId: "Izberite lastnika.",
    });
  });

  it("checks the VIN", () => {
    expect(validateVehicle({ ...vehicle, vin: "tmbjj7ne8j0123456" }, now)).toEqual({});
    expect(validateVehicle({ ...vehicle, vin: "TMBJJ7NE8J012345O" }, now).vin).toBeDefined();
    expect(validateVehicle({ ...vehicle, vin: "SHORT" }, now).vin).toBeDefined();
  });

  it("allows next year's models but not the future beyond", () => {
    expect(validateVehicle({ ...vehicle, year: 2027 }, now)).toEqual({});
    expect(validateVehicle({ ...vehicle, year: 2028 }, now).year).toBeDefined();
    expect(validateVehicle({ ...vehicle, year: 1899 }, now).year).toBeDefined();
  });

  it("needs whole, non-negative kilometres", () => {
    expect(validateVehicle({ ...vehicle, mileage: 0 }, now)).toEqual({});
    expect(validateVehicle({ ...vehicle, mileage: -1 }, now).mileage).toBeDefined();
    expect(validateVehicle({ ...vehicle, mileage: 1.5 }, now).mileage).toBeDefined();
  });
});

describe("parseSearch and matchesSearch", () => {
  const found = (tokens: string[], text: string) => {
    const search = parseSearch(text);
    return search !== null && matchesSearch(tokens, search);
  };
  const vehicle = vehicleSearchTokens({
    plate: "MS AB-123",
    make: "Škoda",
    model: "Octavia",
    vin: "TMBAG7NE0E0000001",
  });
  const customer = customerSearchTokens({
    name: "Janez Novak",
    phone: "031 333 967",
    email: "",
    town: "Rakičan",
    taxNumber: "",
  });

  it.each([
    "MSAB123",
    "ms ab-123",
    "ms ab",
    "skoda",
    "Octavia škoda",
    "TMBAG7NE0E0000001",
    "E0000001",
  ])("finds a vehicle by %s", (text) => expect(found(vehicle, text)).toBe(true));

  it.each(["novak janez", "jan", "031333967", "031 333", "novak rakičan", "Janez N"])(
    "finds a customer by %s",
    (text) => expect(found(customer, text)).toBe(true),
  );

  it("needs every word to fit, and at least two characters", () => {
    expect(found(customer, "janez kovač")).toBe(false);
    expect(parseSearch(" a ")).toBeNull();
    expect(parseSearch("--")).toBeNull();
  });
});
