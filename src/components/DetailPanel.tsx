import { commonsUrl, sealData, sealIndex } from "../lib/data";
import { charCodeLabel, codePointHex, codePointLabel, findToken } from "../lib/engine";
import {
  SOURCE_INFO,
  SOURCE_ORDER,
  STATUS_INFO,
  TIER_INFO,
  formatRadical,
  truncateMiddle,
} from "../lib/labels";
import type {
  CandidateResolution,
  ResolutionResult,
  ResolvedCell,
  ResolvedIdentity,
  ResolvedToken,
  ZdicProvenance,
} from "../lib/types";
import { SealGlyph } from "./SealGlyph";

interface DetailPanelProps {
  result: ResolutionResult;
  cell: ResolvedCell | null;
  showProvisional: boolean;
}

interface IdentityCardProps {
  identity: ResolvedIdentity;
  showProvisional: boolean;
  tag?: string;
  tagTone?: "primary" | "alternative" | "sibling";
  extraNote?: string;
}

function formatScore(value: number): string {
  return Number.isFinite(value) ? value.toFixed(3) : "—";
}

function cczStatusNote(status: string): string {
  switch (status) {
    case "approved":
      return "Manually approved trace in the Kaiyuan dataset.";
    case "aligned":
      return "Automatically aligned trace to the CCZ scan; not manually approved.";
    case "manual":
      return "Manually entered trace, but not in Kaiyuan’s approved list.";
    default:
      return "Trace recorded in the Kaiyuan dataset.";
  }
}

function zdicFormLabel(form: ZdicProvenance["form"]): string {
  switch (form) {
    case "guwen":
      return "古文 · Shuowen ancient form";
    case "zhouwen":
      return "籀文 · Shuowen Zhou script form";
    default:
      return "部次 · regular Shuowen seal form";
  }
}

/**
 * Provenance for the unverified 漢典 gap-fill tier. Kept visually and
 * structurally separate from the Kaiyuan CCZ trace: it is CC0 mirror data,
 * not a scholarly witness or a reviewed glyph.
 */
function ZdicProvenanceBox({
  identity,
  zdic,
}: {
  identity: ResolvedIdentity;
  zdic: ZdicProvenance;
}) {
  const shared = zdic.sharedWith ?? [];
  const mirrorUrl = `https://github.com/${zdic.sourceId}/blob/${sealData.meta.pinned.hanzi_glyphs_svg}/glyphs/seal/${identity.hex}.svg`;
  return (
    <>
      <p className="provenance-line">
        <strong>漢典小篆 · unverified gap fill.</strong> From 漢典’s (zdic.net) 書法 · 小篆
        layer via the <code>{zdic.sourceId}</code> mirror. Bundled only because no LXGW or Kaiyuan
        glyph exists for this code point; it is not a reviewed witness.
      </p>
      <dl className="provenance-list">
        <div>
          <dt>Source</dt>
          <dd>
            <code>{zdic.sourceId}</code> · 漢典 image <code>{zdic.sourceImageId}</code>
          </dd>
        </div>
        <div>
          <dt>Form</dt>
          <dd>
            {zdicFormLabel(zdic.form)} · <span className="muted">{zdic.book}</span>
          </dd>
        </div>
        <div>
          <dt>Licence</dt>
          <dd>
            CC0 1.0 Public Domain Dedication{" "}
            <span className="muted">
              (漢典 書法 works; third-party rights are not implied)
            </span>
          </dd>
        </div>
        <div>
          <dt>Captured</dt>
          <dd>
            {zdic.capturedAt} · <span className="muted">{zdic.modification}</span>
          </dd>
        </div>
        {shared.length > 0 && (
          <div>
            <dt>Shared image</dt>
            <dd>
              漢典 indexes the same image for{" "}
              {shared.map((cp, index) => {
                const other = sealIndex.identityByCp.get(cp);
                const hex = codePointHex(cp);
                const otherTier = sealIndex.glyphs.glyphs[hex]?.tier ?? "none";
                return (
                  <span key={cp}>
                    {other ? `${other.modern} ` : ""}
                    <span className="zdic-mono">U+{hex}</span>{" "}
                    <span className="muted">({TIER_INFO[otherTier].label})</span>
                    {index < shared.length - 1 ? "; " : ""}
                  </span>
                );
              })}
            </dd>
          </div>
        )}
        <div>
          <dt>SVG sha256</dt>
          <dd className="zdic-hash">{zdic.sha256}</dd>
        </div>
        <div>
          <dt>Original sha256</dt>
          <dd className="zdic-hash">{zdic.sourceSha256}</dd>
        </div>
      </dl>
      <div className="zdic-links">
        <a className="text-link" href={zdic.pageUrl} target="_blank" rel="noreferrer">
          漢典 page ↗
        </a>
        <a className="text-link" href={zdic.sourceUrl} target="_blank" rel="noreferrer">
          漢典 image ↗
        </a>
        <a className="text-link" href={mirrorUrl} target="_blank" rel="noreferrer">
          Mirror SVG @ {sealData.meta.pinned.hanzi_glyphs_svg.slice(0, 7)} ↗
        </a>
      </div>
      <p className="provenance-line zdic-footnote">
        “Original” is the 漢典 image before the mirror removed near-white watermark elements; the SVG
        hash is the cleaned file converted into the bundled <code>Seal Atlas Zdic</code> font.
      </p>
    </>
  );
}

