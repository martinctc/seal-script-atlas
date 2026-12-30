import { useEffect, useMemo, useRef, useState } from "react";
import { DetailPanel } from "./components/DetailPanel";
import { GlyphStrip } from "./components/GlyphStrip";
import { RichText } from "./components/RichText";
import { defaultCellKey, findCell, resolveText, type SealIndex } from "./lib/engine";
import { ensureTierFont, useFontStatus } from "./lib/fontStatus";
import {
  HTML_LANG,
  getCopy,
  getStatusInfo,
  getTierInfo,
  loadStoredLang,
  localizeEditorialNote,
  localizePresetHint,
  storeLang,
  type Lang,
} from "./lib/i18n";
import { STATUS_ORDER } from "./lib/labels";
import { DEFAULT_PRESET, PRESETS } from "./lib/presets";
import type { GlyphTier, RawSealData } from "./lib/types";
import { buildShareQuery, readShareState } from "./lib/urlState";

export interface AtlasData {
  sealData: RawSealData;
  sealIndex: SealIndex;
}

type CopyKind = "seal" | "reading";

const TIER_ORDER: GlyphTier[] = ["lxgw", "reviewed", "provisional", "zdic", "none"];

const LICENSE_LINKS = [
  { href: "./licenses/Unicode-LICENSE-v3.txt", key: "unicode" },
  { href: "./licenses/OpenCC-LICENSE.txt", key: "opencc" },
  { href: "./licenses/LXGWSeal-OFL.txt", key: "lxgw" },
  { href: "./licenses/Kaiyuan-OFL.txt", key: "kaiyuan" },
  { href: "./licenses/Zdic-CC0.txt", key: "zdic" },
] as const;

const ZDIC_REPO = "https://github.com/changweihua/hanzi-glyphs-svg";

async function writeClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "-1000px";
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  document.body.removeChild(area);
}

