import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { type ReactNode, useState } from "react";

import { editorExtensions, trimEnd } from "../markdown";
import { FieldError, inputClass, primaryButton, secondaryButton } from "./ui";

/** "primer.si" → "https://primer.si"; e-mail addresses become mailto links. */
function toHref(text: string): string {
  const value = text.trim();
  if (!value || /^(https?:|mailto:|tel:|\/)/i.test(value)) return value;
  return /^[^\s/]+@[^\s/]+$/.test(value) ? `mailto:${value}` : `https://${value}`;
}

/** Rich-text field; reads and writes Markdown. `value` is only the starting text. */
export default function RichText({
  id,
  label,
  value,
  onChange,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange(markdown: string): void;
  error?: string;
}) {
  const [link, setLink] = useState<string | null>(null);
  const editor = useEditor({
    extensions: editorExtensions,
    content: value,
    contentType: "markdown",
    // Typing "1. januarja" must stay a sentence: lists are made only with the buttons.
    enableInputRules: false,
    enablePasteRules: false,
    onUpdate: ({ editor }) => onChange(trimEnd(editor.getMarkdown())),
    editorProps: {
      attributes: {
        id,
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": `${id}-label`,
        "aria-invalid": error ? "true" : "false",
      },
    },
  });
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      h2: editor.isActive("heading", { level: 2 }),
      h3: editor.isActive("heading", { level: 3 }),
      bullets: editor.isActive("bulletList"),
      numbers: editor.isActive("orderedList"),
      link: editor.isActive("link"),
      canLink: editor.isActive("link") || !editor.state.selection.empty,
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();

  function saveLink() {
    const href = toHref(link ?? "");
    if (href) chain().extendMarkRange("link").setLink({ href }).run();
    else chain().extendMarkRange("link").unsetLink().run();
    setLink(null);
  }

  return (
    <div>
      <p id={`${id}-label`} className="font-medium">
        {label}
      </p>
      <div
        className={`mt-1 rounded-lg border bg-white focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink ${error ? "border-2 border-danger" : "border-[#8a8a8a]"}`}
      >
        <div
          role="toolbar"
          aria-label="Oblikovanje besedila"
          className="flex flex-wrap gap-1 border-b border-line p-1.5"
        >
          <Tool label="Krepko" active={active.bold} onClick={() => chain().toggleBold().run()}>
            <strong>K</strong>
          </Tool>
          <Tool label="Ležeče" active={active.italic} onClick={() => chain().toggleItalic().run()}>
            <em>L</em>
          </Tool>
          <Tool
            label="Naslov"
            active={active.h2}
            onClick={() => chain().toggleHeading({ level: 2 }).run()}
          >
            Naslov
          </Tool>
          <Tool
            label="Podnaslov"
            active={active.h3}
            onClick={() => chain().toggleHeading({ level: 3 }).run()}
          >
            Podnaslov
          </Tool>
          <Tool
            label="Seznam s pikami"
            active={active.bullets}
            onClick={() => chain().toggleBulletList().run()}
          >
            • Seznam
          </Tool>
          <Tool
            label="Oštevilčen seznam"
            active={active.numbers}
            onClick={() => chain().toggleOrderedList().run()}
          >
            1. Seznam
          </Tool>
          <Tool
            label="Povezava (najprej označite besedilo)"
            active={active.link}
            disabled={!active.canLink}
            onClick={() => setLink(String(editor.getAttributes("link").href ?? ""))}
          >
            Povezava
          </Tool>
          <Tool label="Razveljavi" disabled={!active.canUndo} onClick={() => chain().undo().run()}>
            ↶
          </Tool>
          <Tool label="Uveljavi" disabled={!active.canRedo} onClick={() => chain().redo().run()}>
            ↷
          </Tool>
        </div>
        {link !== null ? (
          // Not a <form>: this is already inside the page's form.
          <div className="flex flex-wrap items-end gap-2 border-b border-line bg-ground p-3">
            <label className="min-w-56 flex-1 font-medium">
              Naslov povezave (prazno odstrani povezavo)
              <input
                autoFocus
                value={link}
                onChange={(event) => setLink(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    saveLink();
                  } else if (event.key === "Escape") setLink(null);
                }}
                placeholder="https://"
                className={inputClass}
              />
            </label>
            <button type="button" onClick={saveLink} className={primaryButton}>
              Potrdi
            </button>
            <button type="button" onClick={() => setLink(null)} className={secondaryButton}>
              Prekliči
            </button>
          </div>
        ) : null}
        <EditorContent editor={editor} className="rich-text" />
      </div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

function Tool({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick(): void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className="min-h-11 min-w-11 cursor-pointer rounded-md px-3 hover:bg-ground disabled:cursor-default disabled:opacity-40 aria-pressed:bg-brand aria-pressed:text-white"
    >
      {children}
    </button>
  );
}
