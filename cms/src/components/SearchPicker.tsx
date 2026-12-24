import { type ReactNode, useState } from "react";
import { Link } from "react-router";

import { useSearch } from "../use-search";
import type { Cursor, Results } from "../workshop-store";
import { FieldError, LoadState, inputClass } from "./ui";

/** A form field that finds an existing record (a customer, a vehicle) and chooses it. */
export function SearchPicker<Row extends { id: string }>(props: {
  id: string;
  label: string;
  placeholder: string;
  error?: string;
  find: (text: string, after?: Cursor) => Promise<Results<Row>>;
  row: (row: Row) => ReactNode;
  onChoose: (row: Row) => void;
  /** Address and text of the link for a record that doesn't exist yet. */
  newLink: [string, string];
  children?: ReactNode;
}) {
  const { id, error } = props;
  const [text, setText] = useState("");
  const { rows, hasMore, state } = useSearch(text, props.find);
  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {props.label}
      </label>
      <input
        id={id}
        type="search"
        value={text}
        autoComplete="off"
        placeholder={props.placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => setText(event.target.value)}
        // Enter must not save the form while a record is being looked for.
        onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
        className={inputClass}
      />
      <FieldError id={`${id}-error`}>{error}</FieldError>
      <ul className="mt-2 max-h-80 divide-y divide-line overflow-y-auto rounded-lg border border-line empty:hidden">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => props.onChoose(row)}
              className="flex min-h-12 w-full cursor-pointer flex-wrap items-center gap-x-4 px-4 py-2 text-left -outline-offset-4 hover:bg-ground"
            >
              {props.row(row)}
            </button>
          </li>
        ))}
      </ul>
      {state !== "ready" ? <LoadState state={state} /> : null}
      {state === "ready" && !rows.length ? <p className="mt-2 text-muted">Ni zadetkov.</p> : null}
      {state === "ready" && hasMore ? (
        <p className="mt-2 text-muted">Zadetkov je več. Vpišite več za natančnejše iskanje.</p>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-x-5">
        <Link to={props.newLink[0]} className="inline-flex min-h-12 items-center underline">
          {props.newLink[1]}
        </Link>
        {props.children}
      </div>
    </div>
  );
}
