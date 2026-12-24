import { useRef, useState } from "react";

import { SHEET_LIMITS, type SheetPhoto } from "@paler/shared";

import { addPhoto, deletePhoto, describePhoto, photoUrl } from "../sheet-store";
import { saveErrorMessage } from "../use-content-form";
import { useLoaded } from "../use-loaded";
import { ConfirmDialog } from "./ConfirmDialog";
import { Card, inputClass, secondaryButton } from "./ui";

/** Photos of the vehicle (damage on arrival). Every change here is saved at once. */
export function SheetPhotos(props: {
  sheetId: string;
  plate: string;
  initial: SheetPhoto[];
  locked: boolean;
  canDelete: boolean;
}) {
  const { sheetId, locked } = props;
  const [photos, setPhotos] = useState(props.initial);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<SheetPhoto | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function run(text: string, action: () => Promise<SheetPhoto[]>) {
    setError("");
    setProgress(text);
    try {
      setPhotos(await action());
      return true;
    } catch (caught) {
      console.error(caught);
      setError(saveErrorMessage(caught));
      return false;
    } finally {
      setProgress("");
    }
  }

  async function upload(files: File[]) {
    for (const [index, file] of files.entries()) {
      const text = `Nalagam ${index + 1} od ${files.length} …`;
      if (!(await run(text, () => addPhoto(sheetId, file, props.plate)))) return;
    }
  }

  return (
    <Card title="Fotografije">
      {photos.length ? (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo) => (
            <li key={photo.path}>
              <Photo photo={photo} />
              {locked ? (
                <p className="mt-1">{photo.alt}</p>
              ) : (
                <label className="mt-1 block text-sm font-medium">
                  Opis
                  <input
                    defaultValue={photo.alt}
                    maxLength={SHEET_LIMITS.alt}
                    autoComplete="off"
                    onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
                    onBlur={(event) => {
                      const alt = event.target.value.trim();
                      // A photo always keeps a description.
                      if (!alt) event.target.value = photo.alt;
                      else if (alt !== photo.alt) {
                        void run("Shranjujem opis …", () =>
                          describePhoto(sheetId, photo.path, alt),
                        );
                      }
                    }}
                    className={inputClass}
                  />
                </label>
              )}
              {props.canDelete ? (
                <button
                  type="button"
                  onClick={() => setDeleting(photo)}
                  className="min-h-12 cursor-pointer text-danger underline"
                >
                  Izbriši
                  <span className="sr-only"> fotografijo {photo.alt}</span>
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">Fotografij še ni.</p>
      )}
      {locked ? null : (
        <>
          <input
            ref={input}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(event) => {
              const files = [...(event.target.files ?? [])];
              event.target.value = "";
              void upload(files);
            }}
          />
          <button
            type="button"
            disabled={Boolean(progress)}
            onClick={() => input.current?.click()}
            className={secondaryButton}
          >
            Dodaj fotografije
          </button>
        </>
      )}
      <p role="status" className="text-muted empty:hidden">
        {progress}
      </p>
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
      {deleting ? (
        <ConfirmDialog
          title="Izbrišem fotografijo?"
          text={`Fotografija »${deleting.alt}« bo trajno izbrisana. Tega ni mogoče razveljaviti.`}
          confirm="Trajno izbriši"
          cancel="Prekliči"
          onConfirm={() => {
            const { path } = deleting;
            setDeleting(null);
            void run("Brišem …", () => deletePhoto(sheetId, path));
          }}
          onCancel={() => setDeleting(null)}
        />
      ) : null}
    </Card>
  );
}

function Photo({ photo }: { photo: SheetPhoto }) {
  const url = useLoaded(photo.path, () => photoUrl(photo.path));
  const frame = "block aspect-4/3 w-full overflow-hidden rounded-lg border border-line bg-ground";
  if (url.state !== "ready") {
    return (
      <span className={`${frame} p-4 text-sm text-muted`}>
        {url.state === "loading" ? "Nalagam …" : "Fotografije ni mogoče prikazati."}
      </span>
    );
  }
  return (
    <a href={url.data} target="_blank" rel="noreferrer" className={frame}>
      <img src={url.data} alt={photo.alt} loading="lazy" className="size-full object-contain" />
    </a>
  );
}
