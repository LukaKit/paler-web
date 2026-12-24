import { normalizeText } from "@paler/shared";

import { patient } from "./patient";

// The makes and models catalogue: a starting list that is part of the app (car-makes.json)
// plus what staff added later (Firestore, carMakes). New models are looked for in the open
// data of the Dutch vehicle register, which knows every car sold in Europe. Its names are
// untidy ("ID.4 PRO 150 KW"), so they are filtered here and a person picks what to add.

export interface Make {
  name: string;
  models: string[];
}

/** One line of the register: how many vehicles have this make and commercial name. */
export interface RegisterRow {
  merk?: string;
  handelsbenaming?: string;
  n: string;
}

const compare = new Intl.Collator("sl", { numeric: true }).compare;

/** Joins lists of makes; the first spelling of a name is kept. */
export function mergeMakes(...lists: Make[][]): Make[] {
  const makes = new Map<string, { name: string; models: Map<string, string> }>();
  for (const { name, models } of lists.flat()) {
    const key = normalizeText(name);
    if (!makes.has(key)) makes.set(key, { name, models: new Map() });
    const known = makes.get(key)!.models;
    for (const model of models) {
      if (!known.has(normalizeText(model))) known.set(normalizeText(model), model);
    }
  }
  return [...makes.values()]
    .map(({ name, models }) => ({ name, models: [...models.values()].sort(compare) }))
    .sort((a, b) => compare(a.name, b.name));
}

/** Rarer names are mostly typing errors, imports and conversions. */
const MIN_MODEL = 150;

const OTHER_NAMES: Record<string, string> = {
  bmwi: "bmw",
};

const words = (text: string) =>
  normalizeText(text)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const joined = (text: string) => words(text).replaceAll(" ", "");

/** Names that are an engine, a type code or a class rather than a model. */
function isCode(name: string): boolean {
  // Four digits alone can be a model (Peugeot 3008); other names that start with one hardly ever.
  if (/^\d/.test(name)) return !/^\d{4}$/.test(name);
  return (
    /[*/,=]|\d{5}/.test(name) ||
    // "ML 350", "R450", "M340I"
    /^[a-z]{1,3} ?\d{3}/i.test(name) ||
    // Emission classes at the end: "Cabriolet U9"
    /\b[eksuv]\d$/i.test(name) ||
    /reihe|klasse|serie|diversen|onbekend|kampeer|\bamg\b/i.test(name)
  );
}

