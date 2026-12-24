import { MarkdownManager } from "@tiptap/markdown";
import { describe, expect, it } from "vitest";

import { editorExtensions, trimEnd } from "./markdown";

const manager = new MarkdownManager({ extensions: editorExtensions });
const doc = (...content: object[]) => ({ type: "doc", content });
const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });

describe("editor Markdown", () => {
  it.each([
    "1. januarja je delavnica zaprta.",
    "24. 12. 2026 delamo do 12.00",
    "- 20 % na olje",
    "+ brezplačen pregled",
    "# ni naslov",
    "---",
    "5 * 3 * 2 < 100 & ime_datoteke",
    "[ni povezava](x)",
  ])("keeps a plain paragraph plain: %s", (text) => {
    const markdown = manager.serialize(doc(paragraph(text)));
    expect(manager.parse(markdown)).toEqual(doc(paragraph(text)));
  });

  it("drops the empty paragraphs the editor leaves at the end", () => {
    const empty = { type: "paragraph" };
    expect(trimEnd(manager.serialize(doc(paragraph("Besedilo"), empty, empty)))).toBe("Besedilo");
    expect(trimEnd(manager.serialize(doc(empty)))).toBe("");
  });

  it("keeps headings, lists, bold text and links", () => {
    const markdown =
      "## Naslov\n\nTo je **krepko** in [povezava](https://primer.test).\n\n- prva\n- druga\n\n1. ena\n2. dve";
    expect(manager.serialize(manager.parse(markdown))).toBe(markdown);
  });
});
