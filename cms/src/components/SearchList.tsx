import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router";

import { useSearch } from "../use-search";
import { NEW_ID } from "../use-record-id";
import type { Cursor, Results } from "../workshop-store";
import { LoadState, PageTitle, inputClass, primaryButton, secondaryButton } from "./ui";

/** A page with a search field and a list; the search stays in the address, so "back" keeps it. */
export function SearchList<Row extends { id: string }>(props: {
  title: string;
  /** Address of the section, e.g. /stranke. */
  base: string;
  newLabel: string;
  searchLabel: string;
  empty: string;
  /** Shown under the search field, e.g. a status filter. */
  filter?: ReactNode;
  find: (text: string, after?: Cursor) => Promise<Results<Row>>;
  children: (row: Row) => ReactNode;
}) {
  const [params, setParams] = useSearchParams();
  const text = params.get("q") ?? "";
  const { rows, hasMore, state, more } = useSearch(text, props.find);

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <PageTitle>{props.title}</PageTitle>
        <Link to={`${props.base}/${NEW_ID}`} className={`${primaryButton} mb-6`}>
          {props.newLabel}
        </Link>
      </div>
      <label className="mb-5 block font-medium">
        {props.searchLabel}
        <input
          type="search"
          value={text}
          autoComplete="off"
          onChange={(event) =>
            setParams(
              (current) => {
                if (event.target.value) current.set("q", event.target.value);
                else current.delete("q");
                return current;
              },
              { replace: true },
            )
          }
          className={inputClass}
        />
      </label>
      {props.filter}
      {rows.length ? (
        <RowList rows={rows} base={props.base}>
          {props.children}
        </RowList>
      ) : null}
      {state === "ready" && !rows.length ? (
        <p role="status" className="text-muted">
          {text ? "Ni zadetkov." : props.empty}
        </p>
      ) : null}
      <div className="mt-4">
        {state !== "ready" ? <LoadState state={state} /> : null}
        {state === "ready" && hasMore ? (
          <button type="button" onClick={() => void more()} className={secondaryButton}>
            Pokaži več
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function RowList<Row extends { id: string }>({
  rows,
  base,
  children,
}: {
  rows: Row[];
  base: string;
  children: (row: Row) => ReactNode;
}) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
      {rows.map((row) => (
        <li key={row.id}>
          <Link
            to={`${base}/${row.id}`}
            className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-0.5 px-4 py-3 -outline-offset-4 hover:bg-ground"
          >
            {children(row)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
