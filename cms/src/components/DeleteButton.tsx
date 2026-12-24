import { useState } from "react";
import { Navigate } from "react-router";

import { useAuth } from "../auth";
import { saveErrorMessage } from "../use-content-form";
import { ConfirmDialog } from "./ConfirmDialog";
import { dangerButton } from "./ui";

/** Deletes a record after a confirmation, then goes to `to`. Shown to admins only (rules). */
export function DeleteButton(props: {
  label: string;
  title: string;
  text: string;
  to: string;
  onDelete(): Promise<void>;
}) {
  const { session } = useAuth();
  const [asking, setAsking] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setAsking(false);
    setError("");
    try {
      await props.onDelete();
      setDeleted(true);
    } catch (caught) {
      console.error(caught);
      setError(saveErrorMessage(caught));
    }
  }

  if (session.state !== "signedIn" || !session.roles.includes("admin")) return null;
  if (deleted) return <Navigate to={props.to} replace />;
  return (
    <div className="mt-5">
      <button type="button" onClick={() => setAsking(true)} className={dangerButton}>
        {props.label}
      </button>
      {error ? (
        <p role="alert" className="mt-2 text-danger">
          {error}
        </p>
      ) : null}
      {asking ? (
        <ConfirmDialog
          title={props.title}
          text={props.text}
          confirm="Trajno izbriši"
          cancel="Prekliči"
          onConfirm={() => void remove()}
          onCancel={() => setAsking(false)}
        />
      ) : null}
    </div>
  );
}
