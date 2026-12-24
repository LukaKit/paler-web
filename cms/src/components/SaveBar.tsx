import { type ReactNode, useEffect } from "react";
import { useBlocker } from "react-router";

import type { Status } from "../use-content-form";
import { ConfirmDialog } from "./ConfirmDialog";

/** Buttons and save status, always visible at the bottom; warns before unsaved work is lost. */
export function SaveBar({
  status,
  message,
  dirty,
  note,
  children,
}: {
  status: Status;
  message: string;
  dirty: boolean;
  /** Shown after the save status, e.g. how publishing is going. */
  note?: ReactNode;
  children: ReactNode;
}) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation, historyAction }) =>
      // The app itself replaces the address (after a new item is saved): nothing is lost.
      dirty && historyAction !== "REPLACE" && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const text =
    status === "saving"
      ? "Shranjujem …"
      : status === "error"
        ? message
        : dirty
          ? "Neshranjene spremembe"
          : status === "saved"
            ? "Shranjeno"
            : "";

  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-6 -mb-4 flex flex-wrap items-center gap-3 border-t border-line bg-card px-4 py-3 sm:-mx-6 sm:-mb-6 sm:px-6 lg:-mx-8 lg:-mb-8 lg:px-8">
      {children}
      <p
        role="status"
        className={`font-medium ${status === "error" ? "text-danger" : "text-muted"}`}
      >
        {text}
      </p>
      {note}
      {blocker.state === "blocked" ? (
        <ConfirmDialog
          title="Neshranjene spremembe"
          text="Če zapustite to stran, bodo spremembe izgubljene."
          confirm="Zavrzi spremembe"
          cancel="Ostani tukaj"
          onConfirm={() => blocker.proceed()}
          onCancel={() => blocker.reset()}
        />
      ) : null}
    </div>
  );
}
