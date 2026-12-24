import { httpsCallable } from "firebase/functions";
import { useSyncExternalStore } from "react";

import { getFirebase } from "./firebase";

// Publishing the website after a save. The function starts a build; the build writes
// /version.json with the time it started reading the content, so the app can tell when the
// saved change is really on the site.

export type PublishState = "idle" | "publishing" | "published" | "late" | "failed" | "local";

/** How often the small static file is read while a build runs, and when to stop waiting. */
const CHECK_EVERY = 15_000;
const GIVE_UP_AFTER = 12 * 60_000;

let state: PublishState = "idle";
let latest = 0;
const listeners = new Set<() => void>();

function change(next: PublishState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export function usePublishState(): PublishState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
}

/** Whether the live site was built from content read after `requestedAt`. */
export function isPublished(version: unknown, requestedAt: number): boolean {
  const readAt = Date.parse(String((version as { contentAt?: unknown } | null)?.contentAt));
  return readAt >= requestedAt;
}

async function liveVersion(): Promise<unknown> {
  try {
    const response = await fetch("/version.json", {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null; // no connection just now; the next check tries again
  }
}

/** Starts publishing; never throws, because the content itself is already saved. */
export async function publishSite(): Promise<void> {
  const own = ++latest;
  change("publishing");
  try {
    const { functions } = await getFirebase();
    const { data } = await httpsCallable<void, { requestedAt: number; started: boolean }>(
      functions,
      "publishSite",
      { timeout: 30_000 },
    )();
    // A newer save took over; its build includes this change too.
    if (own !== latest) return;
    if (!data.started) return change("local");
    const end = Date.now() + GIVE_UP_AFTER;
    while (Date.now() < end) {
      await new Promise((resolve) => setTimeout(resolve, CHECK_EVERY));
      if (own !== latest) return;
      if (isPublished(await liveVersion(), data.requestedAt)) {
        if (own === latest) change("published");
        return;
      }
    }
    if (own === latest) change("late");
  } catch (error) {
    console.error(error);
    if (own === latest) change("failed");
  }
}