function AtlasApp({ data }: { data: AtlasData }) {
  const { sealData, sealIndex } = data;
  const [initialShare] = useState(() => readShareState());
  const [lang, setLang] = useState<Lang>(() => initialShare.lang ?? loadStoredLang());
  const [input, setInput] = useState(() => initialShare.text ?? DEFAULT_PRESET.text);
  const [selectedKey, setSelectedKey] = useState<string | null>(() => initialShare.cell);
  const [showProvisional, setShowProvisional] = useState(
    () => initialShare.showProvisional ?? true,
  );
  const [copied, setCopied] = useState<CopyKind | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const copyTimer = useRef<number | null>(null);
  const linkTimer = useRef<number | null>(null);

  const copy = getCopy(lang);
  const statusInfo = getStatusInfo(lang);
  const tierInfo = getTierInfo(lang);
  const numberLocale = lang === "zh" ? "zh-Hant" : "en-US";

  const result = useMemo(() => resolveText(sealIndex, input), [input]);
  const selectedCell = useMemo(
    () => findCell(result, selectedKey) ?? findCell(result, defaultCellKey(result)) ?? null,
    [result, selectedKey],
  );
  const fontStatus = useFontStatus();
  const failedFontTiers = TIER_ORDER.filter(
    (tier) => tier !== "none" && fontStatus[tier] === "error",
  );

  useEffect(() => {
    const charsByTier = new Map<Exclude<GlyphTier, "none">, Set<string>>();
    for (const token of result.tokens) {
      if (token.kind !== "text") continue;
      for (const cell of token.cells) {
        const primary = cell.identities[0];
        if (!primary) continue;
        const tier = primary.glyph.tier;
        if (tier === "none") continue;
        if ((tier === "provisional" || tier === "zdic") && !showProvisional) continue;
        let chars = charsByTier.get(tier);
        if (!chars) {
          chars = new Set<string>();
          charsByTier.set(tier, chars);
        }
        chars.add(primary.char);
      }
    }
    for (const [tier, chars] of charsByTier) {
      ensureTierFont(tier, { chars });
    }
  }, [result, showProvisional]);

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
    document.title = copy.document.title;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", copy.document.description);
  }, [lang, copy]);

  useEffect(() => {
    const query = buildShareQuery({
      lang,
      text: input,
      cell: selectedKey,
      showProvisional,
      defaultText: DEFAULT_PRESET.text,
    });
    const next = `${window.location.pathname}${query}${window.location.hash}`;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (current !== next) {
      window.history.replaceState(window.history.state, "", next);
    }
  }, [lang, input, selectedKey, showProvisional]);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
      if (linkTimer.current !== null) window.clearTimeout(linkTimer.current);
    };
  }, []);

  const changeLang = (next: Lang) => {
    setLang(next);
    storeLang(next);
  };

  const updateInput = (value: string) => {
    setInput(value);
    setSelectedKey(null);
    setCopied(null);
  };

  const handleCopy = async (kind: CopyKind) => {
    const text = kind === "seal" ? result.sealText : result.transcriptionText;
    try {
      await writeClipboard(text);
      setCopied(kind);
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(null), 1600);
    } catch {
      setCopied(null);
    }
  };

  const handleCopyLink = async () => {
    try {
      await writeClipboard(window.location.href);
      setCopiedLink(true);
      if (linkTimer.current !== null) window.clearTimeout(linkTimer.current);
      linkTimer.current = window.setTimeout(() => setCopiedLink(false), 1600);
    } catch {
      setCopiedLink(false);
    }
  };

  const handlePrint = () => window.print();

  const counts = sealData.meta.counts;
  const summary = result.summary;
  const totalCells = STATUS_ORDER.reduce((sum, status) => sum + summary.cellsByStatus[status], 0);
  const hasTokens = result.tokens.length > 0;
  const hasGlyphs = summary.glyphs > 0;

  const summaryLine = !hasTokens
    ? copy.result.summaryEmpty
    : copy.result.summary(summary.glyphs, totalCells);

  return (
    <div className="app" data-lang={lang}>
      <a className="skip-link" href="#workspace">
        {copy.a11y.skipToContent}
      </a>
      <header className="site-header">
        <div className="brand">
          <div className="brand__seal" aria-hidden="true">
            <span className="seal-font-lxgw">篆</span>
          </div>
          <div className="brand__text">
            <div className="eyebrow">{copy.header.eyebrow}</div>
            <h1>
              {copy.header.brandMain}
              {lang === "en" ? " " : ""}
              <span>{copy.header.brandAccent}</span>
            </h1>
            <p className="tagline">{copy.header.tagline}</p>
          </div>
        </div>
        <div className="header-aside">
          <div
            className="lang-toggle"
            role="group"
            aria-label={copy.language.groupLabel}
            data-active-lang={lang}
          >
            <button
              type="button"
              className={`lang-toggle__btn${lang === "zh" ? " is-active" : ""}`}
              data-lang="zh"
              lang="zh-Hant"
              aria-pressed={lang === "zh"}
              onClick={() => changeLang("zh")}
            >
              {copy.language.zh}
            </button>
            <button
              type="button"
              className={`lang-toggle__btn${lang === "en" ? " is-active" : ""}`}
              data-lang="en"
              lang="en"
              aria-pressed={lang === "en"}
              onClick={() => changeLang("en")}
            >
              {copy.language.en}
            </button>
          </div>
          <div className="header-stats" aria-label={copy.header.statsAria}>
            <div className="header-stat">
              <strong>{counts.identities.toLocaleString(numberLocale)}</strong>
              <span>{copy.header.statIdentities}</span>
            </div>
            <div className="header-stat">
              <strong>{counts.modernEquivalents.toLocaleString(numberLocale)}</strong>
              <span>{copy.header.statReferents}</span>
            </div>
            <div className="header-stat">
              <strong>Unicode {sealData.meta.sealUnicodeVersion}</strong>
              <span>{copy.header.statUnicode}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="workspace" id="workspace" tabIndex={-1}>
        <div className="workspace__main">
          <section className="card input-card" aria-label={copy.input.cardAria}>
            <div className="card__head">
              <div>
                <h2 className="card__title">{copy.input.title}</h2>
                <p className="card__hint">{copy.input.hint}</p>
              </div>
              {input.length > 0 && (
                <button
                  type="button"
                  className="btn btn--ghost btn--small"
                  onClick={() => updateInput("")}
                >
                  {copy.input.clear}
                </button>
              )}
            </div>
            <textarea
              className="input-area"
              value={input}
              onChange={(event) => updateInput(event.target.value)}
              rows={4}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              placeholder={copy.input.placeholder}
              aria-label={copy.input.ariaLabel}
            />
            <div className="preset-row" aria-label={copy.input.presetsAria}>
              <span className="preset-row__label">{copy.input.presetsLabel}</span>
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset${input === preset.text ? " is-active" : ""}`}
                  title={localizePresetHint(preset.id, lang)}
                  onClick={() => updateInput(preset.text)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </section>

          <section className="card result-card" aria-label={copy.result.cardAria}>
            {failedFontTiers.length > 0 && (
              <div className="font-alert" role="alert">
                <p>
                  <RichText
                    text={copy.fontFailure.body(
                      failedFontTiers
                        .map((tier) => tierInfo[tier].label)
                        .join(lang === "zh" ? "、" : ", "),
                    )}
                  />
                </p>
                <button
                  type="button"
                  className="btn btn--small"
                  onClick={() => {
                    for (const tier of failedFontTiers) {
                      ensureTierFont(tier, { force: true });
                    }
                  }}
                >
                  {copy.fontFailure.retry}
                </button>
              </div>
            )}
            <div className="result-head">
              <div className="result-head__title">
                <h2 className="card__title">{copy.result.title}</h2>
                <p className="card__hint" aria-live="polite" aria-atomic="true">
                  {summaryLine}
                </p>
              </div>
              <div className="result-actions">
                <label className="switch" title={copy.result.toggleTitle}>
                  <input
                    type="checkbox"
                    checked={showProvisional}
                    onChange={(event) => setShowProvisional(event.target.checked)}
                  />
                  <span className="switch__track" aria-hidden="true">
                    <span className="switch__thumb" />
                  </span>
                  <span className="switch__label">{copy.result.toggleLabel}</span>
                </label>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => handleCopy("seal")}
                  disabled={!hasTokens}
                >
                  {copied === "seal" ? copy.result.copied : copy.result.copySeal}
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => handleCopy("reading")}
                  disabled={!hasTokens}
                >
                  {copied === "reading" ? copy.result.copied : copy.result.copyReading}
                </button>
                <span className="result-actions__divider" aria-hidden="true" />
                <button type="button" className="btn" onClick={handleCopyLink}>
                  {copiedLink ? copy.result.copiedLink : copy.result.copyLink}
                </button>
                <button type="button" className="btn" onClick={handlePrint}>
                  {copy.result.print}
                </button>
              </div>
            </div>
            <span className="sr-only" role="status" aria-live="polite">
              {copied
                ? copy.result.copied
                : copiedLink
                  ? copy.result.copiedLink
                  : hasTokens
                    ? copy.a11y.resultStatus
                    : ""}
            </span>

            {hasTokens && (
              <div className="summary-row">
                <div className="summary-group" aria-label={copy.result.statusGroupAria}>
                  {STATUS_ORDER.filter((status) => summary.cellsByStatus[status] > 0).map(
                    (status) => (
                      <span
                        key={status}
                        className={`count-chip count-chip--${status}`}
                        title={statusInfo[status].description}
                      >
                        <span className="count-chip__dot" aria-hidden="true" />
                        {statusInfo[status].label}
                        <strong>{summary.cellsByStatus[status]}</strong>
                      </span>
                    ),
                  )}
                </div>
                {hasGlyphs && (
                  <div className="summary-group" aria-label={copy.result.tierGroupAria}>
                    {TIER_ORDER.filter((tier) => summary.tiers[tier] > 0).map((tier) => (
                      <span
                        key={tier}
                        className={`count-chip count-chip--tier-${tier}`}
                        title={tierInfo[tier].description}
                      >
                        <span className={`tier-dot tier-dot--${tier}`} aria-hidden="true" />
                        {tierInfo[tier].short}
                        <strong>{summary.tiers[tier]}</strong>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {hasTokens ? (
              <GlyphStrip
                result={result}
                selectedKey={selectedCell?.key ?? null}
                onSelect={setSelectedKey}
                showProvisional={showProvisional}
                lang={lang}
              />
            ) : (
              <div className="strip-empty">
                <span className="strip-empty__mark seal-font-lxgw" aria-hidden="true">
                  篆
                </span>
                <p>{copy.result.stripEmpty}</p>
              </div>
            )}

            <div className="legend" aria-label={copy.result.legendAria}>
              <div className="legend__group">
                <span className="legend__title">{copy.result.legendStatus}</span>
                {STATUS_ORDER.map((status) => (
                  <span key={status} className="legend__item">
                    <span className={`dot dot--status-${status}`} aria-hidden="true" />
                    {statusInfo[status].label}
                  </span>
                ))}
              </div>
              <div className="legend__group">
                <span className="legend__title">{copy.result.legendTier}</span>
                {TIER_ORDER.map((tier) => (
                  <span key={tier} className="legend__item">
                    <span className={`tier-dot tier-dot--${tier}`} aria-hidden="true" />
                    {tierInfo[tier].label}
                  </span>
                ))}
              </div>
              <p className="legend__note">
                <RichText text={copy.result.legendNote} />
              </p>
            </div>
          </section>

          <details className="card about-card">
            <summary>{copy.about.summary}</summary>
            <div className="about-grid">
              <div>
                <h3>{copy.about.layers.title}</h3>
                <p>
                  <RichText text={copy.about.layers.body} />
                </p>
              </div>
              <div>
                <h3>{copy.about.flags.title}</h3>
                <ul>
                  <li>
                    <RichText text={copy.about.flags.variant} />
                  </li>
                  <li>
                    <RichText text={copy.about.flags.context} />
                  </li>
                  <li>
                    <RichText text={copy.about.flags.missing} />
                  </li>
                </ul>
              </div>
              <div>
                <h3>{copy.about.tiers.title}</h3>
                <ul>
                  <li>
                    <RichText text={copy.about.tiers.lxgw} />
                  </li>
                  <li>
                    <RichText text={copy.about.tiers.reviewed} />
                  </li>
                  <li>
                    <RichText text={copy.about.tiers.provisional} />
                  </li>
                  <li>
                    <RichText text={copy.about.tiers.zdic(counts.zdicFills)} />
                  </li>
                  <li>
                    <RichText text={copy.about.tiers.none} />
                  </li>
                </ul>
              </div>
              <div>
                <h3>{copy.about.data.title}</h3>
                <p>
                  <RichText
                    text={copy.about.data.body(sealData.meta.pinned.hanzi_glyphs_svg.slice(0, 7))}
                  />
                </p>
                <p className="about-links">
                  {LICENSE_LINKS.map((link) => (
                    <a key={link.href} href={link.href} target="_blank" rel="noreferrer">
                      {copy.about.data.licenceLinks[link.key]}
                    </a>
                  ))}
                </p>
              </div>
            </div>
          </details>
        </div>

        <DetailPanel
          result={result}
          cell={selectedCell}
          showProvisional={showProvisional}
          lang={lang}
          sealData={sealData}
          sealIndex={sealIndex}
        />
      </main>

      <footer className="site-footer">
        <p>
          <RichText text={copy.footer.body} />
        </p>
        <p>
          <RichText
            text={copy.footer.caveat(
              localizeEditorialNote(sealData.meta.deviations["3D06D"]?.note ?? "", lang),
            )}
          />
        </p>
        <p className="site-footer__links">
          <a
            href="https://www.unicode.org/Public/18.0.0/ucd/SealSources.txt"
            target="_blank"
            rel="noreferrer"
          >
            {copy.footer.links.unicode}
          </a>{" "}
          ·{" "}
          <a href="https://github.com/BYVoid/OpenCC" target="_blank" rel="noreferrer">
            {copy.footer.links.opencc}
          </a>{" "}
          ·{" "}
          <a
            href="https://github.com/frankslin/kaiyuan-small-seal-font"
            target="_blank"
            rel="noreferrer"
          >
            {copy.footer.links.kaiyuan}
          </a>{" "}
          ·{" "}
          <a href="https://github.com/lxgw/LxgwSeal" target="_blank" rel="noreferrer">
            {copy.footer.links.lxgw}
          </a>{" "}
          ·{" "}
          <a href={ZDIC_REPO} target="_blank" rel="noreferrer">
            {copy.footer.links.zdic}
          </a>{" "}
          ·{" "}
          <a
            href="https://www.unicode.org/reports/tr60/tr60-3.html"
            target="_blank"
            rel="noreferrer"
          >
            {copy.footer.links.uax}
          </a>
        </p>
      </footer>
    </div>
  );
}

/**
 * Shell that loads the bulky dictionary/glyph JSON as a separate chunk so the
 * interface chrome can paint before the lookup tables are parsed.
 */
export default function App() {
  const [data, setData] = useState<AtlasData | null>(null);
  const [failed, setFailed] = useState(false);
  const [lang] = useState<Lang>(() => loadStoredLang());

  useEffect(() => {
    let cancelled = false;
    import("./lib/data")
      .then((module) => {
        if (!cancelled) setData({ sealData: module.sealData, sealIndex: module.sealIndex });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (data) return;
    const copy = getCopy(lang);
    document.documentElement.lang = HTML_LANG[lang];
    document.title = copy.document.title;
  }, [data, lang]);

  if (data) return <AtlasApp data={data} />;

  const copy = getCopy(lang);
  return (
    <div className="app app--loading" data-lang={lang}>
      <div className="loading-shell" role="status" aria-live="polite">
        <div className="loading-shell__mark seal-font-lxgw" aria-hidden="true">
          篆
        </div>
        <p>{failed ? copy.loading.failed : copy.loading.loading}</p>
        {failed && (
          <button type="button" className="btn" onClick={() => window.location.reload()}>
            {copy.loading.reload}
          </button>
        )}
      </div>
    </div>
  );
}