function IdentityCard({
  identity,
  showProvisional,
  tag,
  tagTone = "primary",
  extraNote,
}: IdentityCardProps) {
  const glyph = identity.glyph;
  const tier = glyph.tier;
  const ccz = glyph.ccz;
  const zdic = glyph.zdic;
  const radical = formatRadical(identity.rad);
  const cczUrl = commonsUrl(identity);

  return (
    <article className={`identity-card identity-card--${tagTone} identity-card--tier-${tier}`}>
      <div className="identity-card__top">
        <div className="identity-card__glyph">
          <SealGlyph identity={identity} size="xl" showProvisional={showProvisional} />
        </div>
        <div className="identity-card__summary">
          {tag && <div className={`identity-tag identity-tag--${tagTone}`}>{tag}</div>}
          <div className="identity-code">
            <span className="identity-code__cp">{identity.code}</span>
            <span className="identity-code__char">{identity.char}</span>
          </div>
          <div className="identity-modern">
            Modern referent <strong>{identity.modern}</strong>
          </div>
          <div className="identity-radical">
            {radical ? `Radical ${radical.number} · ${radical.code}` : "Radical not recorded"}
          </div>
          <div className={`tier-chip tier-chip--${tier}`}>
            <span className="tier-chip__dot" aria-hidden="true" />
            {TIER_INFO[tier].label}
          </div>
        </div>
      </div>

      <p className="tier-description">{TIER_INFO[tier].description}</p>
      {extraNote && <p className="identity-extra">{extraNote}</p>}

      <div className="identity-subhead">
        Glyph witness <span className="muted">bundled webfont data</span>
      </div>
      <div className="provenance-box">
        {tier === "none" && (
          <p className="provenance-empty">
            No glyph asset at the pinned sources (LXGW, Kaiyuan, or 漢典). The historical identity
            is still attested; only its drawing is missing.
          </p>
        )}
        {tier === "lxgw" && (
          <p className="provenance-line">
            <strong>LXGW Seal</strong> (early release) covers this code point and supplies the
            preferred reviewed glyph.
          </p>
        )}
        {tier === "zdic" && zdic && <ZdicProvenanceBox identity={identity} zdic={zdic} />}
        {ccz && (
          <>
            <dl className="provenance-list">
              <div>
                <dt>CCZ trace</dt>
                <dd>
                  <span className={`ccz-status ccz-status--${ccz.status}`}>{ccz.status}</span>{" "}
                  <span className="muted">{cczStatusNote(ccz.status)}</span>
                </dd>
              </div>
              <div>
                <dt>Record</dt>
                <dd>
                  {ccz.seq} · {ccz.kind}
                </dd>
              </div>
              <div>
                <dt>Locator</dt>
                <dd>
                  {ccz.juan} · p. {ccz.page}, {ccz.side}
                </dd>
              </div>
              <div>
                <dt>Metrics</dt>
                <dd>
                  alignment {formatScore(ccz.score)} · similarity {formatScore(ccz.sim)}
                </dd>
              </div>
            </dl>
            {cczUrl && (
              <a className="text-link" href={cczUrl} target="_blank" rel="noreferrer">
                CCZ scan on Wikimedia Commons ↗
              </a>
            )}
          </>
        )}
      </div>

      <div className="identity-subhead">
        Source witnesses <span className="muted">Unicode SealSources.txt</span>
      </div>
      <div className="witness-grid">
        {SOURCE_ORDER.map((key) => {
          const code = identity.sources[key];
          const info = SOURCE_INFO[key];
          return (
            <div
              key={key}
              className={`witness${code ? "" : " witness--absent"}`}
              title={`${info.chinese} · ${info.edition}. ${info.note}`}
            >
              <span className="witness__key">{info.short}</span>
              <span className="witness__code">{code ?? "—"}</span>
            </div>
          );
        })}
      </div>

      {identity.note && (
        <p className="identity-note">
          <strong>Editorial note.</strong> {identity.note}
        </p>
      )}
    </article>
  );
}

