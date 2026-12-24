import { type FirebaseApp, type FirebaseOptions, initializeApp } from "firebase/app";
import { type Auth, connectAuthEmulator, getAuth } from "firebase/auth";
import { type Firestore, connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { type Functions, connectFunctionsEmulator, getFunctions } from "firebase/functions";
import { type FirebaseStorage, connectStorageEmulator, getStorage } from "firebase/storage";

import { DEMO_PROJECT, EMULATOR_PORTS, REGION } from "@paler/shared";

// Locally (Vite dev server, or the production build served by the Hosting emulator) the app
// runs against the emulators with the demo project, so no real Firebase config or
// credentials are needed. The live site is never served from localhost; there the config
// comes from Firebase Hosting (/__/firebase/init.json, built from the registered web app).
export const emulatorsEnabled =
  import.meta.env.DEV || ["localhost", "127.0.0.1"].includes(window.location.hostname);

const demoConfig: FirebaseOptions = {
  apiKey: "demo-key",
  authDomain: `${DEMO_PROJECT}.firebaseapp.com`,
  projectId: DEMO_PROJECT,
  storageBucket: `${DEMO_PROJECT}.appspot.com`,
};

export interface Firebase {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage;
  functions: Functions;
}

async function loadConfig(): Promise<FirebaseOptions> {
  if (emulatorsEnabled) return demoConfig;
  const response = await fetch("/__/firebase/init.json");
  if (!response.ok) throw new Error(`Firebase config: ${response.status}`);
  return (await response.json()) as FirebaseOptions;
}

let firebase: Promise<Firebase> | undefined;

/** Firebase, started once; connected to the emulators locally. */
export function getFirebase(): Promise<Firebase> {
  firebase ??= loadConfig().then((config) => {
    const app = initializeApp(config);
    const auth = getAuth(app);
    const db = getFirestore(app);
    const storage = getStorage(app);
    // Without a connection, say so after half a minute (the default is ten minutes).
    storage.maxUploadRetryTime = 30_000;
    storage.maxOperationRetryTime = 30_000;
    const functions = getFunctions(app, REGION);
    if (emulatorsEnabled) {
      connectAuthEmulator(auth, `http://127.0.0.1:${EMULATOR_PORTS.auth}`, {
        disableWarnings: true,
      });
      connectFirestoreEmulator(db, "127.0.0.1", EMULATOR_PORTS.firestore);
      connectStorageEmulator(storage, "127.0.0.1", EMULATOR_PORTS.storage);
      connectFunctionsEmulator(functions, "127.0.0.1", EMULATOR_PORTS.functions);
    }
    return { app, auth, db, storage, functions };
  });
  return firebase;
}
