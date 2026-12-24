import { useRef, useState } from "react";
import { Link, useParams } from "react-router";

import {
  SHEET_LIMITS,
  WORK_SHEET_STATUSES,
  WORK_SHEET_STATUS_LABELS,
  type WorkSheet,
  type WorkSheetStatus,
  isLocked,
  phoneHref,
} from "@paler/shared";

import { useAuth } from "../auth";
import { SaveBar } from "../components/SaveBar";
import { LabourLines, PartLines } from "../components/SheetLines";
import { SheetPhotos } from "../components/SheetPhotos";
import {
  Card,
  LoadState,
  PageTitle,
  TextField,
  inputClass,
  primaryButton,
  secondaryButton,
} from "../components/ui";
import { dateToDay } from "../content-store";
import { type SheetForm, toSheetForm, validateSheetForm, withStatus } from "../sheet-form";
import { loadSheet, refreshCopies, saveSheet } from "../sheet-store";
import { saveErrorMessage, useContentForm } from "../use-content-form";
import { useLoaded } from "../use-loaded";
import { NEW_ID } from "../use-record-id";
import { describeVehicle } from "../workshop-store";
import { NewSheetPage } from "./NewSheetPage";

const back: [string, string] = ["/nalogi", "Vsi delovni nalogi"];

export function SheetEditPage() {
  const id = useParams().id ?? NEW_ID;
  return id === NEW_ID ? <NewSheetPage /> : <ExistingSheet key={id} id={id} />;
}

function ExistingSheet({ id }: { id: string }) {
  const loaded = useLoaded(id, () => loadSheet(id));
  if (loaded.state !== "ready" || !loaded.data) {
    return (
      <>
        <PageTitle back={back}>Delovni nalog</PageTitle>
        <LoadState state={loaded.state === "ready" ? "missing" : loaded.state} />
      </>
    );
  }
  return <SheetView id={id} sheet={loaded.data} />;
}

