import { type ReactNode, useEffect } from "react";
import { Link, useParams } from "react-router";

import { type SiteInput, type WorkSheet, WORK_SHEET_STATUS_LABELS } from "@paler/shared";

import logo from "../assets/logo.png";
import { LoadState, primaryButton } from "../components/ui";
import { dayToDate, formatDate, loadSite } from "../content-store";
import { formatDecimal } from "../sheet-form";
import { loadSheet } from "../sheet-store";
import { useLoaded } from "../use-loaded";
import { describeVehicle } from "../workshop-store";

/** The A4 copy for the customer; the browser prints it or saves it as a PDF. */
export function SheetPrintPage() {
  const id = useParams().id!;
  const loaded = useLoaded(id, () => Promise.all([loadSheet(id), loadSite()]));
  const sheet = loaded.state === "ready" ? loaded.data[0] : null;
  const title = sheet && `Delovni nalog ${sheet.number} ${sheet.vehicle.plate}`;

  // The browser suggests the page title as the name of the PDF file.
  useEffect(() => {
    if (!title) return;
    const before = document.title;
    document.title = title;
    return () => {
      document.title = before;
    };
  }, [title]);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-5 print:hidden">
        <Link to={`/nalogi/${id}`} className="inline-flex min-h-12 items-center underline">
          ← Nazaj na nalog
        </Link>
        {sheet ? (
          <>
            <button type="button" onClick={() => window.print()} className={primaryButton}>
              Natisni ali shrani PDF
            </button>
            <p className="text-sm text-muted">
              Za PDF v oknu za tiskanje izberite »Shrani kot PDF«.
            </p>
          </>
        ) : null}
      </div>
      {loaded.state !== "ready" ? (
        <LoadState state={loaded.state} />
      ) : sheet ? (
        <PrintedSheet sheet={sheet} site={loaded.data[1]} />
      ) : (
        <LoadState state="missing" />
      )}
    </>
  );
}

const day = (value: string) => (value ? formatDate(dayToDate(value)) : "");

function PrintedSheet({ sheet, site }: { sheet: WorkSheet; site: SiteInput | null }) {
  const { customer, vehicle } = sheet;
  const town = (place: { postcode: string; town: string }) =>
    [place.postcode, place.town].filter(Boolean).join(" ");
  return (
    <article className="max-w-[210mm] bg-white p-5 text-[11pt] leading-snug text-black shadow sm:p-[15mm] print:max-w-none print:p-0 print:shadow-none">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-black pb-4">
        <img src={logo} alt={site?.name ?? "Avtodiagnostika"} className="h-14 w-auto" />
        {site ? (
          <address className="text-right text-[9pt] not-italic">
            <strong>{site.legalName}</strong>
            <br />
            {[site.street, town(site)].filter(Boolean).join(", ")}
            <br />
            {[site.phone, site.email].filter(Boolean).join(" · ")}
          </address>
        ) : null}
      </header>
      <h1 className="mt-5 text-[18pt] font-bold">Delovni nalog {sheet.number}</h1>
      <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-1">
        <Fact label="Sprejeto">{day(sheet.receivedOn)}</Fact>
        <Fact label="Predviden prevzem">{day(sheet.promisedOn)}</Fact>
        <Fact label="Zaključeno">{day(sheet.finishedOn)}</Fact>
        <Fact label="Stanje">{WORK_SHEET_STATUS_LABELS[sheet.status]}</Fact>
      </dl>
      <div className="mt-5 grid grid-cols-2 gap-6 wrap-break-word">
        <Section title="Stranka">
          <strong>{customer.name}</strong>
          <Lines
            values={[
              customer.street,
              town(customer),
              customer.phone,
              customer.email,
              customer.taxNumber && `Davčna številka: ${customer.taxNumber}`,
            ]}
          />
        </Section>
        <Section title="Vozilo">
          <strong>{vehicle.plate}</strong>
          <Lines
            values={[
              describeVehicle(vehicle),
              vehicle.vin && `VIN: ${vehicle.vin}`,
              sheet.mileage !== null && `${sheet.mileage.toLocaleString("sl-SI")} km`,
            ]}
          />
        </Section>
      </div>
      <TextSection title="Kaj želi stranka" text={sheet.request} />
      <TextSection title="Ugotovitve" text={sheet.findings} />
      <TextSection title="Opravljeno delo" text={sheet.workDone} />
      {sheet.parts.length ? (
        <Table title="Deli in material" head={["Naziv", "Šifra", "Količina"]}>
          {sheet.parts.map((line, index) => (
            <Row
              key={index}
              cells={[line.name, line.code, `${formatDecimal(line.quantity)} ${line.unit}`]}
            />
          ))}
        </Table>
      ) : null}
      {sheet.labour.length ? (
        <Table title="Ure dela" head={["Opis", "Ure"]}>
          {sheet.labour.map((line, index) => (
            <Row
              key={index}
              cells={[line.description, line.hours === null ? "" : formatDecimal(line.hours)]}
            />
          ))}
        </Table>
      ) : null}
      <footer className="mt-16 break-inside-avoid">
        <div className="grid grid-cols-2 gap-12">
          <p className="border-t border-black pt-1">Podpis stranke</p>
          <p className="border-t border-black pt-1">Podpis delavnice</p>
        </div>
        <p className="mt-6 text-[9pt]">Delovni nalog ni račun.</p>
      </footer>
    </article>
  );
}

function Fact({ label, children }: { label: string; children: string }) {
  return children ? (
    <div className="flex gap-1.5">
      <dt>{label}:</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  ) : null;
}

function Lines({ values }: { values: (string | false)[] }) {
  return values.filter(Boolean).map((value, index) => <p key={index}>{value}</p>);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0">
      <h2 className="mb-1 border-b border-[#999] text-[10pt] font-bold uppercase">{title}</h2>
      {children}
    </section>
  );
}

function TextSection({ title, text }: { title: string; text: string }) {
  return text ? (
    <div className="mt-5 wrap-break-word">
      <Section title={title}>
        <p className="whitespace-pre-line">{text}</p>
      </Section>
    </div>
  ) : null;
}

function Table({ title, head, children }: { title: string; head: string[]; children: ReactNode }) {
  return (
    <table className="mt-5 w-full border-collapse wrap-break-word [&_td]:py-1 [&_td]:pr-3 [&_td:last-child]:pr-0 [&_td:last-child]:text-right [&_th]:pr-3 [&_th:last-child]:pr-0 [&_th:last-child]:text-right">
      <caption className="mb-1 border-b border-[#999] text-left text-[10pt] font-bold uppercase">
        {title}
      </caption>
      <thead>
        <tr className="text-left text-[9pt]">
          {head.map((cell) => (
            <th key={cell} scope="col" className="font-normal">
              {cell}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}

function Row({ cells }: { cells: string[] }) {
  return (
    <tr className="break-inside-avoid border-t border-[#ddd] align-top">
      {cells.map((cell, index) => (
        <td key={index}>{cell}</td>
      ))}
    </tr>
  );
}
