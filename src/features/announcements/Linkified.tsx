import { linkify } from "./logic";

/** Plain text with http(s) links. Renders React text nodes only, never raw HTML. */
export function Linkified({ text }: { text: string }) {
  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
      {linkify(text).map((t, i) =>
        t.type === "link" ? (
          <a key={i} href={t.href} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline underline-offset-2">
            {t.value}
          </a>
        ) : (
          <span key={i}>{t.value}</span>
        ),
      )}
    </p>
  );
}
