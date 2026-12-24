import { useRef, useState } from "react";
import { Link } from "react-router";

import {
  CUSTOMER_TYPES,
  CUSTOMER_TYPE_LABELS,
  type CustomerInput,
  LIMITS,
  phoneHref,
  validateCustomer,
} from "@paler/shared";

import { DeleteButton } from "../components/DeleteButton";
import { SaveBar } from "../components/SaveBar";
import { SheetHistory } from "../components/SheetRows";
import { RowList } from "../components/SearchList";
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
import {
  MAX_OWNED,
  deleteCustomer,
  loadCustomer,
  saveCustomer,
  vehiclesOf,
} from "../workshop-store";
import { VehicleSummary } from "./VehiclesPage";

const back: [string, string] = ["/stranke", "Vse stranke"];
const EMPTY: CustomerInput = {
  type: "oseba",
  name: "",
  phone: "",
  email: "",
  street: "",
  postcode: "",
  town: "",
  taxNumber: "",
  note: "",
};

export function CustomerEditPage() {
  const { id, isNew, onCreated } = useRecordId("/stranke");
  const loaded = useLoaded(isNew ? NEW_ID : id, async () => (isNew ? null : loadCustomer(id)));

  if (isNew) return <CustomerForm initial={EMPTY} savedId={null} onCreated={onCreated} />;
  if (loaded.state !== "ready" || !loaded.data) {
    return (
      <>
        <PageTitle back={back}>Stranka</PageTitle>
        <LoadState state={loaded.state === "ready" ? "missing" : loaded.state} />
      </>
    );
  }
  return <CustomerForm key={id} initial={loaded.data} savedId={id} />;
}

function CustomerForm({
  initial,
  savedId: initialId,
  onCreated,
}: {
  initial: CustomerInput;
  savedId: string | null;
  onCreated?(id: string): void;
}) {
  const [savedId, setSavedId] = useState(initialId);
  const [savedName, setSavedName] = useState(initial.name);
  const busy = useRef(false);
  const form = useContentForm(initial, validateCustomer, async (value) => {
    const id = await saveCustomer(value, savedId);
    setSavedName(value.name);
    setSavedId(id);
    if (!savedId) onCreated?.(id);
  });
  const { value, set, errors, status } = form;
  const company = value.type === "podjetje";
  const text = (key: Exclude<keyof CustomerInput, "type">) => ({
    id: key,
    value: value[key],
    onChange: (next: string) => set({ [key]: next }),
    error: errors[key],
    max: LIMITS[key],
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        // One save at a time: a double click must not create the customer twice.
        if (busy.current) return;
        busy.current = true;
        void form.submit().finally(() => {
          busy.current = false;
        });
      }}
      className="max-w-4xl"
    >
      <PageTitle back={back}>{savedId ? savedName : "Nova stranka"}</PageTitle>
      <div className="space-y-5">
        {savedId ? <OwnedVehicles customerId={savedId} /> : null}
        <Card title={savedId ? "Podatki" : undefined}>
          <fieldset>
            <legend className="font-medium">Vrsta stranke</legend>
            <div className="mt-1 flex flex-wrap gap-x-6">
              {CUSTOMER_TYPES.map((type) => (
                <label key={type} className="flex min-h-12 cursor-pointer items-center gap-3">
                  <input
                    type="radio"
                    name="vrsta"
                    checked={value.type === type}
                    // Only legal entities have a tax number here.
                    onChange={() => set(type === "oseba" ? { type, taxNumber: "" } : { type })}
                    className="size-6 accent-brand"
                  />
                  {CUSTOMER_TYPE_LABELS[type]}
                </label>
              ))}
            </div>
          </fieldset>
          <TextField {...text("name")} label={company ? "Naziv" : "Ime in priimek"} />
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <TextField {...text("phone")} label="Telefon" type="tel" />
              {value.phone.trim() ? (
                <a
                  href={phoneHref(value.phone)}
                  className="inline-flex min-h-12 items-center font-medium underline"
                >
                  Pokliči
                </a>
              ) : null}
            </div>
            <TextField {...text("email")} label="E-pošta" type="email" />
          </div>
          <TextField {...text("street")} label="Ulica in hišna številka" />
          <div className="grid gap-5 sm:grid-cols-[10rem_1fr]">
            <TextField {...text("postcode")} label="Poštna številka" />
            <TextField {...text("town")} label="Kraj" />
          </div>
          {company ? <TextField {...text("taxNumber")} label="Davčna številka" /> : null}
          <TextField {...text("note")} label="Opomba" rows={3} />
        </Card>
        {savedId ? <SheetHistory field="customerId" id={savedId} /> : null}
      </div>
      {savedId ? (
        <DeleteButton
          label="Izbriši stranko"
          title="Izbrišem stranko?"
          text={`Stranka »${savedName}« bo trajno izbrisana. Tega ni mogoče razveljaviti.`}
          to="/stranke"
          onDelete={() => deleteCustomer(savedId)}
        />
      ) : null}
      <SaveBar status={status} message={form.message} dirty={form.dirty}>
        <button type="submit" disabled={status === "saving"} className={primaryButton}>
          Shrani
        </button>
      </SaveBar>
    </form>
  );
}

function OwnedVehicles({ customerId }: { customerId: string }) {
  const loaded = useLoaded(customerId, () => vehiclesOf(customerId));
  return (
    <Card title="Vozila">
      {loaded.state !== "ready" ? (
        <LoadState state={loaded.state} />
      ) : loaded.data.length ? (
        <>
          <RowList rows={loaded.data} base="/vozila">
            {(vehicle) => <VehicleSummary vehicle={vehicle} />}
          </RowList>
          {loaded.data.length === MAX_OWNED ? (
            <p className="text-muted">
              Prikazanih je prvih {MAX_OWNED} vozil. Druga poiščite med vozili.
            </p>
          ) : null}
        </>
      ) : (
        <p className="text-muted">Stranka še nima vozil.</p>
      )}
      <Link to={`/vozila/${NEW_ID}?stranka=${customerId}`} className={secondaryButton}>
        Dodaj vozilo
      </Link>
    </Card>
  );
}
