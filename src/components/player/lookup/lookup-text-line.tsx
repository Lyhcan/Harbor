import type { CSSProperties, RefObject } from "react";
import type { LookupHit } from "./use-subtitle-lookup";

export function LookupTextLine({
  index,
  text,
  hit,
  markRef,
  visible = true,
  entryId,
  highlightBg = "color-mix(in srgb, var(--color-accent) 42%, transparent)",
  inlineStyle,
  inlineClassName,
}: {
  index: number;
  text: string;
  hit: LookupHit | null;
  markRef: RefObject<HTMLSpanElement | null>;
  visible?: boolean;
  entryId?: string;
  highlightBg?: string;
  inlineStyle?: CSSProperties;
  inlineClassName?: string;
}) {
  const content =
    !hit || hit.line !== index ? (
      <span data-hb-line={index} data-hb-off={0} data-hb-history-entry={entryId}>
        {text}
      </span>
    ) : (
      (() => {
        const a = hit.start;
        const b = Math.min(text.length, hit.start + hit.length);
        return (
          <>
            {a > 0 && (
              <span data-hb-line={index} data-hb-off={0} data-hb-history-entry={entryId}>
                {text.slice(0, a)}
              </span>
            )}
            <span
              ref={markRef}
              data-hb-line={index}
              data-hb-off={a}
              data-hb-history-entry={entryId}
              style={{
                borderRadius: "3px",
                ...(visible ? { background: highlightBg } : {}),
              }}
            >
              {text.slice(a, b)}
            </span>
            {b < text.length && (
              <span data-hb-line={index} data-hb-off={b} data-hb-history-entry={entryId}>
                {text.slice(b)}
              </span>
            )}
          </>
        );
      })()
    );

  if (inlineStyle || inlineClassName) {
    return (
      <div>
        <span className={inlineClassName} style={inlineStyle}>
          {content}
        </span>
      </div>
    );
  }

  return <div>{content}</div>;
}
