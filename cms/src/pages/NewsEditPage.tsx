import { useRef, useState } from "react";

import { CONTENT_LIMITS, type NewsInput, validateNews } from "@paler/shared";

import { DeleteButton } from "../components/DeleteButton";
import { PublishNote, PublishStatus } from "../components/PublishNote";
import RichText from "../components/RichText";
import { SaveBar } from "../components/SaveBar";
import {
  Card,
  LoadState,
  PageTitle,
  TextField,
  primaryButton,
  secondaryButton,
} from "../components/ui";
import { type SavedNews, dateToDay, deleteNews, loadNews, saveNews } from "../content-store";
import { useContentForm } from "../use-content-form";
import { useLoaded } from "../use-loaded";
import { NEW_ID, useRecordId } from "../use-record-id";

const back: [string, string] = ["/novice", "Vse novice"];

export default function NewsEditPage() {
  const { id, isNew, onCreated } = useRecordId("/novice");
  const loaded = useLoaded(isNew ? NEW_ID : id, async () => (isNew ? null : loadNews(id)));

  if (isNew) return <NewsForm saved={null} onCreated={onCreated} />;
  if (loaded.state !== "ready" || !loaded.data) {
    return (
      <>
        <PageTitle back={back}>Novica</PageTitle>
        <LoadState state={loaded.state === "ready" ? "missing" : loaded.state} />
      </>
    );
  }
  return <NewsForm key={id} initial={loaded.data.input} saved={loaded.data.saved} />;
}

function NewsForm({
  initial,
  saved: initialSaved,
  onCreated,
}: {
  initial?: NewsInput;
  saved: SavedNews | null;
  onCreated?(id: string): void;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [start] = useState<NewsInput>(
    initial ?? { title: "", excerpt: "", body: "", published: false, day: dateToDay(new Date()) },
  );
  const busy = useRef(false);
  const form = useContentForm(start, validateNews, async (value) => {
    const result = await saveNews(value, saved);
    setSaved(result);
    if (!saved) onCreated?.(result.id);
  });
  const { value, set, errors, status } = form;

  // One save at a time: a double click on a new item must not create it twice.
  async function submit(change: Partial<NewsInput> = {}) {
    if (busy.current) return;
    busy.current = true;
    await form.submit(change);
    busy.current = false;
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
      <PageTitle back={back}>{saved ? "Uredi novico" : "Nova novica"}</PageTitle>
      <PublishNote />
      <Card>
        <p>
          Stanje: <strong>{saved?.published ? "Objavljeno" : "Osnutek"}</strong>
          {saved ? <span className="text-muted"> · /novice/{saved.slug}/</span> : null}
        </p>
        <TextField
          id="naslov"
          label="Naslov"
          value={value.title}
          onChange={(title) => set({ title })}
          error={errors.title}
          max={CONTENT_LIMITS.title}
        />
        <div className="max-w-56">
          <TextField
            id="datum"
            label="Datum"
            type="date"
            value={value.day}
            onChange={(day) => set({ day })}
            error={errors.day}
          />
        </div>
        <TextField
          id="povzetek"
          label="Povzetek"
          rows={3}
          value={value.excerpt}
          onChange={(excerpt) => set({ excerpt })}
          error={errors.excerpt}
          hint="Eden ali dva stavka; prikazana sta v seznamu novic in v iskalnikih."
          max={CONTENT_LIMITS.excerpt}
        />
        <RichText
          id="vsebina"
          label="Vsebina"
          value={start.body}
          onChange={(body) => set({ body })}
          error={errors.body}
        />
      </Card>
      {saved ? (
        <DeleteButton
          label="Izbriši novico"
          title="Izbrišem novico?"
          text={`Novica »${value.title}« bo trajno izbrisana. Tega ni mogoče razveljaviti. Če jo želite samo skriti, jo raje umaknite z objave.`}
          to="/novice"
          onDelete={() => deleteNews(saved)}
        />
      ) : null}
      <SaveBar status={status} message={form.message} dirty={form.dirty} note={<PublishStatus />}>
        {value.published ? (
          <>
            <button type="submit" disabled={status === "saving"} className={primaryButton}>
              Shrani
            </button>
            <button
              type="button"
              disabled={status === "saving"}
              onClick={() => void submit({ published: false })}
              className={secondaryButton}
            >
              Umakni z objave
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={status === "saving"}
              onClick={() => void submit({ published: true })}
              className={primaryButton}
            >
              Objavi
            </button>
            <button type="submit" disabled={status === "saving"} className={secondaryButton}>
              Shrani osnutek
            </button>
          </>
        )}
      </SaveBar>
    </form>
  );
}
