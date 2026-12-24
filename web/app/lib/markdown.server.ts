import MarkdownIt from "markdown-it";

// Texts come as Markdown from the staff app. Raw HTML in it is escaped, not rendered.
const markdown = new MarkdownIt({ html: false, linkify: true, breaks: false });

export function renderMarkdown(source: string): string {
  return markdown.render(source);
}
