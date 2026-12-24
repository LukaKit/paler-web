import { useEffect, useState } from "react";
import { Link } from "react-router";

import { PublishStatus } from "../components/PublishNote";
import { LoadState, PageTitle, primaryButton, secondaryButton } from "../components/ui";
import { type NewsCursor, type NewsRow, listNews } from "../content-store";
import { patient } from "../patient";

export function NewsListPage() {
  const [rows, setRows] = useState<NewsRow[]>([]);
  const [next, setNext] = useState<NewsCursor | null>(null);
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");

  useEffect(() => {
    let cancelled = false;
    patient(() => listNews()).then(
      (page) => {
        if (cancelled) return;
        setRows(page.rows);
        setNext(page.next);
        setState("ready");
      },
      (error: unknown) => {
        console.error(error);
        if (!cancelled) setState("error");
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  async function more() {
    if (!next) return;
    setState("loading");
    try {
      const page = await patient(() => listNews(next));
      setRows((current) => [...current, ...page.rows]);
      setNext(page.next);
      setState("ready");
    } catch (error) {
      console.error(error);
      setState("error");
    }
  }

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <PageTitle>Novice</PageTitle>
        <Link to="/novice/nova" className={`${primaryButton} mb-6`}>
          Nova novica
        </Link>
      </div>
      <div className="mb-4 empty:hidden">
        <PublishStatus />
      </div>
      {rows.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
          {rows.map((row) => (
            <li key={row.id}>
              <Link
                to={`/novice/${row.id}`}
                className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 -outline-offset-4 hover:bg-ground"
              >
                <span className="min-w-0 flex-1 basis-60 font-medium wrap-break-word">
                  {row.title}
                </span>
                <span className="text-muted">{row.date}</span>
                <span
                  className={`rounded-full px-3 py-0.5 text-sm font-medium ${row.published ? "bg-[#dcefdc] text-[#1d4d1d]" : "bg-line text-ink"}`}
                >
                  {row.published ? "Objavljeno" : "Osnutek"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {state === "ready" && !rows.length ? <p className="text-muted">Novic še ni.</p> : null}
      <div className="mt-4">
        {state !== "ready" ? <LoadState state={state} /> : null}
        {state === "ready" && next ? (
          <button type="button" onClick={() => void more()} className={secondaryButton}>
            Pokaži starejše
          </button>
        ) : null}
      </div>
    </div>
  );
}
