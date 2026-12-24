import { FirebaseError } from "firebase/app";
import { type FormEvent, type ReactNode, useState } from "react";

import { useAuth } from "../auth";
import { loginErrorMessage, resetErrorMessage } from "../login-errors";

const inputClass =
  "mt-1 block min-h-12 w-full rounded-lg border border-line bg-white px-3 text-base text-ink";
const submitClass =
  "mt-6 min-h-12 w-full cursor-pointer rounded-lg bg-brand px-4 text-base font-semibold text-white hover:bg-brand-dark disabled:cursor-default disabled:opacity-60";
const linkClass = "mt-3 min-h-12 w-full cursor-pointer underline";

const errorCode = (error: unknown) => (error instanceof FirebaseError ? error.code : undefined);

export function LoginPage() {
  const [resetting, setResetting] = useState(false);
  // Shared, so an email typed for signing in needn't be typed again for the reset.
  const [email, setEmail] = useState("");
  return (
    <main className="flex min-h-screen items-center justify-center bg-ground p-4">
      <div className="w-full max-w-sm rounded-xl border-t-4 border-accent bg-card p-6 shadow-sm">
        <p className="text-2xl font-extrabold tracking-tight text-brand italic">AVTODIAGNOSTIKA</p>
        {resetting ? (
          <ResetForm email={email} onEmail={setEmail} onBack={() => setResetting(false)} />
        ) : (
          <SignInForm email={email} onEmail={setEmail} onForgotten={() => setResetting(true)} />
        )}
      </div>
    </main>
  );
}

function SignInForm(props: { email: string; onEmail(email: string): void; onForgotten(): void }) {
  const { signIn } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await signIn(props.email, String(form.get("password")));
    } catch (caught) {
      setError(loginErrorMessage(errorCode(caught)));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <h1 className="mt-1 text-lg font-semibold">Prijava za delavnico</h1>
      <EmailField email={props.email} onEmail={props.onEmail} />
      <label className="mt-4 block font-medium">
        Geslo
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </label>
      <ErrorText>{error}</ErrorText>
      <button type="submit" disabled={busy} className={submitClass}>
        {busy ? "Prijavljam …" : "Prijava"}
      </button>
      <button type="button" onClick={props.onForgotten} className={linkClass}>
        Pozabljeno geslo?
      </button>
    </form>
  );
}

function ResetForm(props: { email: string; onEmail(email: string): void; onBack(): void }) {
  const { resetPassword } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("busy");
    setError(null);
    try {
      await resetPassword(props.email);
    } catch (caught) {
      const message = resetErrorMessage(errorCode(caught));
      if (message) {
        console.error(caught);
        setError(message);
        setState("idle");
        return;
      }
    }
    setState("sent");
  }

  return (
    <form onSubmit={submit}>
      <h1 className="mt-1 text-lg font-semibold">Ponastavitev gesla</h1>
      {state === "sent" ? (
        <p role="status" className="mt-6">
          Če račun za <strong className="wrap-break-word">{props.email.trim()}</strong> obstaja, smo
          nanj poslali povezavo za novo geslo. Če je v nekaj minutah ni, poglejte še med vsiljeno
          pošto.
        </p>
      ) : (
        <>
          <p className="mt-4">
            Vpišite e-naslov, s katerim se prijavljate. Poslali vam bomo povezavo za novo geslo.
          </p>
          <EmailField email={props.email} onEmail={props.onEmail} />
          <ErrorText>{error}</ErrorText>
          <button type="submit" disabled={state === "busy"} className={submitClass}>
            {state === "busy" ? "Pošiljam …" : "Pošlji povezavo"}
          </button>
        </>
      )}
      <button type="button" onClick={props.onBack} className={linkClass}>
        Nazaj na prijavo
      </button>
    </form>
  );
}

function EmailField({ email, onEmail }: { email: string; onEmail(email: string): void }) {
  return (
    <label className="mt-6 block font-medium">
      E-naslov
      <input
        name="email"
        type="email"
        autoComplete="username"
        inputMode="email"
        required
        value={email}
        onChange={(event) => onEmail(event.target.value)}
        className={inputClass}
      />
    </label>
  );
}

function ErrorText({ children }: { children: ReactNode }) {
  return children ? (
    <p role="alert" className="mt-4 text-danger">
      {children}
    </p>
  ) : null;
}
