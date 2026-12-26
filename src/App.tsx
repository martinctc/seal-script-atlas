import { useEffect, useMemo, useRef, useState } from "react";
import { DetailPanel } from "./components/DetailPanel";
import { GlyphStrip } from "./components/GlyphStrip";
import { sealData, sealIndex } from "./lib/data";
import { defaultCellKey, findCell, resolveText } from "./lib/engine";
import { STATUS_INFO, STATUS_ORDER, TIER_INFO } from "./lib/labels";
import { DEFAULT_PRESET, PRESETS } from "./lib/presets";
import type { GlyphTier } from "./lib/types";

type CopyKind = "seal" | "reading";

const TIER_ORDER: GlyphTier[] = ["lxgw", "reviewed", "provisional", "zdic", "none"];

const LICENSE_LINKS = [
  { href: "./licenses/Unicode-LICENSE-v3.txt", label: "Unicode License v3" },
  { href: "./licenses/OpenCC-LICENSE.txt", label: "OpenCC Apache-2.0" },
  { href: "./licenses/LXGWSeal-OFL.txt", label: "LXGW Seal OFL 1.1" },
  { href: "./licenses/Kaiyuan-OFL.txt", label: "Kaiyuan OFL 1.1" },
  { href: "./licenses/Zdic-CC0.txt", label: "Zdic (漢典) CC0 1.0" },
];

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

