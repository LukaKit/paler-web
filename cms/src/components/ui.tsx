import type { ReactNode } from "react";
import { Link } from "react-router";

const button =
  "inline-flex min-h-12 items-center justify-center rounded-lg px-5 font-semibold cursor-pointer disabled:cursor-default disabled:opacity-60";
export const primaryButton = `${button} bg-brand text-white hover:bg-brand-dark`;
export const secondaryButton = `${button} border border-brand bg-white text-ink hover:bg-ground`;
export const dangerButton = `${button} border border-danger bg-white text-danger hover:bg-danger hover:text-white`;

export const inputClass =
  "mt-1 block min-h-12 w-full rounded-lg border border-[#8a8a8a] bg-white px-3 py-2 text-base font-normal text-ink aria-invalid:border-2 aria-invalid:border-danger";

export function PageTitle({ children, back }: { children: ReactNode; back?: [string, string] }) {
  return (
    <div className="mb-6">
      {back ? (
        <Link to={back[0]} className="inline-flex min-h-12 items-center underline">
          ← {back[1]}
        </Link>
      ) : null}
      <h1 className="text-2xl font-bold sm:text-3xl">{children}</h1>
    </div>
  );
}

export function LoadState({ state }: { state: "loading" | "error" | "missing" }) {
  if (state === "loading") {
    return (
      <p role="status" className="text-muted">
        Nalagam …
      </p>
    );
  }
  return (
    <p role="alert" className="text-danger">
      {state === "missing"
        ? "Tega zapisa ni (več)."
        : "Podatkov ni bilo mogoče naložiti. Osvežite stran in poskusite znova."}
    </p>
  );
}

export function FieldError({ id, children }: { id: string; children?: string }) {
  return children ? (
    <p id={id} className="mt-1 font-medium text-danger">
      {children}
    </p>
  ) : null;
}

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange(value: string): void;
  error?: string;
  hint?: string;
  /** Shows how many characters are left near the limit. */
  max?: number;
  /** A text area with this many rows instead of a single line. */
  rows?: number;
  type?: "text" | "email" | "tel" | "date";
  inputMode?: "numeric" | "decimal";
  /** Values offered while typing; anything else may be typed too. */
  suggestions?: string[];
}

export function TextField(props: TextFieldProps) {
  const { id, label, value, onChange, error, hint, max, rows, type = "text", suggestions } = props;
  const described = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ");
  const common = {
    id,
    value,
    className: inputClass,
    // Records of customers: the browser must not offer the staff's own details.
    autoComplete: "off",
    "aria-invalid": error ? true : undefined,
    "aria-describedby": described || undefined,
  };
  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {rows ? (
        <textarea {...common} rows={rows} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input
          {...common}
          type={type}
          inputMode={props.inputMode}
          list={suggestions ? `${id}-predlogi` : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {suggestions ? (
        <datalist id={`${id}-predlogi`}>
          {suggestions.map((suggestion) => (
            <option key={suggestion} value={suggestion} />
          ))}
        </datalist>
      ) : null}
      <FieldError id={`${id}-error`}>{error}</FieldError>
      {hint ? (
        <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {max && value.length > max * 0.8 ? (
        <p className={`mt-1 text-sm ${value.length > max ? "text-danger" : "text-muted"}`}>
          {value.length} / {max} znakov
        </p>
      ) : null}
    </div>
  );
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="space-y-5 rounded-xl border border-line bg-card p-4 sm:p-6">
      {title ? <h2 className="text-lg font-bold">{title}</h2> : null}
      {children}
    </section>
  );
}
