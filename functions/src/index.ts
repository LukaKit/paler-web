import { initializeApp } from "firebase-admin/app";
import { setGlobalOptions } from "firebase-functions/v2";
import { onRequest } from "firebase-functions/v2/https";

import { REGION } from "../../shared/src";

// All functions run in Frankfurt, next to Firestore and Storage.
// maxInstances keeps a runaway caller from scaling us out of the free tier.
setGlobalOptions({ region: REGION, maxInstances: 5 });

initializeApp();

// Skeleton (KICKOFF step 1). Work-sheet numbering, the car catalogue update, scheduled
// deletions and rebuild on publish come in their own steps.

// invoker is explicit because Firebase only makes a function public by default when it
// creates it; a deploy that updates a function leaves access as it was.
export const healthcheck = onRequest({ region: "europe-west3", invoker: "public" }, (_req, res) => {
  res.set("Cache-Control", "private, no-store");
  res.json({ ok: true });
});
