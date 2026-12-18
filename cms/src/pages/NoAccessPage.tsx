import { useAuth } from "../auth";

/** Signed in, but without any role claim (e.g. a new account before an admin sets it up). */
export function NoAccessPage() {
  const { signOut } = useAuth();
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-bold">Ni dostopa</h1>
      <p className="mt-4">
        Vaš račun še nima dodeljene vloge. Prosite skrbnika, naj vam jo dodeli, nato se znova
        prijavite.
      </p>
      <button
        type="button"
        onClick={() => void signOut()}
        className="mt-6 min-h-12 rounded-lg bg-brand px-6 font-semibold text-white"
      >
        Odjava
      </button>
    </main>
  );
}
