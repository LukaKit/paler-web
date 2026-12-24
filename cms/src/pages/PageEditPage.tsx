import { useParams } from "react-router";

import { CONTENT_LIMITS, type PageInput, type Service, validatePage } from "@paler/shared";

import { PublishNote, PublishStatus } from "../components/PublishNote";
import RichText from "../components/RichText";
import { SaveBar } from "../components/SaveBar";
import {
  Card,
  FieldError,
  LoadState,
  PageTitle,
  TextField,
  primaryButton,
  secondaryButton,
} from "../components/ui";
import { loadPage, savePage } from "../content-store";
import { PAGES } from "../site-pages";
import { useContentForm } from "../use-content-form";
import { useLoaded } from "../use-loaded";

type PageInfo = (typeof PAGES)[number];
const back: [string, string] = ["/strani", "Vse strani"];

export default function PageEditPage() {
  const { id } = useParams();
  const info = PAGES.find((page) => page.id === id);
  const loaded = useLoaded(id ?? "", async () => (info ? loadPage(info.id) : null));

  if (!info || loaded.state !== "ready" || !loaded.data) {
    return (
      <>
        <PageTitle back={back}>{info?.label ?? "Strani"}</PageTitle>
        <LoadState state={loaded.state === "ready" ? "missing" : loaded.state} />
      </>
    );
  }
  return <PageForm key={info.id} info={info} initial={loaded.data} />;
}

function PageForm({ info, initial }: { info: PageInfo; initial: PageInput }) {
  const form = useContentForm(initial, validatePage, (value) => savePage(info.id, value));
  const { value, set, errors, status } = form;
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit();
      }}
      className="max-w-4xl"
    >
      <PageTitle back={back}>{info.label}</PageTitle>
      <PublishNote />
      <div className="space-y-5">
        <Card>
          <TextField
            id="naslov"
            label="Naslov"
            value={value.title}
            onChange={(title) => set({ title })}
            error={errors.title}
            max={CONTENT_LIMITS.title}
          />
          <TextField
            id="uvod"
            label="Uvod"
            rows={3}
            value={value.intro}
            onChange={(intro) => set({ intro })}
            error={errors.intro}
            hint="Kratek uvod pod naslovom; prikazan je tudi v iskalnikih."
            max={CONTENT_LIMITS.intro}
          />
          {info.body ? (
            <RichText
              id="besedilo"
              label="Besedilo"
              value={initial.body}
              onChange={(body) => set({ body })}
              error={errors.body}
            />
          ) : null}
        </Card>
        {info.id === "services" ? (
          <ServicesField
            services={value.services}
            onChange={(services) => set({ services })}
            error={errors.services}
          />
        ) : null}
      </div>
      <SaveBar status={status} message={form.message} dirty={form.dirty} note={<PublishStatus />}>
        <button type="submit" disabled={status === "saving"} className={primaryButton}>
          Shrani
        </button>
      </SaveBar>
    </form>
  );
}

function ServicesField({
  services,
  onChange,
  error,
}: {
  services: Service[];
  onChange(services: Service[]): void;
  error?: string;
}) {
  const change = (index: number, part: Partial<Service>) =>
    onChange(services.map((service, i) => (i === index ? { ...service, ...part } : service)));
  function move(index: number, by: 1 | -1) {
    const next = [...services];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    onChange(next);
  }
  const small = `${secondaryButton} px-4!`;

  return (
    <Card title="Seznam storitev">
      <FieldError id="storitve-error">{error}</FieldError>
      <ol className="space-y-4">
        {services.map((service, index) => (
          <li key={index} className="space-y-4 rounded-lg border border-line p-4">
            <TextField
              id={`storitev-${index}`}
              label={`${index + 1}. storitev`}
              value={service.name}
              onChange={(name) => change(index, { name })}
              error={error && !service.name.trim() ? "Vpišite ime." : undefined}
              max={CONTENT_LIMITS.serviceName}
            />
            <TextField
              id={`opis-${index}`}
              label="Opis"
              rows={2}
              value={service.text}
              onChange={(text) => change(index, { text })}
              max={CONTENT_LIMITS.serviceText}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => move(index, -1)}
                aria-label={`Premakni ${index + 1}. storitev gor`}
                className={small}
              >
                ↑ Gor
              </button>
              <button
                type="button"
                disabled={index === services.length - 1}
                onClick={() => move(index, 1)}
                aria-label={`Premakni ${index + 1}. storitev dol`}
                className={small}
              >
                ↓ Dol
              </button>
              <button
                type="button"
                onClick={() => onChange(services.filter((_, i) => i !== index))}
                aria-label={`Odstrani ${index + 1}. storitev`}
                className={small}
              >
                Odstrani
              </button>
            </div>
          </li>
        ))}
      </ol>
      {services.length < CONTENT_LIMITS.services ? (
        <button
          type="button"
          onClick={() => onChange([...services, { name: "", text: "" }])}
          className={secondaryButton}
        >
          Dodaj storitev
        </button>
      ) : null}
    </Card>
  );
}
