import { useEffect } from "react";
import { charCodeLabel, codePointHex, codePointLabel, findToken, type SealIndex } from "../lib/engine";
import { ensureTierFont } from "../lib/fontStatus";
import { commonsUrl } from "../lib/links";
import {
  cczJuanLabel,
  cczKindLabel,
  cczSideLabel,
  cczStatusLabel,
  cczStatusNote,
  formatTokenReasons,
  getCopy,
  getSourceInfo,
  getStatusInfo,
  getTierInfo,
  localizeEditorialNote,
  localizeZdicBook,
  localizeZdicForm,
  localizeZdicModification,
  reasonTitleFor,
  sourceTooltip,
  type Lang,
} from "../lib/i18n";
import { SOURCE_ORDER, formatRadical, truncateMiddle } from "../lib/labels";
import type {
  CandidateResolution,
  GlyphTier,
  ResolutionResult,
  RawSealData,
  ResolvedCell,
  ResolvedIdentity,
  ResolvedToken,
  ZdicProvenance,
} from "../lib/types";
import { RichText } from "./RichText";
import { SealGlyph } from "./SealGlyph";

interface DetailPanelProps {
  result: ResolutionResult;
  cell: ResolvedCell | null;
  showProvisional: boolean;
  lang: Lang;
  sealData: RawSealData;
  sealIndex: SealIndex;
}

interface IdentityCardProps {
  identity: ResolvedIdentity;
  showProvisional: boolean;
  tag?: string;
  tagTone?: "primary" | "alternative" | "sibling";
  extraNote?: string;
  lang: Lang;
  sealData: RawSealData;
  sealIndex: SealIndex;
}

function formatScore(value: number): string {
  return Number.isFinite(value) ? value.toFixed(3) : "—";
}

/**
 * Provenance for the unverified 漢典 gap-fill tier. Kept visually and
 * structurally separate from the Kaiyuan CCZ trace: it is CC0 mirror data,
 * not a scholarly witness or a reviewed glyph.
 */
