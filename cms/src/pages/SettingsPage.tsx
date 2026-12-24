import { useState } from "react";

import {
  CONTENT_LIMITS,
  type Errors,
  type OpeningDay,
  type SiteInput,
  WEEKDAYS,
  parseCoordinates,
  validateSite,
} from "@paler/shared";

import { PublishNote, PublishStatus } from "../components/PublishNote";
import { SaveBar } from "../components/SaveBar";
import {
  Card,
  FieldError,
  LoadState,
  PageTitle,
  TextField,
  inputClass,
  primaryButton,
  secondaryButton,
} from "../components/ui";
import { loadSite, saveSite } from "../content-store";
import { useContentForm } from "../use-content-form";
import { useLoaded } from "../use-loaded";

/** The form holds the map pin as the text the user pastes. */
type SettingsForm = Omit<SiteInput, "map"> & { pin: string };

function validate({ pin, ...site }: SettingsForm): Errors<SettingsForm> {
  const errors: Errors<SettingsForm> = validateSite({ ...site, map: null });
  if (pin.trim() && !parseCoordinates(pin)) {
    errors.pin = "Vpišite dve števili, ločeni z vejico, na primer 46.6581, 16.1610.";
  }
  return errors;
}

async function save({ pin, ...site }: SettingsForm) {
  await saveSite({
    ...site,
    email: site.email.trim(),
    phone: site.phone.trim(),
    map: parseCoordinates(pin),
  });
}

export function SettingsPage() {
  const loaded = useLoaded("site", loadSite);
  if (loaded.state !== "ready" || !loaded.data) {
    return (
      <>
        <PageTitle>Nastavitve</PageTitle>
        <LoadState state={loaded.state === "ready" ? "missing" : loaded.state} />
      </>
    );
  }
  const { map, ...site } = loaded.data;
  return <SettingsFormView initial={{ ...site, pin: map ? `${map.lat}, ${map.lng}` : "" }} />;
}

function SettingsFormView({ initial }: { initial: SettingsForm }) {
  const form = useContentForm(initial, validate, save);
  const { value, set, errors, status } = form;
  const text = (key: Exclude<keyof SettingsForm, "openingHours">) => ({
    id: key,
    value: value[key],
    onChange: (next: string) => set({ [key]: next }),
    error: errors[key],
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit();
      }}
      className="max-w-4xl"
    >
      <PageTitle>Nastavitve</PageTitle>
      <PublishNote />
      <div className="space-y-5">
        <OpeningHours
          days={value.openingHours}
          onChange={(openingHours) => set({ openingHours })}
          error={errors.openingHours}
        >
          <TextField
            {...text("openingNote")}
            label="Opomba k delovnemu času"
            hint="Na primer: Ob praznikih zaprto."
            max={CONTENT_LIMITS.openingNote}
          />
        </OpeningHours>
        <Card title="Kontakt">
          <TextField {...text("phone")} label="Telefon" type="tel" />
          <TextField
            {...text("email")}
            label="E-pošta"
            type="email"
            hint="Če je prazno, e-pošta na strani ni prikazana."
          />
          <TextField {...text("street")} label="Ulica in hišna številka" />
          <div className="grid gap-5 sm:grid-cols-[10rem_1fr]">
            <TextField {...text("postcode")} label="Poštna številka" />
            <TextField {...text("town")} label="Kraj" />
          </div>
          <TextField
            {...text("pin")}
            label="Koordinate na zemljevidu"
            hint="V Google Zemljevidih z desnim gumbom kliknite delavnico in kopirajte števili. Če je prazno, zemljevid išče po naslovu."
          />
        </Card>
        <Card title="Podjetje">
          <TextField {...text("name")} label="Ime delavnice" />
          <TextField {...text("legalName")} label="Uradno ime (noga strani)" />
        </Card>
      </div>
      <SaveBar status={status} message={form.message} dirty={form.dirty} note={<PublishStatus />}>
        <button type="submit" disabled={status === "saving"} className={primaryButton}>
          Shrani
        </button>
      </SaveBar>
    </form>
  );
}

const DEFAULT_DAY: OpeningDay = { open: "07:00", close: "16:00" };

function OpeningHours({
  days,
  onChange,
  error,
  children,
}: {
  days: OpeningDay[];
  onChange(days: OpeningDay[]): void;
  error?: string;
  children: React.ReactNode;
}) {
  // An open day may have an empty field while its hours are being typed, so "open" can't be
  // read from the times alone.
  const [open, setOpen] = useState(() => days.map((day) => Boolean(day.open || day.close)));
  const change = (index: number, part: Partial<OpeningDay>) =>
    onChange(days.map((day, i) => (i === index ? { ...day, ...part } : day)));

  function toggle(index: number, isOpen: boolean) {
    setOpen(open.map((value, i) => (i === index ? isOpen : value)));
    change(index, isOpen ? DEFAULT_DAY : { open: "", close: "" });
  }
  function copyMonday() {
    setOpen(open.map((value, i) => (i < 5 ? open[0] : value)));
    onChange(days.map((day, i) => (i < 5 ? { ...days[0] } : day)));
  }

  return (
    <Card title="Delovni čas">
      <FieldError id="delovni-cas-error">{error}</FieldError>
      <ul className="divide-y divide-line">
        {days.map((day, index) => (
          <li key={WEEKDAYS[index]} className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3">
            <label className="flex min-h-12 w-40 cursor-pointer items-center gap-3 font-medium">
              <input
                type="checkbox"
                checked={open[index]}
                onChange={(event) => toggle(index, event.target.checked)}
                className="size-6 accent-brand"
              />
              {WEEKDAYS[index]}
            </label>
            {open[index] ? (
              <div className="flex items-center gap-2">
                {(["open", "close"] as const).map((key) => (
                  <input
                    key={key}
                    type="time"
                    aria-label={`${WEEKDAYS[index]}, ${key === "open" ? "začetek" : "konec"}`}
                    aria-invalid={error?.startsWith(WEEKDAYS[index]) || undefined}
                    value={day[key]}
                    onChange={(event) => change(index, { [key]: event.target.value })}
                    className={`${inputClass} mt-0! w-32!`}
                  />
                ))}
              </div>
            ) : (
              <span className="text-muted">Zaprto</span>
            )}
          </li>
        ))}
      </ul>
      <button type="button" onClick={copyMonday} className={secondaryButton}>
        Ponedeljek kopiraj na vse delavnike
      </button>
      {children}
    </Card>
  );
}
