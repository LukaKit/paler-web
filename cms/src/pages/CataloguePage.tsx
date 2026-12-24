import { useMemo, useState } from "react";

import { Card, LoadState, PageTitle, primaryButton, secondaryButton } from "../components/ui";
import { type Make, REGISTER_MAKES, type RegisterRow, newModels, readRegister } from "../catalogue";
import { saveErrorMessage } from "../use-content-form";
import { useLoaded } from "../use-loaded";
import { addModels, loadMakes } from "../workshop-store";

const keyOf = (make: string, model: string) => `${make}\n${model}`;

/** The makes and models offered when a vehicle is entered, and looking for new ones. */
export function CataloguePage() {
  const [version, setVersion] = useState(0);
  const loaded = useLoaded(`makes-${version}`, loadMakes);
  return (
    <div className="max-w-4xl">
      <PageTitle back={["/vozila", "Vozila"]}>Šifrant znamk in modelov</PageTitle>
      {loaded.state === "ready" ? (
        <div className="space-y-5">
          <Update
            key={version}
            catalogue={loaded.data}
            onAdded={() => setVersion((current) => current + 1)}
            added={version > 0}
          />
          <Catalogue makes={loaded.data} />
        </div>
      ) : (
        <LoadState state={loaded.state} />
      )}
    </div>
  );
}

type Search = "idle" | "searching" | "done" | "saving";

function Update(props: { catalogue: Make[]; onAdded(): void; added: boolean }) {
  const [state, setState] = useState<Search>("idle");
  const [progress, setProgress] = useState([0, 0]);
  const [rows, setRows] = useState<RegisterRow[]>([]);
  const [failed, setFailed] = useState<string[]>([]);
  const [found, setFound] = useState<Make[]>([]);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [message, setMessage] = useState(props.added ? "Izbrani modeli so dodani." : "");
  const [error, setError] = useState("");

  /** Looks through the given makes; what was found before stays. */
  async function search(makes: readonly string[]) {
    setState("searching");
    setMessage("");
    setError("");
    setProgress([0, makes.length]);
    const result = await readRegister(makes, (done) => setProgress([done, makes.length]));
    const all = [...(makes === REGISTER_MAKES ? [] : rows), ...result.rows];
    setRows(all);
    setFailed(result.failed);
    setFound(newModels(all, props.catalogue));
    if (makes === REGISTER_MAKES) setPicked(new Set());
    setState(all.length ? "done" : "idle");
  }

  async function add() {
    setState("saving");
    setError("");
    try {
      const chosen = found
        .map(({ name, models }) => ({
          name,
          models: models.filter((model) => picked.has(keyOf(name, model))),
        }))
        .filter(({ models }) => models.length);
      await addModels(chosen);
      props.onAdded();
    } catch (caught) {
      console.error(caught);
      setError(saveErrorMessage(caught));
      setState("done");
    }
  }

  function toggle(key: string) {
    const next = new Set(picked);
    if (!next.delete(key)) next.add(key);
    setPicked(next);
  }

  const count = found.reduce((sum, { models }) => sum + models.length, 0);
  return (
    <Card title="Posodobitev">
      <p>
        Nove modele poišče v javnem registru vozil na Nizozemskem. Označite tiste, ki jih želite
        dodati. Obstoječi modeli ostanejo.
      </p>
      <button
        type="button"
        disabled={state === "searching" || state === "saving"}
        onClick={() => void search(REGISTER_MAKES)}
        className={state === "idle" || state === "searching" ? primaryButton : secondaryButton}
      >
        {state === "searching" ? "Iščem …" : "Poišči nove modele"}
      </button>
      <p role="status" className="empty:hidden">
        {state === "searching"
          ? `Pregledanih znamk: ${progress[0]} od ${progress[1]}. Običajno traja manj kot minuto.`
          : state === "done"
            ? count
              ? `Najdenih imen, ki jih v šifrantu ni: ${count}. Nekatera so različice ali oznake, zato označite samo prave modele.`
              : "V pregledanih znamkah ni novih modelov."
            : message}
      </p>
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
      {failed.length && state !== "searching" ? (
        <div>
          <p className="text-danger">
            Vir se ni odzval za: {failed.join(", ")}. Poskusite znova zdaj ali pozneje.
          </p>
          <button
            type="button"
            disabled={state === "saving"}
            onClick={() => void search(failed)}
            className="min-h-12 cursor-pointer underline"
          >
            Poskusi znova za te znamke
          </button>
        </div>
      ) : null}
      {found.map(({ name, models }) => (
        <fieldset key={name} disabled={state === "saving"}>
          <legend className="font-bold">{name}</legend>
          <ul className="flex flex-wrap gap-x-6">
            {models.map((model) => (
              <li key={model}>
                <label className="flex min-h-12 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={picked.has(keyOf(name, model))}
                    onChange={() => toggle(keyOf(name, model))}
                    className="size-6 shrink-0 accent-brand"
                  />
                  {model}
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      ))}
      {count ? (
        <div className="sticky bottom-0 -mx-4 border-t border-line bg-card px-4 py-3 sm:-mx-6 sm:px-6">
          <button
            type="button"
            disabled={!picked.size || state !== "done"}
            onClick={() => void add()}
            className={primaryButton}
          >
            {state === "saving" ? "Dodajam …" : `Dodaj izbrane (${picked.size})`}
          </button>
        </div>
      ) : null}
    </Card>
  );
}

function Catalogue({ makes }: { makes: Make[] }) {
  const total = useMemo(() => makes.reduce((sum, { models }) => sum + models.length, 0), [makes]);
  return (
    <Card title="V šifrantu">
      <p>
        Znamk: {makes.length}, modelov: {total}. Kar manjka, lahko pri vozilu vedno vpišete ročno.
      </p>
      <ul className="divide-y divide-line">
        {makes.map(({ name, models }) => (
          <li key={name}>
            <details>
              <summary className="min-h-12 cursor-pointer py-3 font-medium">
                {name} <span className="font-normal text-muted">({models.length})</span>
              </summary>
              <p className="pb-4 text-muted">{models.join(", ")}</p>
            </details>
          </li>
        ))}
      </ul>
    </Card>
  );
}
