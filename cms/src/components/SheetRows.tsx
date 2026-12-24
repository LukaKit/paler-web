import { type WorkSheetStatus, WORK_SHEET_STATUS_LABELS } from "@paler/shared";

import { dayToDate, formatDate } from "../content-store";
import { MAX_HISTORY, type SheetRow, sheetsOf } from "../sheet-store";
import { useLoaded } from "../use-loaded";
import { RowList } from "./SearchList";
import { Card, LoadState } from "./ui";

/** Text and colour, never colour alone. */
const badge: Record<WorkSheetStatus, string> = {
  odprt: "border-ink bg-white text-ink",
  v_delu: "border-accent bg-accent text-ink",
  caka: "border-danger bg-white text-danger",
  zakljucen: "border-[#1d6b34] bg-[#1d6b34] text-white",
  prevzet: "border-line bg-line text-ink",
  preklican: "border-line bg-white text-muted line-through",
};

export function StatusBadge({ status }: { status: WorkSheetStatus }) {
  return (
    <span
      className={`inline-block rounded-full border px-3 py-0.5 text-sm font-medium whitespace-nowrap ${badge[status]}`}
    >
      {WORK_SHEET_STATUS_LABELS[status]}
    </span>
  );
}

export function SheetSummary({ sheet }: { sheet: SheetRow }) {
  return (
    <>
      <span className="min-w-0 flex-1 basis-60 wrap-break-word">
        <span className="block">
          <span className="font-bold">{sheet.plate}</span>
          {sheet.vehicle ? ` · ${sheet.vehicle}` : ""}
        </span>
        <span className="block text-muted">{sheet.customer}</span>
      </span>
      <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="text-muted">
          {sheet.number} · {formatDate(dayToDate(sheet.receivedOn))}
        </span>
        <StatusBadge status={sheet.status} />
      </span>
    </>
  );
}

/** Earlier sheets of a vehicle or a customer. */
export function SheetHistory({ field, id }: { field: "vehicleId" | "customerId"; id: string }) {
  const loaded = useLoaded(`${field}/${id}`, () => sheetsOf(field, id));
  return (
    <Card title="Delovni nalogi">
      {loaded.state !== "ready" ? (
        <LoadState state={loaded.state} />
      ) : loaded.data.length ? (
        <>
          <RowList rows={loaded.data} base="/nalogi">
            {(sheet) => <SheetSummary sheet={sheet} />}
          </RowList>
          {loaded.data.length === MAX_HISTORY ? (
            <p className="text-muted">Prikazanih je zadnjih {MAX_HISTORY} nalogov.</p>
          ) : null}
        </>
      ) : (
        <p className="text-muted">Delovnih nalogov še ni.</p>
      )}
    </Card>
  );
}
