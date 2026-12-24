import { useEffect, useState } from "react";

import { patient } from "./patient";

export type Loaded<T> = { state: "loading" } | { state: "error" } | { state: "ready"; data: T };

/** Loads data once per `key`. */
export function useLoaded<T>(key: string, load: () => Promise<T>): Loaded<T> {
  const [result, setResult] = useState<{ key: string; loaded: Loaded<T> } | null>(null);
  useEffect(() => {
    let cancelled = false;
    patient(load).then(
      (data) => !cancelled && setResult({ key, loaded: { state: "ready", data } }),
      (error: unknown) => {
        console.error(error);
        if (!cancelled) setResult({ key, loaded: { state: "error" } });
      },
    );
    return () => {
      cancelled = true;
    };
    // `load` is a new function on every render; the key says when to load again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return result?.key === key ? result.loaded : { state: "loading" };
}