function CandidateRow({
  candidate,
  token,
}: {
  candidate: CandidateResolution;
  token: ResolvedToken;
}) {
  const isPhrase = token.cells.length > 1;
  const hasVariantOnly = candidate.chars.some((ch) => ch.variantOnly);
  const attestedCount = candidate.chars.filter((ch) => ch.identityCps.length > 0).length;
  const partlyAttested = candidate.matches && attestedCount < candidate.chars.length;
  return (
    <li
      className={`candidate${candidate.isDefault ? " candidate--default" : ""}${
        candidate.matches ? "" : " candidate--unmatched"
      }`}
    >
      <div className="candidate__head">
        <span className={`candidate__rank${candidate.isDefault ? " candidate__rank--default" : ""}`}>
          {candidate.isDefault ? "DEFAULT" : "ALT"}
        </span>
        <span className="candidate__chain">
          <span className="candidate__trad">{candidate.trad}</span>
          {candidate.transcription !== candidate.trad && (
            <>
              <span className="candidate__arrow">→</span>
              <span className="candidate__trans">{candidate.transcription}</span>
            </>
          )}
        </span>
      </div>
      <div className="candidate__codes">
        {candidate.chars
          .map((ch, index) => {
            const label = isPhrase ? `${token.cells[index]?.input ?? ""} ` : "";
            if (ch.identityCps.length === 0) return `${label}no attested form`;
            const codes = ch.identityCps.map(codePointLabel).join(" ");
            if (ch.variantApplied) {
              return `${label}${ch.trad} ${charCodeLabel(ch.trad)} → ${ch.transcription} ${charCodeLabel(
                ch.transcription,
              )} → ${codes}`;
            }
            return `${label}${codes}`;
          })
          .join(" · ")}
      </div>
      <div className="candidate__tags">
        {hasVariantOnly && <span className="mini-tag mini-tag--variant">variant transcription</span>}
        {!candidate.matches && <span className="mini-tag mini-tag--missing">unattested</span>}
        {partlyAttested && <span className="mini-tag mini-tag--partial">partly attested</span>}
        {candidate.matches && !hasVariantOnly && !partlyAttested && (
          <span className="mini-tag mini-tag--ok">attested</span>
        )}
      </div>
    </li>
  );
}

