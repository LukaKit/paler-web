import { initializeApp } from "firebase-admin/app";
import { setGlobalOptions } from "firebase-functions/v2";
import { getFirestore } from "firebase-admin/firestore";
import { defineSecret } from "firebase-functions/params";
import { HttpsError, onCall, onRequest } from "firebase-functions/v2/https";

import { REGION, canEditContent, canUseWorkshop, rolesFromClaims } from "../../shared/src";
import { startPublish } from "./publish";
import { createSheet, parseNewSheet } from "./work-sheets";

// All functions run in Frankfurt, next to Firestore and Storage.
// maxInstances keeps a runaway caller from scaling us out of the free tier.
setGlobalOptions({ region: REGION, maxInstances: 5 });

initializeApp();

// Still to come in their own steps: the car catalogue update and scheduled deletions.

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

// A GitHub token that may only start workflows of this repository (docs/rebuild-on-publish.md).
const githubToken = defineSecret("GITHUB_DEPLOY_TOKEN");

/** Rebuilds the website with the content saved so far. Public to call, but only editors pass. */
export const publishSite = onCall(
  { region: "europe-west3", invoker: "public", maxInstances: 1, secrets: [githubToken] },
  async ({ auth }) => {
    if (!auth) throw new HttpsError("unauthenticated", "Niste prijavljeni.");
    if (!canEditContent(rolesFromClaims(auth.token))) {
      throw new HttpsError("permission-denied", "Nimate dovoljenja za objavo.");
    }
    const requestedAt = Date.now();
    // Local work must never start a production deploy.
    if (process.env.FUNCTIONS_EMULATOR === "true") return { requestedAt, started: false };
    try {
      await startPublish(githubToken.value());
    } catch (error) {
      console.error("The website build could not be started", error);
      throw new HttpsError("unavailable", "Osvežitve spletne strani ni bilo mogoče zagnati.");
    }
    return { requestedAt, started: true };
  },
);
