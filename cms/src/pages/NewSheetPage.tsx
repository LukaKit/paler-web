import { useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import { type Errors, type NewSheetInput, SHEET_LIMITS, validateNewSheet } from "@paler/shared";

import { SaveBar } from "../components/SaveBar";
import { SearchPicker } from "../components/SearchPicker";
import {
  Card,
  LoadState,
  PageTitle,
  TextField,
  primaryButton,
  secondaryButton,
} from "../components/ui";
import { dateToDay } from "../content-store";
import { createSheet, randomId } from "../sheet-store";
import { useContentForm } from "../use-content-form";
import { useLoaded } from "../use-loaded";
import { NEW_ID } from "../use-record-id";
import { parseNumber } from "../vehicle-form";
import { type VehicleRow, describeVehicle, findVehicles, loadVehicle } from "../workshop-store";
import { VehicleSummary } from "./VehiclesPage";

interface NewForm {
  vehicle: VehicleRow | null;
  receivedOn: string;
  promisedOn: string;
  mileage: string;
  request: string;
}

function toInput(form: NewForm, id: string): NewSheetInput {
  return {
    id,
    vehicleId: form.vehicle?.id ?? "",
    receivedOn: form.receivedOn,
    promisedOn: form.promisedOn,
    mileage: parseNumber(form.mileage),
    request: form.request.trim(),
  };
}

function validate(form: NewForm): Errors<NewForm> {
  const { vehicleId, ...errors } = validateNewSheet(toInput(form, "0".repeat(32)));
  return vehicleId ? { ...errors, vehicle: vehicleId } : errors;
}

/** Receiving a vehicle: which one, and what the customer wants. The rest comes later. */
export function NewSheetPage() {
  // "Nov delovni nalog" on a vehicle's page brings the vehicle along.
  const [params] = useSearchParams();
  const [vehicleId] = useState(params.get("vozilo"));
  const loaded = useLoaded(vehicleId ?? NEW_ID, async (): Promise<VehicleRow | null> => {
    const vehicle = vehicleId ? await loadVehicle(vehicleId) : null;
    return (
      vehicle && {
        id: vehicleId!,
        plate: vehicle.input.plate,
        description: describeVehicle(vehicle.input),
        owner: vehicle.owner?.name ?? "",
      }
    );
  });
  return (
    <>
      <PageTitle back={["/nalogi", "Vsi delovni nalogi"]}>Nov delovni nalog</PageTitle>
      {loaded.state === "ready" ? (
        <NewSheetForm vehicle={loaded.data} />
      ) : (
        <LoadState state={loaded.state} />
      )}
    </>
  );
}

function NewSheetForm({ vehicle }: { vehicle: VehicleRow | null }) {
  const navigate = useNavigate();
  const [id] = useState(randomId);
  const busy = useRef(false);
  const [initial] = useState<NewForm>(() => ({
    vehicle,
    receivedOn: dateToDay(new Date()),
    promisedOn: "",
    mileage: "",
    request: "",
  }));
  const form = useContentForm(initial, validate, async (value) => {
    await createSheet(toInput(value, id));
    // After the form has noted that everything is saved.
    setTimeout(() => void navigate(`/nalogi/${id}`, { replace: true }));
  });
  const { value, set, errors, status } = form;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (busy.current) return;
        busy.current = true;
        void form.submit().finally(() => {
          busy.current = false;
        });
      }}
      className="max-w-4xl"
    >
      <Card>
        {value.vehicle ? (
          <div>
            <p className="font-medium">Vozilo</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-2">
              <div className="min-w-0">
                <VehicleSummary vehicle={value.vehicle} />
                <p className="text-muted">{value.vehicle.owner}</p>
              </div>
              <button
                type="button"
                onClick={() => set({ vehicle: null })}
                className={secondaryButton}
              >
                Drugo vozilo
              </button>
            </div>
          </div>
        ) : (
          <SearchPicker
            id="vozilo"
            label="Vozilo"
            placeholder="Išči po registrski številki"
            error={errors.vehicle}
            find={findVehicles}
            onChoose={(chosen) => set({ vehicle: chosen })}
            newLink={[`/vozila/${NEW_ID}`, "Novo vozilo"]}
            row={(row) => (
              <>
                <VehicleSummary vehicle={row} />
                <span className="text-muted">{row.owner}</span>
              </>
            )}
          />
        )}
        <TextField
          id="request"
          label="Kaj želi stranka"
          rows={4}
          max={SHEET_LIMITS.text}
          value={value.request}
          onChange={(request) => set({ request })}
          error={errors.request}
        />
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField
            id="mileage"
            label="Prevoženi kilometri"
            inputMode="numeric"
            value={value.mileage}
            onChange={(mileage) => set({ mileage })}
            error={errors.mileage}
          />
          <TextField
            id="receivedOn"
            label="Sprejeto"
            type="date"
            value={value.receivedOn}
            onChange={(receivedOn) => set({ receivedOn })}
            error={errors.receivedOn}
          />
          <TextField
            id="promisedOn"
            label="Predviden prevzem"
            type="date"
            value={value.promisedOn}
            onChange={(promisedOn) => set({ promisedOn })}
            error={errors.promisedOn}
          />
        </div>
        <p className="text-muted">Fotografije dodate na nalogu, ko ga ustvarite.</p>
      </Card>
      <SaveBar status={status} message={form.message} dirty={form.dirty}>
        <button type="submit" disabled={status === "saving"} className={primaryButton}>
          Ustvari nalog
        </button>
      </SaveBar>
    </form>
  );
}
