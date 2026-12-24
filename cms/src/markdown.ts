import type { AnyExtension } from "@tiptap/core";
import { Paragraph } from "@tiptap/extension-paragraph";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";

// Texts are stored as Markdown; the website renders it with markdown-it
// (web/app/lib/markdown.server.ts). Only what the website styles is offered here.

/**
 * Tiptap escapes *, _ and [ inside a line, but not what makes a line a list or a heading. A
 * paragraph "1. januarja je zaprto" would turn into a numbered list on the website.
 */
export function escapeLineStarts(markdown: string): string {
  return markdown
    .replace(/^(\s*\d{1,9})([.)])(?=\s|$)/gm, "$1\\$2")
    .replace(/^(\s*)([-+]|#{1,6})(?=\s|$)/gm, "$1\\$2")
    .replace(/^(\s*)(={2,}|-{2,})(?=\s*$)/gm, "$1\\$2");
}

/** Empty paragraphs at the end (the editor adds one after a list) are not part of the text. */
export function trimEnd(markdown: string): string {
  return markdown.replace(/(?:\s|&nbsp;)+$/, "");
}

const SafeParagraph = Paragraph.extend({
  renderMarkdown(node, helpers, context) {
    return escapeLineStarts(this.parent?.(node, helpers, context) ?? "");
  },
});

export const editorExtensions: AnyExtension[] = [
  StarterKit.configure({
    paragraph: false,
    heading: { levels: [2, 3] },
    link: { openOnClick: false, defaultProtocol: "https", protocols: ["mailto", "tel"] },
    blockquote: false,
    code: false,
    codeBlock: false,
    horizontalRule: false,
    strike: false,
    underline: false,
  }),
  SafeParagraph,
  Markdown,
];
