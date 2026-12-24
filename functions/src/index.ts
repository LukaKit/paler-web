import { initializeApp } from "firebase-admin/app";
import { setGlobalOptions } from "firebase-functions/v2";
import { getFirestore } from "firebase-admin/firestore";
import { HttpsError, onCall, onRequest } from "firebase-functions/v2/https";

import { REGION, canUseWorkshop, rolesFromClaims } from "../../shared/src";
import { createSheet, parseNewSheet } from "./work-sheets";

// All functions run in Frankfurt, next to Firestore and Storage.
// maxInstances keeps a runaway caller from scaling us out of the free tier.
setGlobalOptions({ region: REGION, maxInstances: 5 });

initializeApp();

// Skeleton (KICKOFF step 1). The car catalogue update, scheduled
// deletions and rebuild on publish come in their own steps.

// invoker is explicit because Firebase only makes a function public by default when it
// creates it; a deploy that updates a function leaves access as it was.
export const healthcheck = onRequest({ region: "europe-west3", invoker: "public" }, (_req, res) => {
  res.set("Cache-Control", "private, no-store");
  res.json({ ok: true });
});

/** New work sheet with the next number of the year. Public to call, but only staff pass. */
export const createWorkSheet = onCall(
  { region: "europe-west3", invoker: "public" },
  async ({ auth, data }) => {
    if (!auth) throw new HttpsError("unauthenticated", "Niste prijavljeni.");
    if (!canUseWorkshop(rolesFromClaims(auth.token))) {
      throw new HttpsError("permission-denied", "Nimate dovoljenja za delovne naloge.");
    }
    return createSheet(getFirestore(), auth.uid, parseNewSheet(data));
  },
);
