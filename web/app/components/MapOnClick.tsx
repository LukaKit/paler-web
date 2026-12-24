import { useState } from "react";

/** The map comes from Google only after a click: no third-party requests on page load. */
export function MapOnClick({ query }: { query: string }) {
  const [shown, setShown] = useState(false);
  const q = encodeURIComponent(query);

  if (shown) {
    return (
      <iframe
        title="Zemljevid z lokacijo delavnice"
        src={`https://www.google.com/maps?q=${q}&hl=sl&output=embed`}
        className="h-full min-h-96 w-full rounded-md border border-line"
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <div className="flex min-h-80 flex-col items-center justify-center gap-3 rounded-md border border-dashed border-[#5c6063] p-6 text-center">
      <button
        type="button"
        onClick={() => setShown(true)}
        className="min-h-12 cursor-pointer rounded border border-accent px-6 font-semibold text-white hover:bg-accent hover:text-ground"
      >
        Prikaži zemljevid
      </button>
      <p className="max-w-sm text-[15px] text-faint">
        Zemljevid se naloži z Googlovih strežnikov šele po kliku.
      </p>
      <a
        href={`https://www.google.com/maps/search/?api=1&query=${q}`}
        target="_blank"
        rel="noopener noreferrer"
        className="py-2 text-[15px] underline underline-offset-4 hover:text-white"
      >
        Odpri v Google Zemljevidih
      </a>
    </div>
  );
}