function ZdicProvenanceBox({
  identity,
  zdic,
  lang,
  sealData,
  sealIndex,
}: {
  identity: ResolvedIdentity;
  zdic: ZdicProvenance;
  lang: Lang;
  sealData: RawSealData;
  sealIndex: SealIndex;
}) {
  const copy = getCopy(lang);
  const tierInfo = getTierInfo(lang);
  const shared = zdic.sharedWith ?? [];
  const mirrorUrl = `https://github.com/${zdic.sourceId}/blob/${sealData.meta.pinned.hanzi_glyphs_svg}/glyphs/seal/${identity.hex}.svg`;
  return (
    <>
      <p className="provenance-line">
        <RichText text={copy.detail.zdic.lead(zdic.sourceId)} />
      </p>
      <dl className="provenance-list">
        <div>
          <dt>{copy.detail.zdic.source}</dt>
          <dd>
            <RichText text={copy.detail.zdic.sourceValue(zdic.sourceId, zdic.sourceImageId)} />
          </dd>
        </div>
        <div>
          <dt>{copy.detail.zdic.form}</dt>
          <dd>
            {localizeZdicForm(zdic.form, lang)} ·{" "}
            <span className="muted">{localizeZdicBook(zdic.book, lang)}</span>
          </dd>
        </div>
        <div>
          <dt>{copy.detail.zdic.licence}</dt>
          <dd>
            {copy.detail.zdic.licenceValue}{" "}
            <span className="muted">{copy.detail.zdic.licenceMuted}</span>
          </dd>
        </div>
        <div>
          <dt>{copy.detail.zdic.captured}</dt>
          <dd>
            {zdic.capturedAt} ·{" "}
            <span className="muted">{localizeZdicModification(zdic.modification, lang)}</span>
          </dd>
        </div>
        {shared.length > 0 && (
          <div>
            <dt>{copy.detail.zdic.sharedImage}</dt>
            <dd>
              {copy.detail.zdic.sharedIntro}
              {shared.map((cp, index) => {
                const other = sealIndex.identityByCp.get(cp);
                const hex = codePointHex(cp);
                const otherTier = sealIndex.glyphs.glyphs[hex]?.tier ?? "none";
                return (
                  <span key={cp}>
                    {other ? `${other.modern} ` : ""}
                    <span className="zdic-mono">U+{hex}</span>{" "}
                    <span className="muted">{copy.detail.zdic.sharedTier(tierInfo[otherTier].label)}</span>
                    {index < shared.length - 1 ? copy.detail.zdic.sharedSep : ""}
                  </span>
                );
              })}
            </dd>
          </div>
        )}
        <div>
          <dt>{copy.detail.zdic.svgSha}</dt>
          <dd className="zdic-hash">{zdic.sha256}</dd>
        </div>
        <div>
          <dt>{copy.detail.zdic.originalSha}</dt>
          <dd className="zdic-hash">{zdic.sourceSha256}</dd>
        </div>
      </dl>
      <div className="zdic-links">
        <a className="text-link" href={zdic.pageUrl} target="_blank" rel="noreferrer">
          {copy.detail.zdic.pageLink}
        </a>
        <a className="text-link" href={zdic.sourceUrl} target="_blank" rel="noreferrer">
          {copy.detail.zdic.imageLink}
        </a>
        <a className="text-link" href={mirrorUrl} target="_blank" rel="noreferrer">
          {copy.detail.zdic.mirrorLink(sealData.meta.pinned.hanzi_glyphs_svg.slice(0, 7))}
        </a>
      </div>
      <p className="provenance-line zdic-footnote">
        <RichText text={copy.detail.zdic.footnote} />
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
  lang,
  sealData,
  sealIndex,
}: IdentityCardProps) {
  const copy = getCopy(lang);
  const tierInfo = getTierInfo(lang);
  const sourceInfo = getSourceInfo(lang);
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
          <SealGlyph identity={identity} size="xl" showProvisional={showProvisional} lang={lang} />
        </div>
        <div className="identity-card__summary">
          {tag && <div className={`identity-tag identity-tag--${tagTone}`}>{tag}</div>}
          <div className="identity-code">
            <span className="identity-code__cp">{identity.code}</span>
            <span className="identity-code__char">{identity.char}</span>
          </div>
          <div className="identity-modern">
            {copy.detail.identity.modernReferent} <strong>{identity.modern}</strong>
          </div>
          <div className="identity-radical">
            {radical
              ? copy.detail.identity.radical(radical.number, radical.code)
              : copy.detail.identity.radicalMissing}
          </div>
          <div className={`tier-chip tier-chip--${tier}`}>
            <span className="tier-chip__dot" aria-hidden="true" />
            {tierInfo[tier].label}
          </div>
        </div>
      </div>

      <p className="tier-description">{tierInfo[tier].description}</p>
      {extraNote && <p className="identity-extra">{extraNote}</p>}

      <div className="identity-subhead">
        {copy.detail.identity.glyphWitness}{" "}
        <span className="muted">{copy.detail.identity.bundledData}</span>
      </div>
      <div className="provenance-box">
        {tier === "none" && <p className="provenance-empty">{copy.detail.identity.noAsset}</p>}
        {tier === "lxgw" && (
          <p className="provenance-line">
            <RichText text={copy.detail.identity.lxgw} />
          </p>
        )}
        {tier === "zdic" && zdic && (
          <ZdicProvenanceBox
            identity={identity}
            zdic={zdic}
            lang={lang}
            sealData={sealData}
            sealIndex={sealIndex}
          />
        )}
        {ccz && (
          <>
            <dl className="provenance-list">
              <div>
                <dt>{copy.detail.ccz.trace}</dt>
                <dd>
                  <span className={`ccz-status ccz-status--${ccz.status}`}>
                    {cczStatusLabel(ccz.status, lang)}
                  </span>{" "}
                  <span className="muted">{cczStatusNote(ccz.status, lang)}</span>
                </dd>
              </div>
              <div>
                <dt>{copy.detail.ccz.record}</dt>
                <dd>
                  {ccz.seq} · {cczKindLabel(ccz.kind, lang)}
                </dd>
              </div>
              <div>
                <dt>{copy.detail.ccz.locator}</dt>
                <dd>
                  {copy.detail.ccz.locatorValue(
                    cczJuanLabel(ccz.juan, lang),
                    ccz.page,
                    cczSideLabel(ccz.side, lang),
                  )}
                </dd>
              </div>
              <div>
                <dt>{copy.detail.ccz.metrics}</dt>
                <dd>{copy.detail.ccz.metricsValue(formatScore(ccz.score), formatScore(ccz.sim))}</dd>
              </div>
            </dl>
            {cczUrl && (
              <a className="text-link" href={cczUrl} target="_blank" rel="noreferrer">
                {copy.detail.ccz.commons}
              </a>
            )}
          </>
        )}
      </div>

      <div className="identity-subhead">
        {copy.detail.witnesses.title}{" "}
        <span className="muted">{copy.detail.witnesses.source}</span>
      </div>
      <div className="witness-grid">
        {SOURCE_ORDER.map((key) => {
          const code = identity.sources[key];
          const info = sourceInfo[key];
          return (
            <div
              key={key}
              className={`witness${code ? "" : " witness--absent"}`}
              title={sourceTooltip(info, lang)}
            >
              <span className="witness__key">{info.short}</span>
              <span className="witness__code">{code ?? "—"}</span>
            </div>
          );
        })}
      </div>

      {identity.note && (
        <p className="identity-note">
          <RichText text={copy.detail.identity.editorialNote(localizeEditorialNote(identity.note, lang))} />
        </p>
      )}
    </article>
  );
}

