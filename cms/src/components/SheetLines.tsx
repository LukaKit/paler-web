import type { ReactNode } from "react";

import { labourError, partError } from "@paler/shared";

import {
  EMPTY_LABOUR,
  EMPTY_PART,
  type LabourForm,
  type PartForm,
  isEmptyLabour,
  isEmptyPart,
  toLabour,
  toPart,
} from "../sheet-form";
import { Card, TextField, secondaryButton } from "./ui";

/** A list of lines that can be added, changed and removed. */
function Lines<Line>(props: {
  title: string;
  lines: Line[];
  empty: Line;
  add: string;
  /** Checked only after a failed save. */
  error?: string;
  problem(line: Line): string | undefined;
  onChange(lines: Line[]): void;
  children(line: Line, change: (part: Partial<Line>) => void, index: number): ReactNode;
}) {
  const { lines, onChange } = props;
  const listed = lines.some((line) => props.problem(line));
  return (
    <Card title={props.title}>
      {lines.length ? (
        <ol className="divide-y divide-line">
          {lines.map((line, index) => {
            const problem = props.error ? props.problem(line) : undefined;
            return (
              <li key={index} className="py-4 first:pt-0">
                {props.children(
                  line,
                  (part) =>
                    onChange(lines.map((old, i) => (i === index ? { ...old, ...part } : old))),
                  index,
                )}
                {problem ? (
                  <p role="alert" className="mt-1 font-medium text-danger">
                    {problem}
                  </p>
                ) : null}
                <button
                  type="button"
                  onClick={() => onChange(lines.filter((_, i) => i !== index))}
                  className="min-h-12 cursor-pointer text-danger underline"
                >
                  Odstrani<span className="sr-only"> vrstico {index + 1}</span>
                </button>
              </li>
            );
          })}
        </ol>
      ) : null}
      {props.error && !listed ? (
        <p role="alert" className="font-medium text-danger">
          {props.error}
        </p>
      ) : null}
      <button
        type="button"
        onClick={() => onChange([...lines, props.empty])}
        className={secondaryButton}
      >
        {props.add}
      </button>
    </Card>
  );
}

export function PartLines(props: {
  lines: PartForm[];
  error?: string;
  onChange(lines: PartForm[]): void;
}) {
  return (
    <Lines
      {...props}
      title="Deli in material"
      add="Dodaj del"
      empty={EMPTY_PART}
      problem={(line) => (isEmptyPart(line) ? undefined : partError(toPart(line)))}
    >
      {(line, change, index) => (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_10rem_6rem_6rem]">
          <div className="col-span-2 sm:col-span-1">
            <TextField
              id={`del-${index}`}
              label="Naziv"
              value={line.name}
              onChange={(name) => change({ name })}
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <TextField
              id={`del-${index}-sifra`}
              label="Šifra"
              value={line.code}
              onChange={(code) => change({ code })}
            />
          </div>
          <TextField
            id={`del-${index}-kolicina`}
            label="Količina"
            inputMode="decimal"
            value={line.quantity}
            onChange={(quantity) => change({ quantity })}
          />
          <TextField
            id={`del-${index}-enota`}
            label="Enota"
            suggestions={["kos", "l", "kpl", "m"]}
            value={line.unit}
            onChange={(unit) => change({ unit })}
          />
        </div>
      )}
    </Lines>
  );
}

export function LabourLines(props: {
  lines: LabourForm[];
  error?: string;
  onChange(lines: LabourForm[]): void;
}) {
  return (
    <Lines
      {...props}
      title="Ure dela"
      add="Dodaj delo"
      empty={EMPTY_LABOUR}
      problem={(line) => (isEmptyLabour(line) ? undefined : labourError(toLabour(line)))}
    >
      {(line, change, index) => (
        <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
          <TextField
            id={`delo-${index}`}
            label="Opis"
            value={line.description}
            onChange={(description) => change({ description })}
          />
          <TextField
            id={`delo-${index}-ure`}
            label="Ure"
            inputMode="decimal"
            value={line.hours}
            onChange={(hours) => change({ hours })}
          />
        </div>
      )}
    </Lines>
  );
}