function SheetView({ id, sheet }: { id: string; sheet: WorkSheet }) {
  const { session } = useAuth();
  const isAdmin = session.state === "signedIn" && session.roles.includes("admin");
  const [initial] = useState(() => toSheetForm(sheet));
  // What the server has: tells whether someone else changed the sheet, and its real status.
  const [base, setBase] = useState(initial);
  const busy = useRef(false);
  const form = useContentForm(initial, validateSheetForm, async (value) => {
    setBase(await saveSheet(id, value, base));
  });
  const { value, set, errors, status } = form;
  const locked = isLocked(base.status) && !isAdmin;
  const text = (key: Exclude<keyof SheetForm, "status" | "parts" | "labour">) => ({
    id: key,
    value: value[key],
    onChange: (next: string) => set({ [key]: next }),
    error: errors[key],
  });
  const area = { rows: 4, max: SHEET_LIMITS.text };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (busy.current || locked) return;
        busy.current = true;
        void form.submit().finally(() => {
          busy.current = false;
        });
      }}
      className="max-w-4xl"
    >
      <PageTitle back={back}>Delovni nalog {sheet.number}</PageTitle>
      <div className="space-y-5">
        {locked ? (
          <p className="rounded-xl border border-line bg-card p-4 font-medium">
            Nalog je {WORK_SHEET_STATUS_LABELS[base.status].toLowerCase()}. Spremeni ga lahko samo
            skrbnik.
          </p>
        ) : null}
        <SheetHead id={id} sheet={sheet} locked={locked} />
        <fieldset disabled={locked} className="min-w-0 space-y-5">
          <Card title="Sprejem">
            <label className="block max-w-sm font-medium">
              Stanje
              <select
                value={value.status}
                onChange={(event) =>
                  set(
                    withStatus(value, event.target.value as WorkSheetStatus, dateToDay(new Date())),
                  )
                }
                className={inputClass}
              >
                {WORK_SHEET_STATUSES.map((option) => (
                  <option key={option} value={option}>
                    {WORK_SHEET_STATUS_LABELS[option]}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid gap-5 sm:grid-cols-3">
              <TextField {...text("receivedOn")} label="Sprejeto" type="date" />
              <TextField {...text("promisedOn")} label="Predviden prevzem" type="date" />
              <TextField {...text("finishedOn")} label="Zaključeno" type="date" />
            </div>
            <div className="max-w-sm">
              <TextField
                {...text("mileage")}
                label="Prevoženi kilometri ob sprejemu"
                inputMode="numeric"
              />
            </div>
            <TextField {...text("request")} {...area} label="Kaj želi stranka" />
          </Card>
          <SheetPhotos
            sheetId={id}
            plate={sheet.vehicle.plate}
            initial={sheet.photos}
            locked={locked}
            canDelete={isAdmin}
          />
          <Card title="Delo">
            <TextField {...text("findings")} {...area} label="Ugotovitve" />
            <TextField {...text("workDone")} {...area} label="Opravljeno delo" />
          </Card>
          <PartLines
            lines={value.parts}
            error={errors.parts}
            onChange={(parts) => set({ parts })}
          />
          <LabourLines
            lines={value.labour}
            error={errors.labour}
            onChange={(labour) => set({ labour })}
          />
          <Card title="Interna opomba">
            <TextField
              {...text("note")}
              rows={3}
              max={SHEET_LIMITS.text}
              label="Opomba"
              hint="Samo za delavnico, na izpisu je ni."
            />
          </Card>
        </fieldset>
      </div>
      <SaveBar status={status} message={form.message} dirty={form.dirty}>
        {locked ? null : (
          <button type="submit" disabled={status === "saving"} className={primaryButton}>
            Shrani
          </button>
        )}
        <Link to={`/nalogi/${id}/natisni`} className={secondaryButton}>
          Natisni / PDF
        </Link>
      </SaveBar>
    </form>
  );
}

/** The customer and vehicle as copied onto the sheet, with a way to copy them again. */
function SheetHead({ id, sheet, locked }: { id: string; sheet: WorkSheet; locked: boolean }) {
  const [copies, setCopies] = useState({ customer: sheet.customer, vehicle: sheet.vehicle });
  const [message, setMessage] = useState("");
  const { customer, vehicle } = copies;

  async function refresh() {
    setMessage("Osvežujem …");
    try {
      setCopies(await refreshCopies(id));
      setMessage("Podatki so osveženi.");
    } catch (error) {
      console.error(error);
      setMessage(saveErrorMessage(error));
    }
  }

  const link = "inline-flex min-h-12 items-center underline";
  return (
    <Card>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="min-w-0 wrap-break-word">
          <h2 className="font-medium text-muted">Vozilo</h2>
          <p className="text-lg font-bold">{vehicle.plate}</p>
          <p>{describeVehicle(vehicle)}</p>
          {vehicle.vin ? <p className="text-muted">VIN {vehicle.vin}</p> : null}
          <Link to={`/vozila/${sheet.vehicleId}`} className={link}>
            Odpri vozilo
          </Link>
        </div>
        <div className="min-w-0 wrap-break-word">
          <h2 className="font-medium text-muted">Stranka</h2>
          <p className="text-lg font-bold">{customer.name}</p>
          {customer.phone ? (
            <p>
              <a href={phoneHref(customer.phone)} className={link}>
                Pokliči {customer.phone}
              </a>
            </p>
          ) : null}
          <Link to={`/stranke/${sheet.customerId}`} className={link}>
            Odpri stranko
          </Link>
        </div>
      </div>
      {locked ? null : (
        <div>
          <button type="button" onClick={() => void refresh()} className={secondaryButton}>
            Osveži podatke
          </button>
          <p role="status" className="mt-1 text-sm text-muted">
            {message || "Če ste stranko ali vozilo popravili, tu prenesete popravek na nalog."}
          </p>
        </div>
      )}
    </Card>
  );
}
