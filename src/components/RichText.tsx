import { Fragment } from "react";

/**
 * Render the tiny inline-markup subset used by the localised copy:
 * `<strong>…</strong>` and `<code>…</code>`. Strings come only from the
 * static dictionaries in `src/lib/i18n.ts` (and static data notes), never
 * from user input.
 */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(<strong>.*?<\/strong>|<code>.*?<\/code>)/g);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("<strong>") && part.endsWith("</strong>")) {
          return <strong key={index}>{part.slice("<strong>".length, -"</strong>".length)}</strong>;
        }
        if (part.startsWith("<code>") && part.endsWith("</code>")) {
          return <code key={index}>{part.slice("<code>".length, -"</code>".length)}</code>;
        }
        return <Fragment key={index}>{part}</Fragment>;
      })}
    </>
  );
}
