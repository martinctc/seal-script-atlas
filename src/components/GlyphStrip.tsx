import { STATUS_INFO, TIER_INFO, truncateMiddle } from "../lib/labels";
import type { ResolutionResult, ResolvedToken } from "../lib/types";
import { SealGlyph } from "./SealGlyph";

interface GlyphStripProps {
  result: ResolutionResult;
  selectedKey: string | null;
  onSelect: (key: string) => void;
  showProvisional: boolean;
}

function readingLabel(originalInput: string, transcription: string): string {
  return originalInput === transcription
    ? transcription
    : `${originalInput}→${transcription}`;
}

export function GlyphStrip({
  result,
  selectedKey,
  onSelect,
  showProvisional,
}: GlyphStripProps) {
  return (
    <div className="strip-wrap">
      <div className="glyph-strip" role="group" aria-label="Small Seal output">
        {result.tokens.map((token) => {
          if (token.kind === "newline") {
            return <span key={token.id} className="strip-break" aria-hidden="true" />;
          }
          if (token.kind === "passthrough") {
            return (
              <span
                key={token.id}
                className={`strip-passthrough${
                  /\s/.test(token.input) ? " strip-passthrough--space" : ""
                }`}
                title="Passed through unchanged"
              >
                {token.input === " " ? "\u00A0" : token.input}
              </span>
            );
          }
          return <TokenCells key={token.id} token={token} selectedKey={selectedKey} onSelect={onSelect} showProvisional={showProvisional} />;
        })}
      </div>

      {result.tokens.length > 0 && (
        <div className="strip-reading" aria-label="Reading used for the strip">
          <span className="strip-reading__label">Reading</span>
          <span className="strip-reading__text">{result.transcriptionText || "—"}</span>
        </div>
      )}
    </div>
  );
}

function TokenCells({
  token,
  selectedKey,
  onSelect,
  showProvisional,
}: {
  token: ResolvedToken;
  selectedKey: string | null;
  onSelect: (key: string) => void;
  showProvisional: boolean;
}) {
  return (
    <>
      {token.cells.map((cell) => {
        const primary = cell.identities[0] ?? null;
        const isSelected = selectedKey === cell.key;
        const tier = primary?.glyph.tier ?? null;
        const status = token.status;
        const classes = [
          "strip-tile",
          `strip-tile--${status}`,
          primary ? `strip-tile--tier-${tier}` : "strip-tile--no-primary",
          primary && tier === "provisional" ? "strip-tile--provisional" : "",
          primary && tier === "zdic" ? "strip-tile--zdic" : "",
          cell.variantOnly ? "strip-tile--variant-only" : "",
          isSelected ? "is-selected" : "",
        ]
          .filter(Boolean)
          .join(" ");

        const chain = `${cell.originalInput} → ${cell.trad}${
          cell.transcription !== cell.trad ? ` → ${cell.transcription}` : ""
        }`;
        const titleParts = [chain, STATUS_INFO[status].label];
        if (primary) {
          titleParts.push(primary.code, TIER_INFO[primary.glyph.tier].label);
        } else if (status === "missing") {
          titleParts.push("no attested Seal form");
        } else {
          titleParts.push("default reading unattested; see alternatives");
        }
        if (token.phrase) titleParts.push(`phrase: ${truncateMiddle(token.phrase, 18)}`);

        return (
          <button
            key={cell.key}
            type="button"
            className={classes}
            onClick={() => onSelect(cell.key)}
            aria-pressed={isSelected}
            title={titleParts.join(" · ")}
          >
            <span className="strip-tile__glyph">
              {primary ? (
                <SealGlyph identity={primary} size="lg" showProvisional={showProvisional} />
              ) : (
                <span className="strip-placeholder" aria-hidden="true">
                  {status === "missing" ? "缺" : "?"}
                </span>
              )}
              {status === "context" && (
                <span className="tile-badge tile-badge--context" aria-hidden="true">
                  !
                </span>
              )}
              {primary && tier === "provisional" && showProvisional && (
                <span className="tile-badge tile-badge--prov" aria-hidden="true">
                  P
                </span>
              )}
              {primary && tier === "zdic" && showProvisional && (
                <span className="tile-badge tile-badge--zdic" aria-hidden="true">
                  Z
                </span>
              )}
            </span>
            <span className="strip-tile__reading">
              {readingLabel(cell.originalInput, cell.transcription)}
            </span>
            <span className="strip-tile__dots" aria-hidden="true">
              <span className={`dot dot--status-${status}`} />
              {primary && <span className={`dot dot--tier-${tier}`} />}
            </span>
            <span className="sr-only">
              {STATUS_INFO[status].label}
              {primary
                ? `, ${primary.code}, ${TIER_INFO[primary.glyph.tier].label}`
                : ", no primary glyph"}
            </span>
          </button>
        );
      })}
    </>
  );
}
