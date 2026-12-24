import { useEffect, useRef } from "react";

import { dangerButton, secondaryButton } from "./ui";

/** A question before something that can't be undone. Escape means "cancel". */
export function ConfirmDialog(props: {
  title: string;
  text: string;
  confirm: string;
  cancel: string;
  onConfirm(): void;
  onCancel(): void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-naslov"
      onCancel={(event) => {
        event.preventDefault();
        props.onCancel();
      }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl p-6 text-ink backdrop:bg-black/60"
    >
      <h2 id="dialog-naslov" className="text-xl font-bold">
        {props.title}
      </h2>
      <p className="mt-3">{props.text}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={props.onCancel} className={secondaryButton}>
          {props.cancel}
        </button>
        <button type="button" onClick={props.onConfirm} className={dangerButton}>
          {props.confirm}
        </button>
      </div>
    </dialog>
  );
}
