import { useMemo } from "react";
import { useSearchParams } from "react-router";

import { WORK_SHEET_STATUSES, WORK_SHEET_STATUS_LABELS } from "@paler/shared";

import { SearchList } from "../components/SearchList";
import { SheetSummary } from "../components/SheetRows";
import { inputClass } from "../components/ui";
import { type SheetFilter, findSheets } from "../sheet-store";
import type { Cursor } from "../workshop-store";

const FILTERS: [SheetFilter, string][] = [
  ["aktivni", "V delavnici (še ne prevzeti)"],
  ...WORK_SHEET_STATUSES.map((status): [SheetFilter, string] => [
    status,
    WORK_SHEET_STATUS_LABELS[status],
  ]),
  ["vsi", "Vsi"],
];

export function SheetsPage() {
  const [params, setParams] = useSearchParams();
  const filter = FILTERS.find(([value]) => value === params.get("stanje"))?.[0] ?? "aktivni";
  const find = useMemo(
    () => (text: string, after?: Cursor) => findSheets(filter, text, after),
    [filter],
  );
  return (
    <SearchList
      title="Delovni nalogi"
      base="/nalogi"
      newLabel="Nov nalog"
      searchLabel="Išči po številki naloga, registrski številki, stranki ali telefonu"
      empty="Tu ni nobenega naloga."
      find={find}
      filter={
        <label className="mb-5 block max-w-sm font-medium">
          Stanje
          <select
            value={filter}
            // A search always looks through all sheets.
            disabled={Boolean(params.get("q"))}
            onChange={(event) => setParams({ stanje: event.target.value }, { replace: true })}
            className={`${inputClass} disabled:opacity-60`}
          >
            {FILTERS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {params.get("q") ? (
            <span className="mt-1 block text-sm font-normal text-muted">
              Iskanje pregleda naloge v vseh stanjih.
            </span>
          ) : null}
        </label>
      }
    >
      {(sheet) => <SheetSummary sheet={sheet} />}
    </SearchList>
  );
}
