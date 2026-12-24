import { FirebaseError } from "firebase/app";
import { useEffect, useState } from "react";

import type { Errors } from "@paler/shared";

/** An error whose message is meant for the user. */
export class UserError extends Error {}

export function saveErrorMessage(error: unknown): string {
  if (error instanceof UserError) return error.message;
  // Functions and Storage put their name in front: "functions/unavailable".
  const code = error instanceof FirebaseError ? error.code.replace(/^\w+\//, "") : "";
  if (code === "permission-denied" || code === "unauthorized")
    return "Nimate dovoljenja za to spremembo.";
  // Without a connection a function reports "internal" and Firestore "unknown".
  if (["unavailable", "internal", "unknown", "retry-limit-exceeded"].includes(code))
    return "Ni povezave s strežnikom. Preverite internet in poskusite znova.";
  return "Shranjevanje ni uspelo. Poskusite znova.";
}

export type Status = "idle" | "saving" | "saved" | "error";

/** Form state shared by the content editors: values, unsaved changes, errors and saving. */
export function useContentForm<T extends object>(
  initial: T,
  validate: (value: T) => Errors<T>,
  save: (value: T) => Promise<void>,
) {
  const [value, setValue] = useState(initial);
  const [savedValue, setSavedValue] = useState(initial);
  const [errors, setErrors] = useState<Errors<T>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const dirty = JSON.stringify(value) !== JSON.stringify(savedValue);

  // After a failed save, move to the first wrong field.
  useEffect(() => {
    if (Object.keys(errors).length) {
      document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    }
  }, [errors]);

  function set(change: Partial<T>) {
    setValue((current) => ({ ...current, ...change }));
    if (status !== "saving") setStatus("idle");
  }

  /** Saves the form; `change` is applied first (e.g. publish and save in one step). */
  async function submit(change: Partial<T> = {}) {
    const next = { ...value, ...change };
    const found = validate(next);
    setErrors(found);
    if (Object.keys(found).length) {
      setStatus("error");
      setMessage("Preverite označena polja.");
      return;
    }
    setStatus("saving");
    try {
      await save(next);
      // Anything typed while saving stays in the form as an unsaved change.
      setValue((current) => ({ ...current, ...change }));
      setSavedValue(next);
      setStatus("saved");
    } catch (error) {
      console.error(error);
      setStatus("error");
      setMessage(saveErrorMessage(error));
    }
  }

  return { value, set, errors, status, message, dirty, submit };
}
