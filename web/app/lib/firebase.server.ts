import { getApps, initializeApp } from "firebase-admin/app";
import { type Firestore, getFirestore } from "firebase-admin/firestore";

import { DEMO_PROJECT, EMULATOR_PORTS } from "@paler/shared";

// Content is read only at build time, while the pages are prerendered; the browser never
// talks to Firestore for content. Two setups:
// - Deploy workflow: FIREBASE_PROJECT is the production project, credentials come from the
//   deploy service account (keyless login in .github/workflows/deploy.yml). The build reads
//   only public content collections, never work sheets, customers or vehicles.
// - Locally: no FIREBASE_PROJECT, so the Firestore emulator with the demo project is used.

const production = process.env.FIREBASE_PROJECT;
const projectId = production ?? DEMO_PROJECT;

if (!production) process.env.FIRESTORE_EMULATOR_HOST ??= `127.0.0.1:${EMULATOR_PORTS.firestore}`;

let db: Firestore | undefined;

export function firestore(): Firestore {
  db ??= getFirestore(getApps()[0] ?? initializeApp({ projectId }));
  return db;
}
