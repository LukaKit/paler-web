import { serverTimestamp } from "firebase/firestore";

import { getFirebase } from "./firebase";

/** Who saves and when; firestore.rules check both. */
export async function stamp() {
  const { auth } = await getFirebase();
  if (!auth.currentUser) throw new Error("Niste prijavljeni.");
  return { updatedAt: serverTimestamp(), updatedBy: auth.currentUser.uid };
}