/** "FIAT PANDA" → "PANDA", "ALFA 147" → "147", "MAZDA6" → "6", "ID. CROSS 155KW" → "ID. CROSS". */
function plainName(make: string, name: string): string {
  let plain = name.replace(/[()']/g, "").replace(/\s+/g, " ").trim().toUpperCase();
  const parts = words(make).toUpperCase().split(" ");
  for (const prefix of [parts.join("[^A-Z0-9]*"), parts[0]]) {
    plain = plain.replace(new RegExp(`^${prefix}( |${parts[0].length > 3 ? "(?=\\d)" : " "})`), "");
  }
  return plain.replace(/ \d+ ?KW\b.*$/, "");
}

/** "MASTER" → "Master", "ATTO 2" → "Atto 2"; short names and codes stay in capitals. */
function tidy(name: string): string {
  return name.replace(/\p{L}+/gu, (word, at: number) =>
    word.length > 3 && !/\d/.test(name[at + word.length] ?? "")
      ? word[0] + word.slice(1).toLowerCase()
      : word,
  );
}

/** Whether the name is a known model or a version of one ("OCTAVIA RS", "GRAND SCENIC"). */
function isKnown(name: string, models: string[]): boolean {
  const own = ` ${words(name)} `;
  return models.some((model) => {
    const known = words(model);
    if (own.startsWith(` ${known} `)) return true;
    if (known.length < 3) return false;
    return own.includes(` ${known} `) || joined(name).startsWith(joined(model));
  });
}

/** Models in the register that the catalogue doesn't have, the most common first. */
export function newModels(rows: RegisterRow[], catalogue: Make[]): Make[] {
  const known = new Map(catalogue.map((make) => [joined(make.name), make]));
  const found = new Map<string, { name: string; total: number; models: Map<string, number> }>();
  for (const { merk = "", handelsbenaming = "", n } of rows) {
    const key = OTHER_NAMES[joined(merk)] ?? joined(merk);
    if (!key || merk.includes("/")) continue;
    if (!found.has(key)) {
      found.set(key, { name: known.get(key)?.name ?? tidy(merk), total: 0, models: new Map() });
    }
    const make = found.get(key)!;
    make.total += Number(n);
    const name = plainName(merk, handelsbenaming);
    if (name.length < 2 || joined(name).includes(key) || isCode(name)) continue;
    make.models.set(name, (make.models.get(name) ?? 0) + Number(n));
  }

  const result: (Make & { total: number })[] = [];
  for (const [key, { name, total, models }] of found) {
    const own = known.get(key);
    // "Razred A" is written "A 180" in the register.
    const have = (own?.models ?? []).map((model) => model.replace(/^Razred /, ""));
    const picked: string[] = [];
    // Shorter names first, so "DOKKER" stands for "DOKKER VAN" too.
    for (const [model, count] of [...models].sort(([a], [b]) => a.length - b.length)) {
      if (count >= MIN_MODEL && !isKnown(model, [...have, ...picked])) picked.push(model);
    }
    if (!picked.length) continue;
    picked.sort((a, b) => models.get(b)! - models.get(a)!);
    result.push({ name, models: picked.map(tidy), total });
  }
  return result.sort((a, b) => b.total - a.total).map(({ name, models }) => ({ name, models }));
}

const REGISTER = "https://opendata.rdw.nl/resource/m9d7-ebf2.json";

/** Makes that still sell cars or vans in Europe, spelled as in the register. */
export const REGISTER_MAKES = [
  ...["VOLKSWAGEN", "RENAULT", "SKODA", "OPEL", "PEUGEOT", "CITROEN", "FORD", "DACIA", "HYUNDAI"],
  ...["KIA", "TOYOTA", "FIAT", "AUDI", "BMW", "BMW I", "MERCEDES-BENZ", "SEAT", "CUPRA", "NISSAN"],
  ...["SUZUKI", "MAZDA", "HONDA", "VOLVO", "MITSUBISHI", "MINI", "TESLA", "LAND ROVER", "JAGUAR"],
  ...["JEEP", "ALFA ROMEO", "LANCIA", "ABARTH", "PORSCHE", "LEXUS", "SUBARU", "SMART", "DS"],
  ...["ALPINE", "POLESTAR", "SSANGYONG", "MG", "BYD", "LYNK&CO", "LEAPMOTOR", "OMODA", "JAECOO"],
  ...["XPENG", "GEELY", "MAXUS", "ISUZU"],
];

/** Counts of one make's cars and vans from the last ten years; older ones are in the list. */
async function readMake(make: string, now: Date): Promise<RegisterRow[]> {
  const query = new URLSearchParams({
    $select: "merk,handelsbenaming,count(*) as n",
    $where:
      `merk='${make}' and voertuigsoort in('Personenauto','Bedrijfsauto')` +
      ` and inrichting!='kampeerwagen' and datum_eerste_toelating>'${now.getFullYear() - 10}0000'`,
    $group: "merk,handelsbenaming",
    $having: "count(*)>=50",
    $limit: "5000",
  });
  const response = await fetch(`${REGISTER}?${query}`, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Register: ${response.status}`);
  return (await response.json()) as RegisterRow[];
}

/**
 * Reads the register make by make, four at a time: counting everything at once took from half a
 * minute to never. Only reads; nothing about the workshop is sent. Makes that failed twice are
 * returned, so only those need to be tried again.
 */
export async function readRegister(
  makes: readonly string[],
  onProgress: (done: number) => void,
  read: (make: string, now: Date) => Promise<RegisterRow[]> = readMake,
): Promise<{ rows: RegisterRow[]; failed: string[] }> {
  const rows: RegisterRow[] = [];
  const failed: string[] = [];
  const waiting = [...makes];
  const now = new Date();
  let done = 0;
  async function worker() {
    for (let make = waiting.shift(); make; make = waiting.shift()) {
      const current = make;
      try {
        rows.push(...(await patient(() => read(current, now), 30_000)));
      } catch (error) {
        console.error(current, error);
        failed.push(current);
      }
      onProgress(++done);
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  return { rows, failed };
}
