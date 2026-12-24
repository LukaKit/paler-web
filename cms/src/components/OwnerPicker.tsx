import { useState } from "react";
import { Link } from "react-router";

import { useSearch } from "../use-search";
import { NEW_ID } from "../use-record-id";
import { type Owner, findCustomers } from "../workshop-store";
import { FieldError, LoadState, inputClass, secondaryButton } from "./ui";

/** The vehicle's owner: shows the chosen customer, or a search to choose one. */
export function OwnerPicker({
  owner,
  onChange,
  error,
}: {
  owner: Owner | null;
  onChange(owner: Owner): void;
  error?: string;
}) {
  const [choosing, setChoosing] = useState(!owner);

  if (owner && !choosing) {
    return (
      <div>
        <p className="font-medium">Lastnik</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link to={`/stranke/${owner.id}`} className="min-w-0 py-2 underline wrap-break-word">
            {owner.name}
          </Link>
          <button type="button" onClick={() => setChoosing(true)} className={secondaryButton}>
            Zamenjaj lastnika
          </button>
        </div>
      </div>
    );
  }
  return (
    <OwnerSearch
      error={error}
      onCancel={owner ? () => setChoosing(false) : undefined}
      onChoose={(chosen) => {
        onChange(chosen);
        setChoosing(false);
      }}
    />
  );
}

function OwnerSearch({
  error,
  onChoose,
  onCancel,
}: {
  error?: string;
  onChoose(owner: Owner): void;
  onCancel?(): void;
}) {
  const [text, setText] = useState("");
  const { rows, hasMore, state } = useSearch(text, findCustomers);
  return (
    <div>
      <label htmlFor="lastnik" className="font-medium">
        Lastnik
      </label>
      <input
        id="lastnik"
        type="search"
        value={text}
        autoComplete="off"
        placeholder="Išči po imenu ali telefonu"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "lastnik-error" : undefined}
        onChange={(event) => setText(event.target.value)}
        // Enter must not save the form while the owner is being looked for.
        onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
        className={inputClass}
      />
      <FieldError id="lastnik-error">{error}</FieldError>
      <ul className="mt-2 max-h-80 divide-y divide-line overflow-y-auto rounded-lg border border-line empty:hidden">
        {rows.map((customer) => (
          <li key={customer.id}>
            <button
              type="button"
              onClick={() => onChoose({ id: customer.id, name: customer.name })}
              className="flex min-h-12 w-full cursor-pointer flex-wrap items-center gap-x-4 px-4 py-2 text-left -outline-offset-4 hover:bg-ground"
            >
              <span className="font-medium">{customer.name}</span>
              <span className="text-muted">
                {[customer.phone, customer.town].filter(Boolean).join(" · ")}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {state !== "ready" ? <LoadState state={state} /> : null}
      {state === "ready" && !rows.length ? <p className="mt-2 text-muted">Ni zadetkov.</p> : null}
      {state === "ready" && hasMore ? (
        <p className="mt-2 text-muted">Strank je več. Vpišite ime za natančnejše iskanje.</p>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-x-5">
        <Link to={`/stranke/${NEW_ID}`} className="inline-flex min-h-12 items-center underline">
          Nova stranka
        </Link>
        {onCancel ? (
          <button type="button" onClick={onCancel} className="min-h-12 cursor-pointer underline">
            Obdrži sedanjega lastnika
          </button>
        ) : null}
      </div>
    </div>
  );
}
