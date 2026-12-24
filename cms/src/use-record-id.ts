import { useState } from "react";
import { useNavigate, useParams } from "react-router";

/** The last part of the address of a record that is not saved yet, e.g. /novice/nova. */
export const NEW_ID = "nova";

/**
 * Which record an edit page shows. After a new record is first saved the address changes to
 * its ID while the form stays open; `isNew` stays true so that the form isn't loaded again.
 */
export function useRecordId(base: string) {
  const id = useParams().id ?? NEW_ID;
  const navigate = useNavigate();
  const [createdId, setCreatedId] = useState<string | null>(null);
  return {
    id,
    isNew: id === NEW_ID || id === createdId,
    onCreated(newId: string) {
      setCreatedId(newId);
      // After the form has noted that everything is saved.
      setTimeout(() => void navigate(`${base}/${newId}`, { replace: true }));
    },
  };
}