function CandidateRow({
  candidate,
  token,
  lang,
}: {
  candidate: CandidateResolution;
  token: ResolvedToken;
  lang: Lang;
}) {
  const copy = getCopy(lang);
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
        <span
          className={`candidate__rank${candidate.isDefault ? " candidate__rank--default" : ""}`}
        >
          {candidate.isDefault ? copy.detail.candidate.default : copy.detail.candidate.alt}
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
            if (ch.identityCps.length === 0) {
              return `${label}${copy.detail.candidate.noAttested}`;
            }
            const codes = ch.identityCps.map(codePointLabel).join(" ");
            if (ch.variantApplied) {
              return `${label}${ch.trad} ${charCodeLabel(ch.trad)} → ${
                ch.transcription
              } ${charCodeLabel(ch.transcription)} → ${codes}`;
            }
            return `${label}${codes}`;
          })
          .join(" · ")}
      </div>
      <div className="candidate__tags">
        {hasVariantOnly && (
          <span className="mini-tag mini-tag--variant">{copy.detail.candidate.tags.variant}</span>
        )}
        {!candidate.matches && (
          <span className="mini-tag mini-tag--missing">{copy.detail.candidate.tags.unattested}</span>
        )}
        {partlyAttested && (
          <span className="mini-tag mini-tag--partial">{copy.detail.candidate.tags.partial}</span>
        )}
        {candidate.matches && !hasVariantOnly && !partlyAttested && (
          <span className="mini-tag mini-tag--ok">{copy.detail.candidate.tags.attested}</span>
        )}
      </div>
    </li>
  );
}

