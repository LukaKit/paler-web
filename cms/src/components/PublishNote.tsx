import { type PublishState, publishSite, usePublishState } from "../publish";

/** Explains when a saved change reaches the website. */
export function PublishNote() {
  return (
    <p className="mb-5 rounded-lg border-l-4 border-accent bg-card p-4">
      Ko shranite objavljeno vsebino, se spletna stran osveži sama. Običajno traja nekaj minut.
    </p>
  );
}

const TEXT: Record<Exclude<PublishState, "idle">, string> = {
  publishing: "Spletna stran se osvežuje. Lahko nadaljujete z delom.",
  published: "Spletna stran je osvežena.",
  late: "Shranjeno je, spletna stran pa še ni osvežena. Če se to ponavlja, obvestite skrbnika.",
  failed: "Shranjeno je, osvežitev spletne strani pa se ni začela.",
  local: "Testno okolje: spletna stran se tu ne osvežuje.",
};

/** What is happening with the website after the last save. */
export function PublishStatus() {
  const state = usePublishState();
  const retry = state === "failed" || state === "late";
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 empty:hidden">
      {state === "idle" ? null : (
        <p className={retry ? "text-danger" : "text-muted"}>{TEXT[state]}</p>
      )}
      {retry ? (
        <button
          type="button"
          onClick={() => void publishSite()}
          className="min-h-12 cursor-pointer underline"
        >
          Osveži znova
        </button>
      ) : null}
    </div>
  );
}
