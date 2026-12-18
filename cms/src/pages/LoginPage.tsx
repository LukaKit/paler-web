import { FirebaseError } from "firebase/app";
import { type FormEvent, useState } from "react";

import { useAuth } from "../auth";
import { loginErrorMessage } from "../login-errors";

const inputClass =
  "mt-1 block min-h-12 w-full rounded-lg border border-line bg-white px-3 text-base text-ink";

export function LoginPage() {
  const { signIn } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await signIn(String(form.get("email")), String(form.get("password")));
    } catch (caught) {
      setError(loginErrorMessage(caught instanceof FirebaseError ? caught.code : undefined));
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-ground p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-xl border-t-4 border-accent bg-card p-6 shadow-sm"
      >
        <p className="text-2xl font-extrabold tracking-tight text-brand italic">AVTODIAGNOSTIKA</p>
        <h1 className="mt-1 text-lg font-semibold">Prijava za delavnico</h1>

        <label className="mt-6 block font-medium">
          E-naslov
          <input
            name="email"
            type="email"
            autoComplete="username"
            inputMode="email"
            required
            className={inputClass}
          />
        </label>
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

        {error ? (
          <p role="alert" className="mt-4 text-danger">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className="mt-6 min-h-12 w-full rounded-lg bg-brand px-4 text-base font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {busy ? "Prijavljam …" : "Prijava"}
        </button>
      </form>
    </main>
  );
}
