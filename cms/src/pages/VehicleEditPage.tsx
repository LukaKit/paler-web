import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";

import { LIMITS, normalizeText, plateKey } from "@paler/shared";

import { ConfirmDialog } from "../components/ConfirmDialog";
import { DeleteButton } from "../components/DeleteButton";
import { OwnerPicker } from "../components/OwnerPicker";
import { SaveBar } from "../components/SaveBar";
import { SheetHistory } from "../components/SheetRows";
import {
  Card,
  LoadState,
  PageTitle,
  TextField,
  primaryButton,
  secondaryButton,
} from "../components/ui";
import { useContentForm } from "../use-content-form";
import { useLoaded } from "../use-loaded";
import { NEW_ID, useRecordId } from "../use-record-id";
import { type VehicleForm, catalogueName, toForm, toInput, validateForm } from "../vehicle-form";
import {
  type VehicleRow,
  deleteVehicle,
  loadMakes,
  loadOwner,
  loadVehicle,
  samePlate,
  saveVehicle,
} from "../workshop-store";

const back: [string, string] = ["/vozila", "Vsa vozila"];
const EMPTY: VehicleForm = {
  plate: "",
  make: "",
  model: "",
  year: "",
  vin: "",
  mileage: "",
  owner: null,
};

export function VehicleEditPage() {
  const { id, isNew, onCreated } = useRecordId("/vozila");
  // "Dodaj vozilo" on a customer's page brings the owner along.
  const [params] = useSearchParams();
  const [ownerId] = useState(params.get("stranka"));
  const loaded = useLoaded(isNew ? NEW_ID : id, async () => {
    if (isNew) return { ...EMPTY, owner: ownerId ? await loadOwner(ownerId) : null };
    const vehicle = await loadVehicle(id);
    return vehicle && toForm(vehicle.input, vehicle.owner);
  });

  if (loaded.state !== "ready" || !loaded.data) {
    return (
      <>
        <PageTitle back={back}>Vozilo</PageTitle>
        <LoadState state={loaded.state === "ready" ? "missing" : loaded.state} />
      </>
    );
  }
  return (
    <VehicleFormView
      key={isNew ? NEW_ID : id}
      initial={loaded.data}
      savedId={isNew ? null : id}
      onCreated={onCreated}
    />
  );
}

function VehicleFormView({
  initial,
  savedId: initialId,
  onCreated,
}: {
  initial: VehicleForm;
  savedId: string | null;
  onCreated(id: string): void;
}) {
  const [saved, setSaved] = useState({ id: initialId, plate: initial.plate });
  const [duplicate, setDuplicate] = useState<VehicleRow | null>(null);
  const makes = useLoaded("makes", loadMakes);
  const busy = useRef(false);
  const catalogue = makes.state === "ready" ? makes.data : [];
  const modelsOf = (make: string) =>
    catalogue.find(({ name }) => normalizeText(name) === normalizeText(make))?.models ?? [];
  const form = useContentForm(initial, validateForm, async (value) => {
    const input = toInput(value);
    const make = catalogueName(
      catalogue.map(({ name }) => name),
      input.make,
    );
    const model = catalogueName(modelsOf(make), input.model);
    const id = await saveVehicle({ ...input, make, model }, saved.id);
    setSaved({ id, plate: value.plate.trim().toUpperCase() });
    if (!saved.id) onCreated(id);
  });
  const { value, set, errors, status } = form;
  const text = (key: Exclude<keyof VehicleForm, "owner">) => ({
    id: key,
    value: value[key],
    onChange: (next: string) => set({ [key]: next }),
    error: errors[key],
  });
  /** A plate may move to another car, so a repeated one is a question, not an error. */
  async function submit(checked = false) {
    if (busy.current) return;
    busy.current = true;
    try {
      if (!checked && plateKey(value.plate) && plateKey(value.plate) !== plateKey(saved.plate)) {
        // If the check itself fails, saving reports the problem.
        const other = await samePlate(value.plate, saved.id).catch(() => null);
        if (other) {
          setDuplicate(other);
          return;
        }
      }
      await form.submit();
    } finally {
      busy.current = false;
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      className="max-w-4xl"
    >
      <PageTitle back={back}>{saved.id ? saved.plate : "Novo vozilo"}</PageTitle>
      <Card>
        <div className="max-w-64">
          <TextField
            {...text("plate")}
            onChange={(plate) => set({ plate: plate.toUpperCase() })}
            label="Registrska številka"
            max={LIMITS.plate}
          />
        </div>
        <OwnerPicker
          owner={value.owner}
          onChange={(owner) => set({ owner })}
          error={errors.owner}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            {...text("make")}
            label="Znamka"
            max={LIMITS.make}
            suggestions={catalogue.map((make) => make.name)}
          />
          <TextField
            {...text("model")}
            label="Model"
            max={LIMITS.model}
            suggestions={modelsOf(value.make)}
          />
          <TextField {...text("year")} label="Letnik" inputMode="numeric" />
          <TextField {...text("mileage")} label="Prevoženi kilometri" inputMode="numeric" />
        </div>
        <TextField
          {...text("vin")}
          label="VIN (številka šasije)"
          hint="17 znakov, v prometnem dovoljenju polje E."
        />
      </Card>
      {saved.id ? (
        <div className="mt-5">
          <SheetHistory field="vehicleId" id={saved.id} />
        </div>
      ) : null}
      {saved.id ? (
        <DeleteButton
          label="Izbriši vozilo"
          title="Izbrišem vozilo?"
          text={`Vozilo ${saved.plate} bo trajno izbrisano. Tega ni mogoče razveljaviti. Če je vozilo prodano, raje zamenjajte lastnika.`}
          to="/vozila"
          onDelete={() => deleteVehicle(saved.id!)}
        />
      ) : null}
      <SaveBar status={status} message={form.message} dirty={form.dirty}>
        <button type="submit" disabled={status === "saving"} className={primaryButton}>
          Shrani
        </button>
        {saved.id ? (
          <Link to={`/nalogi/${NEW_ID}?vozilo=${saved.id}`} className={secondaryButton}>
            Nov delovni nalog
          </Link>
        ) : null}
      </SaveBar>
      {duplicate ? (
        <ConfirmDialog
          title="Ta registrska številka že obstaja"
          text={`${[duplicate.plate, duplicate.description, duplicate.owner].filter(Boolean).join(" · ")}. Shranim vseeno kot ločeno vozilo?`}
          confirm="Vseeno shrani"
          cancel="Prekliči"
          onConfirm={() => {
            setDuplicate(null);
            void submit(true);
          }}
          onCancel={() => setDuplicate(null)}
        />
      ) : null}
    </form>
  );
}