export function DetailPanel({
  result,
  cell,
  showProvisional,
  lang,
  sealData,
  sealIndex,
}: DetailPanelProps) {
  const copy = getCopy(lang);
  const statusInfo = getStatusInfo(lang);
  const token = cell ? findToken(result, cell.tokenId) : undefined;

  useEffect(() => {
    if (!cell) return;
    const charsByTier = new Map<Exclude<GlyphTier, "none">, Set<string>>();
    const addIdentity = (identity: ResolvedIdentity) => {
      const tier = identity.glyph.tier;
      if (tier === "none") return;
      if ((tier === "provisional" || tier === "zdic") && !showProvisional) return;
      let chars = charsByTier.get(tier);
      if (!chars) {
        chars = new Set<string>();
        charsByTier.set(tier, chars);
      }
      chars.add(identity.char);
    };
    for (const identity of cell.identities) addIdentity(identity);
    for (const alt of cell.alternatives) addIdentity(alt.identity);
    for (const [tier, chars] of charsByTier) {
      ensureTierFont(tier, { chars });
    }
  }, [cell, showProvisional]);

  if (!cell || !token) {
    return (
      <aside className="detail-panel" aria-label={copy.detail.panelAria}>
        <div className="detail-panel__title">
          <span className="eyebrow">{copy.detail.eyebrow}</span>
          <h2>{copy.detail.title}</h2>
        </div>
        <div className="detail-empty">
          <div className="detail-empty__mark" aria-hidden="true">
            篆
          </div>
          <p>{copy.detail.empty}</p>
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
    sourceNote = copy.detail.resolutionPath.phraseSource(truncateMiddle(token.phrase, 24));
  } else if (token.source === "stChars") {
    sourceNote = copy.detail.resolutionPath.charSource;
  } else {
    sourceNote = copy.detail.resolutionPath.identitySource;
  }

  const reasons = formatTokenReasons(token, lang);

  return (
    <aside className="detail-panel" aria-label={copy.detail.panelAria}>
      <div className="detail-panel__title">
        <span className="eyebrow">{copy.detail.eyebrow}</span>
        <h2>{copy.detail.title}</h2>
      </div>

      <div className={`detail-hero detail-hero--${token.status}`}>
        <div className="detail-hero__glyph">
          {primary ? (
            <SealGlyph
              identity={primary}
              size="hero"
              showProvisional={showProvisional}
              lang={lang}
            />
          ) : (
            <span className="detail-hero__placeholder" aria-hidden="true">
              {token.status === "missing" ? copy.strip.missingPlaceholder : "?"}
            </span>
          )}
        </div>
        <div className="detail-hero__meta">
          <div className="detail-position">
            {copy.detail.position(absolutePosition, totalCodePoints, Boolean(token.phrase))}
          </div>
          <div className="detail-chars" aria-label={copy.detail.charsAria}>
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
              {statusInfo[token.status].label}
            </span>
            {primary && <span className="code-chip">{primary.code}</span>}
          </div>
        </div>
      </div>

      {cell.originalInput !== cell.input && (
        <p className="detail-footnote">
          <RichText text={copy.detail.compatNote(cell.originalInput, cell.input)} />
        </p>
      )}
      {token.phrase && (
        <p className="detail-footnote">
          <RichText text={copy.detail.phraseNote(token.phrase)} />
        </p>
      )}
      <p className="detail-status-description">{statusInfo[token.status].description}</p>

      {reasons.length > 0 && (
        <div className={`reason-box reason-box--${token.status}`}>
          <div className="reason-box__title">{reasonTitleFor(token.status, lang)}</div>
          <ul>
            {reasons.map((reason, index) => (
              <li key={index}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      <section className="panel-section">
        <h3 className="section-title">{copy.detail.resolutionPath.title}</h3>
        <p className="section-note">{sourceNote}</p>
        <ol className="candidate-list">
          {token.candidates.map((candidate, index) => (
            <CandidateRow key={index} candidate={candidate} token={token} lang={lang} />
          ))}
        </ol>
        <p className="section-note section-note--small">{copy.detail.resolutionPath.chainNote}</p>
      </section>

      <section className="panel-section">
        <h3 className="section-title">
          {multiIdentity ? copy.detail.identity.plural : copy.detail.identity.singular}
          {cell.identities.length > 0 && (
            <span className="section-count">{cell.identities.length}</span>
          )}
        </h3>
        <p className="section-note">{copy.detail.identity.witnessCodes}</p>

        {cell.identities.length === 0 && (
          <div className="empty-note">
            <RichText
              text={
                cell.alternatives.length > 0
                  ? copy.detail.identity.emptyWithAlternatives(cell.trad)
                  : copy.detail.identity.emptyNoAlternatives(cell.trad)
              }
            />
          </div>
        )}

        {cell.identities.map((identity, index) => (
          <IdentityCard
            key={identity.cp}
            identity={identity}
            showProvisional={showProvisional}
            lang={lang}
            sealData={sealData}
            sealIndex={sealIndex}
            tag={
              multiIdentity
                ? index === 0
                  ? copy.detail.identity.tagPreferred
                  : copy.detail.identity.tagSibling
                : copy.detail.identity.tagResolved
            }
            tagTone={index === 0 ? "primary" : "sibling"}
            extraNote={
              index === 0 && cell.variantOnly
                ? copy.detail.identity.variantReached(
                    cell.trad,
                    charCodeLabel(cell.trad),
                    cell.transcription,
                    charCodeLabel(cell.transcription),
                  )
                : undefined
            }
          />
        ))}
      </section>

      {cell.alternatives.length > 0 && (
        <section className="panel-section">
          <h3 className="section-title">
            {copy.detail.alternatives.title}
            <span className="section-count">{cell.alternatives.length}</span>
          </h3>
          <p className="section-note">{copy.detail.alternatives.note}</p>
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
                lang={lang}
                sealData={sealData}
                sealIndex={sealIndex}
                tag={copy.detail.alternatives.tag(chain)}
                tagTone="alternative"
                extraNote={copy.detail.alternatives.sourceNote(
                  alt.source === "stPhrases" ? "phrase" : "char",
                  alt.trad,
                  alt.trad !== alt.transcription ? alt.transcription : undefined,
                )}
              />
            );
          })}
        </section>
      )}
    </aside>
  );
}
