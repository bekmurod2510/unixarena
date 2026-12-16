import { marked } from "marked";

/** Renders Markdown from our own challenge files. Never pass it user input. */
export default function Markdown({ text, inline = false }: { text: string; inline?: boolean }) {
  const html = inline ? marked.parseInline(text, { async: false }) : marked.parse(text, { async: false });
  return inline ? (
    <span className="prose-challenge" dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <div className="prose-challenge" dangerouslySetInnerHTML={{ __html: html }} />
  );
}