export default function App() {
  const [input, setInput] = useState(DEFAULT_PRESET.text);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [showProvisional, setShowProvisional] = useState(true);
  const [copied, setCopied] = useState<CopyKind | null>(null);
  const copyTimer = useRef<number | null>(null);

  const result = useMemo(() => resolveText(sealIndex, input), [input]);
  const selectedCell = useMemo(
    () => findCell(result, selectedKey) ?? findCell(result, defaultCellKey(result)) ?? null,
    [result, selectedKey],
  );

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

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

  const counts = sealData.meta.counts;
  const summary = result.summary;
  const totalCells = STATUS_ORDER.reduce((sum, status) => sum + summary.cellsByStatus[status], 0);
  const hasTokens = result.tokens.length > 0;
  const hasGlyphs = summary.glyphs > 0;

  const summaryLine = !hasTokens
    ? "The strip updates as you type."
    : `${summary.glyphs} seal glyph${summary.glyphs === 1 ? "" : "s"} for ${totalCells} character position${
        totalCells === 1 ? "" : "s"
      }.`;

  return (
    <div className="app">
      <header className="site-header">
        <div className="brand">
          <div className="brand__seal" aria-hidden="true">
            <span className="seal-font-lxgw">篆</span>
          </div>
          <div className="brand__text">
            <div className="eyebrow">Deterministic · source-linked · no generated glyphs</div>
            <h1>
              小篆 <span>Atlas</span>
            </h1>
            <p className="tagline">
              Turn Traditional Chinese into historically attested Small Seal characters, with the
              witness behind every form. Simplified input is converted with OpenCC’s phrase-aware
              candidates first.
            </p>
          </div>
        </div>
        <div className="header-stats" aria-label="Dataset summary">
          <div className="header-stat">
            <strong>{counts.identities.toLocaleString("en-US")}</strong>
            <span>Seal identities</span>
          </div>
          <div className="header-stat">
            <strong>{counts.modernEquivalents.toLocaleString("en-US")}</strong>
            <span>modern referents</span>
          </div>
          <div className="header-stat">
            <strong>Unicode {sealData.meta.sealUnicodeVersion}</strong>
            <span>Seal block U+3D000–U+3FC3F</span>
          </div>
        </div>
      </header>

      <main className="workspace">
        <div className="workspace__main">
          <section className="card input-card" aria-label="Input text">
            <div className="card__head">
              <div>
                <h2 className="card__title">Input text</h2>
                <p className="card__hint">
                  Traditional Chinese recommended. Simplified input is first converted with
                  OpenCC’s phrase-aware dictionaries, keeping every candidate. Lookup runs live in
                  your browser — no upload, no language model, no invented forms.
                </p>
              </div>
              {input.length > 0 && (
                <button
                  type="button"
                  className="btn btn--ghost btn--small"
                  onClick={() => updateInput("")}
                >
                  Clear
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
              placeholder="Type or paste Chinese text…"
              aria-label="Chinese input text"
            />
            <div className="preset-row" aria-label="Example texts">
              <span className="preset-row__label">Examples</span>
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset${input === preset.text ? " is-active" : ""}`}
                  title={preset.hint}
                  onClick={() => updateInput(preset.text)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </section>

          <section className="card result-card" aria-label="Seal output">
            <div className="result-head">
              <div className="result-head__title">
                <h2 className="card__title">Seal strip</h2>
                <p className="card__hint">{summaryLine}</p>
              </div>
              <div className="result-actions">
                <label
                  className="switch"
                  title="Provisional glyphs are auto-aligned or not-yet-approved Kaiyuan traces; unverified glyphs are 漢典 (zdic) gap fills. Turn off to hide both."
                >
                  <input
                    type="checkbox"
                    checked={showProvisional}
                    onChange={(event) => setShowProvisional(event.target.checked)}
                  />
                  <span className="switch__track" aria-hidden="true">
                    <span className="switch__thumb" />
                  </span>
                  <span className="switch__label">Show provisional &amp; unverified</span>
                </label>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => handleCopy("seal")}
                  disabled={!hasTokens}
                >
                  {copied === "seal" ? "Copied ✓" : "Copy seal text"}
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => handleCopy("reading")}
                  disabled={!hasTokens}
                >
                  {copied === "reading" ? "Copied ✓" : "Copy reading"}
                </button>
              </div>
            </div>

            {hasTokens && (
              <div className="summary-row">
                <div className="summary-group" aria-label="Resolution status counts">
                  {STATUS_ORDER.filter((status) => summary.cellsByStatus[status] > 0).map(
                    (status) => (
                      <span
                        key={status}
                        className={`count-chip count-chip--${status}`}
                        title={STATUS_INFO[status].description}
                      >
                        <span className="count-chip__dot" aria-hidden="true" />
                        {STATUS_INFO[status].label}
                        <strong>{summary.cellsByStatus[status]}</strong>
                      </span>
                    ),
                  )}
                </div>
                {hasGlyphs && (
                  <div className="summary-group" aria-label="Glyph witness tier counts">
                    {TIER_ORDER.filter((tier) => summary.tiers[tier] > 0).map((tier) => (
                      <span
                        key={tier}
                        className={`count-chip count-chip--tier-${tier}`}
                        title={TIER_INFO[tier].description}
                      >
                        <span className={`tier-dot tier-dot--${tier}`} aria-hidden="true" />
                        {TIER_INFO[tier].short}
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
              />
            ) : (
              <div className="strip-empty">
                <span className="strip-empty__mark seal-font-lxgw" aria-hidden="true">
                  篆
                </span>
                <p>Type Chinese text above, or choose an example to see the Seal strip.</p>
              </div>
            )}

            <div className="legend" aria-label="Legend">
              <div className="legend__group">
                <span className="legend__title">Status</span>
                {STATUS_ORDER.map((status) => (
                  <span key={status} className="legend__item">
                    <span className={`dot dot--status-${status}`} aria-hidden="true" />
                    {STATUS_INFO[status].label}
                  </span>
                ))}
              </div>
              <div className="legend__group">
                <span className="legend__title">Glyph witness</span>
                {TIER_ORDER.map((tier) => (
                  <span key={tier} className="legend__item">
                    <span className={`tier-dot tier-dot--${tier}`} aria-hidden="true" />
                    {TIER_INFO[tier].label}
                  </span>
                ))}
              </div>
              <p className="legend__note">
                <strong>P</strong> marks a provisional Kaiyuan glyph, <strong>Z</strong> an
                unverified 漢典 glyph; <strong>!</strong> marks a reading that needs context. A
                mapping can be attested while its glyph is provisional, unverified or absent.
              </p>
            </div>
          </section>

          <details className="card about-card">
            <summary>How to read this atlas · tiers, flags, and licences</summary>
            <div className="about-grid">
              <div>
                <h3>Three separate layers</h3>
                <p>
                  <strong>Modern text</strong> is what you type. <strong>Historical identity</strong>{" "}
                  is a Unicode 18.0 Seal code point with its four <code>kSEAL_*Src</code> witnesses
                  in <code>SealSources.txt</code>. <strong>Glyph witness</strong> is one drawing of
                  that identity, with its own review tier. A shaky or missing drawing never changes
                  the identity.
                </p>
              </div>
              <div>
                <h3>What the flags mean</h3>
                <ul>
                  <li>
                    <strong>Variant reading</strong>: OpenCC’s <code>SealVariants</code>{" "}
                    transcription is needed because the historical modern referent is an old
                    variant form.
                  </li>
                  <li>
                    <strong>Context needed</strong>: OpenCC’s Traditional candidates lead to
                    different identities, or the default candidate is unattested while alternatives
                    exist. Check the alternatives panel.
                  </li>
                  <li>
                    <strong>Missing</strong>: no attested identity exists in the bundled data.
                    Post-Shuowen characters such as 玻 or 璃 are simply absent.
                  </li>
                </ul>
              </div>
              <div>
                <h3>Glyph review tiers</h3>
                <ul>
                  <li>
                    <strong>LXGW Seal</strong> — 165 Seal-block glyphs in the pinned early release;
                    preferred reviewed glyph.
                  </li>
                  <li>
                    <strong>Kaiyuan · approved</strong> — manually approved scan traces of the Chen
                    Changzhi (陳昌治) woodblock edition.
                  </li>
                  <li>
                    <strong>Kaiyuan · provisional</strong> — auto-aligned or not-yet-approved
                    traces. Shown with a <strong>P</strong> badge and a dashed edge; can be hidden.
                  </li>
                  <li>
                    <strong>漢典小篆 · unverified</strong> — {counts.zdicFills} gap fills from
                    漢典’s (zdic.net) 書法 · 小篆 layer, mirrored by{" "}
                    <code>changweihua/hanzi-glyphs-svg</code>. Added only where no LXGW or Kaiyuan
                    glyph exists; shown with a <strong>Z</strong> badge and a dotted slate edge.
                    Not a reviewed witness; CC0 1.0. Hidden by the same toggle.
                  </li>
                  <li>
                    <strong>No glyph asset</strong> — identity attested in Unicode, but no bundled
                    drawing in LXGW, Kaiyuan or 漢典 at the pinned commits.
                  </li>
                </ul>
              </div>
              <div>
                <h3>Data &amp; licences</h3>
                <p>
                  Unicode 18.0.0 <code>SealSources.txt</code> (Unicode License v3) · OpenCC
                  Seal dictionaries at commit <code>553a897</code> (Apache-2.0) · LXGW Seal
                  (SIL OFL 1.1) · Kaiyuan Small Seal Font (SIL OFL 1.1, official OFL text with
                  upstream copyright line) · 漢典 小篆 gap fills via{" "}
                  <code>changweihua/hanzi-glyphs-svg</code> at commit{" "}
                  <code>{sealData.meta.pinned.hanzi_glyphs_svg.slice(0, 7)}</code> (CC0 1.0). Derived
                  fonts are web-only WOFF2 assets. No AI-generated glyphs and no “seal-style”
                  approximations are included.
                </p>
                <p className="about-links">
                  {LICENSE_LINKS.map((link) => (
                    <a key={link.href} href={link.href} target="_blank" rel="noreferrer">
                      {link.label}
                    </a>
                  ))}
                </p>
              </div>
            </div>
          </details>
        </div>

        <DetailPanel result={result} cell={selectedCell} showProvisional={showProvisional} />
      </main>

      <footer className="site-footer">
        <p>
          <strong>小篆 Atlas</strong> is an open-source reference tool. Every mapping is a lookup
          in pinned Unicode 18.0.0 <code>SealSources.txt</code> and OpenCC’s Seal dictionaries
          (commit <code>553a897</code>); every glyph is a bundled font witness, scan trace, or
          explicitly flagged unverified 漢典 gap fill. Nothing here is generated by AI.
        </p>
        <p>
          Attestation is not a guarantee of calligraphic quality or of 正篆 status.{" "}
          {sealData.meta.deviations["3D06D"]?.note}
        </p>
        <p className="site-footer__links">
          <a href="https://www.unicode.org/Public/18.0.0/ucd/SealSources.txt" target="_blank" rel="noreferrer">
            Unicode SealSources.txt
          </a>{" "}
          ·{" "}
          <a href="https://github.com/BYVoid/OpenCC" target="_blank" rel="noreferrer">
            OpenCC
          </a>{" "}
          ·{" "}
          <a href="https://github.com/frankslin/kaiyuan-small-seal-font" target="_blank" rel="noreferrer">
            Kaiyuan Small Seal Font
          </a>{" "}
          ·{" "}
          <a href="https://github.com/lxgw/LxgwSeal" target="_blank" rel="noreferrer">
            LXGW Seal
          </a>{" "}
          ·{" "}
          <a href={ZDIC_REPO} target="_blank" rel="noreferrer">
            hanzi-glyphs-svg (漢典 小篆, CC0)
          </a>
          {" · "}
          <a href="https://www.unicode.org/reports/tr60/tr60-3.html" target="_blank" rel="noreferrer">
            UAX #60
          </a>
        </p>
      </footer>
    </div>
  );
}