export function DetailPanel({ result, cell, showProvisional }: DetailPanelProps) {
  const token = cell ? findToken(result, cell.tokenId) : undefined;

  if (!cell || !token) {
    return (
      <aside className="detail-panel" aria-label="Character detail">
        <div className="detail-panel__title">
          <span className="eyebrow">Inspector</span>
          <h2>Character detail</h2>
        </div>
        <div className="detail-empty">
          <div className="detail-empty__mark" aria-hidden="true">
            篆
          </div>
          <p>
            Enter Chinese text to resolve Seal characters, then select any glyph in the strip to
            inspect its historical identity, witnesses, and alternatives.
          </p>
        </div>
      </aside>
    );
  }

  const primary = cell.identities[0] ?? null;
  const totalCodePoints = Array.from(result.normalized).length;
  const absolutePosition = token.start + cell.index + 1;
  const multiIdentity = cell.identities.length > 1;

  const chainSteps: string[] = [cell.originalInput];
  if (cell.trad !== cell.originalInput && cell.trad !== cell.transcription) {
    chainSteps.push(cell.trad);
  }
  if (cell.transcription !== cell.originalInput && cell.transcription !== cell.trad) {
    chainSteps.push(cell.transcription);
  }
  const stepClass = (step: string, index: number): string => {
    if (index === 0) return "detail-chars__input";
    if (step === cell.transcription && cell.transcription !== cell.trad) {
      return "detail-chars__trans";
    }
    return "detail-chars__trad";
  };

  let sourceNote: string;
  if (token.phrase) {
    sourceNote = `Longest phrase match in OpenCC STPhrases: “${truncateMiddle(token.phrase, 24)}”.`;
  } else if (token.source === "stChars") {
    sourceNote = "Matched character entry in OpenCC STCharacters.";
  } else {
    sourceNote = "No Simplified→Traditional dictionary entry; the input character is used directly.";
  }

  return (
    <aside className="detail-panel" aria-label="Character detail">
      <div className="detail-panel__title">
        <span className="eyebrow">Inspector</span>
        <h2>Character detail</h2>
      </div>

      <div className={`detail-hero detail-hero--${token.status}`}>
        <div className="detail-hero__glyph">
          {primary ? (
            <SealGlyph identity={primary} size="hero" showProvisional={showProvisional} />
          ) : (
            <span className="detail-hero__placeholder" aria-hidden="true">
              {token.status === "missing" ? "缺" : "?"}
            </span>
          )}
        </div>
        <div className="detail-hero__meta">
          <div className="detail-position">
            Code point {absolutePosition} / {totalCodePoints}
            {token.phrase ? " · phrase match" : ""}
          </div>
          <div className="detail-chars" aria-label="Input to transcription">
            {chainSteps.map((step, index) => (
              <span key={`${step}-${index}`} className="detail-chars__step">
                {index > 0 && (
                  <span className="detail-chars__arrow" aria-hidden="true">
                    →
                  </span>
                )}
                <span
                  className={stepClass(step, index)}
                  title={`${step} ${charCodeLabel(step)}`}
                >
                  {step}
                </span>
              </span>
            ))}
          </div>
          <div className="detail-hero__chips">
            <span className={`status-chip status-chip--${token.status}`}>
              <span className="status-chip__dot" aria-hidden="true" />
              {STATUS_INFO[token.status].label}
            </span>
            {primary && <span className="code-chip">{primary.code}</span>}
          </div>
        </div>
      </div>

      {cell.originalInput !== cell.input && (
        <p className="detail-footnote">
          Compatibility ideograph <strong>{cell.originalInput}</strong> is normalized to{" "}
          <strong>{cell.input}</strong> for lookup; the original character stays in the display.
        </p>
      )}
      {token.phrase && (
        <p className="detail-footnote">
          Phrase <strong>{token.phrase}</strong> was matched before single-character lookup, so its
          readings are resolved together.
        </p>
      )}
      <p className="detail-status-description">{STATUS_INFO[token.status].description}</p>

      {token.reasons.length > 0 && (
        <div className={`reason-box reason-box--${token.status}`}>
          <div className="reason-box__title">
            {token.status === "context"
              ? "Why this needs context"
              : token.status === "variant"
                ? "Why this is flagged"
                : "Why this is missing"}
          </div>
          <ul>
            {token.reasons.map((reason, index) => (
              <li key={index}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      <section className="panel-section">
        <h3 className="section-title">Resolution path</h3>
        <p className="section-note">{sourceNote}</p>
        <ol className="candidate-list">
          {token.candidates.map((candidate, index) => (
            <CandidateRow key={index} candidate={candidate} token={token} />
          ))}
        </ol>
        <p className="section-note section-note--small">
          Deterministic chain: STPhrases → STCharacters → SealVariants → reverse SealCharacters
          (with @reverse-prefer). The first candidate is the default; alternatives are never
          merged silently.
        </p>
      </section>

      <section className="panel-section">
        <h3 className="section-title">
          {multiIdentity ? "Historical identities" : "Historical identity"}
          {cell.identities.length > 0 && (
            <span className="section-count">{cell.identities.length}</span>
          )}
        </h3>
        <p className="section-note">
          Witness codes: THX 藤花榭本 · CCZ 陳昌治本 · QJZ 祁寯藻本《繫傳》 · DYC 段玉裁《説文解字注》.
        </p>

        {cell.identities.length === 0 && (
          <div className="empty-note">
            <strong>No attested identity for the default reading “{cell.trad}”.</strong>{" "}
            {cell.alternatives.length > 0
              ? "The default candidate is unattested; alternative readings below do resolve."
              : "Neither the default reading nor any alternative resolves to a Seal identity. No form is invented."}
          </div>
        )}

        {cell.identities.map((identity, index) => (
          <IdentityCard
            key={identity.cp}
            identity={identity}
            showProvisional={showProvisional}
            tag={
              multiIdentity
                ? index === 0
                  ? "Preferred for this transcription"
                  : "Also read as this transcription"
                : "Resolved identity"
            }
            tagTone={index === 0 ? "primary" : "sibling"}
            extraNote={
              index === 0 && cell.variantOnly
                ? `Reached through a variant transcription: ${cell.trad} (${charCodeLabel(
                    cell.trad,
                  )}) → ${cell.transcription} (${charCodeLabel(
                    cell.transcription,
                  )}). The historical identity’s modern referent is a variant form.`
                : undefined
            }
          />
        ))}
      </section>

      {cell.alternatives.length > 0 && (
        <section className="panel-section">
          <h3 className="section-title">
            Alternative readings
            <span className="section-count">{cell.alternatives.length}</span>
          </h3>
          <p className="section-note">
            Other OpenCC Traditional candidates for this position. They are listed for inspection
            and are not used for the primary strip.
          </p>
          {cell.alternatives.map((alt) => {
            const chain =
              alt.trad === alt.transcription
                ? alt.trad
                : `${alt.trad} → ${alt.transcription}`;
            return (
              <IdentityCard
                key={`${alt.candidateIndex}:${alt.identity.cp}`}
                identity={alt.identity}
                showProvisional={showProvisional}
                tag={`Alternative · ${chain}`}
                tagTone="alternative"
                extraNote={`From ${
                  alt.source === "stPhrases" ? "the phrase candidate" : "the character candidate"
                } “${alt.trad}”${
                  alt.trad !== alt.transcription ? ` (transcribed as “${alt.transcription}”)` : ""
                }.`}
              />
            );
          })}
        </section>
      )}
    </aside>
  );
}
