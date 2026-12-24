import {
  type User,
  onIdTokenChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { type ReactNode, createContext, useContext, useEffect, useState } from "react";

import { type Role, rolesFromClaims } from "@paler/shared";

import { getFirebase } from "./firebase";
import { patient } from "./patient";

export type Session =
  | { state: "loading" }
  | { state: "error"; message: string }
  | { state: "signedOut" }
  | { state: "signedIn"; user: User; roles: Role[] };

interface AuthApi {
  session: Session;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  /** Firebase sends an email with a link for choosing a new password. */
  resetPassword(email: string): Promise<void>;
}

const AuthContext = createContext<AuthApi | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ state: "loading" });

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    function failed(error: unknown) {
      console.error(error);
      // Someone already working keeps the screen (and what they typed).
      setSession((current) =>
        current.state === "loading"
          ? { state: "error", message: "Povezave s strežnikom ni bilo mogoče vzpostaviti." }
          : current,
      );
    }
    getFirebase()
      .then(({ auth }) => {
        if (cancelled) return;
        // onIdTokenChanged (not onAuthStateChanged) so new role claims apply after a refresh.
        unsubscribe = onIdTokenChanged(auth, async (user) => {
          if (!user) {
            setSession({ state: "signedOut" });
            return;
          }
          try {
            const token = await patient(() => user.getIdTokenResult());
            setSession({ state: "signedIn", user, roles: rolesFromClaims(token.claims) });
          } catch (error) {
            failed(error);
          }
        });
      })
      .catch(failed);
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const api: AuthApi = {
    session,
    async signIn(email, password) {
      const { auth } = await getFirebase();
      await signInWithEmailAndPassword(auth, email.trim(), password);
    },
    async signOut() {
      const { auth } = await getFirebase();
      await signOut(auth);
    },
    async resetPassword(email) {
      const { auth } = await getFirebase();
      auth.languageCode = "sl";
      // After the new password is set, the page links back to this login.
      const url = new URL(import.meta.env.BASE_URL, window.location.origin).href;
      await sendPasswordResetEmail(auth, email.trim(), { url });
    },
  };

  return <AuthContext.Provider value={api}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthApi {
  const api = useContext(AuthContext);
  if (!api) throw new Error("useAuth outside AuthProvider");
  return api;
}
