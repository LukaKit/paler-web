import { useState } from "react";
import { Link } from "react-router";

import { NEW_ID } from "../use-record-id";
import { type Owner, findCustomers } from "../workshop-store";
import { SearchPicker } from "./SearchPicker";
import { secondaryButton } from "./ui";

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
  return (
    <SearchPicker
      id="lastnik"
      label="Lastnik"
      placeholder="Išči po imenu ali telefonu"
      error={error}
      find={findCustomers}
      onChoose={({ id, name }) => onChoose({ id, name })}
      newLink={[`/stranke/${NEW_ID}`, "Nova stranka"]}
      row={(customer) => (
        <>
          <span className="font-medium">{customer.name}</span>
          <span className="text-muted">
            {[customer.phone, customer.town].filter(Boolean).join(" · ")}
          </span>
        </>
      )}
    >
      {onCancel ? (
        <button type="button" onClick={onCancel} className="min-h-12 cursor-pointer underline">
          Obdrži sedanjega lastnika
        </button>
      ) : null}
    </SearchPicker>
  );
}
