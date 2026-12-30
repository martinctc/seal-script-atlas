# 小篆 Atlas · Seal Script Atlas

A deterministic, source-linked web atlas that turns Simplified or Traditional Chinese text
into historically attested **Small Seal (小篆)** characters for calligraphy reference.
Traditional Chinese input is recommended: Simplified input first goes through OpenCC's
phrase-aware conversion, keeping every candidate, but Traditional avoids many merged
characters up front.

Every glyph on screen is either a bundled licensed webfont drawing or an explicit
placeholder. Four labelled tiers — LXGW Seal, approved Kaiyuan traces, provisional Kaiyuan
traces, and unverified 漢典 (zdic) gap fills — keep provenance visible. Every mapping is a
lookup in pinned Unicode and OpenCC tables: no language model, no generated images, and no
“seal-style” approximation of a modern character. If the data cannot attest a form, the app
says so.

The interface is bilingual: **Traditional Chinese is the default** (`小篆圖譜`), and the
header toggle switches everything to English (example texts stay Chinese). The toggle always
shows the native labels `中文` / `English` in both UI modes; the choice is saved in
`localStorage` (`seal-script-atlas.lang`), with invalid values falling back to Chinese.

- **Live site:** <https://martinctc.github.io/seal-script-atlas/>
- **Stack:** Vite 8 + React 19 + TypeScript 7, static build, no backend.
- **Code licence:** MIT (`LICENSE`); bundled data and fonts keep their upstream licences
  (`THIRD_PARTY_NOTICES.md`, full texts in `public/licenses/`).

## Screenshots

| Chinese (default) | English |
| --- | --- |
| ![Chinese interface showing the 千字文 preset, seal strip and inspector](docs/images/atlas-zh.webp) | ![English interface showing the same preset, seal strip and inspector](docs/images/atlas-en.webp) |

<p align="center">
  <img src="docs/images/inspector-zdic.webp" width="360" alt="Inspector showing 皇 U+3D06C from the unverified 漢典 gap-fill tier">
</p>

<p align="center"><em>The inspector shows the resolution chain, historical witnesses and glyph provenance — including an unverified 漢典 gap fill when no reviewed drawing exists.</em></p>

## Quick start

Node **22.12 or newer** is required (tested on Node 26). Bundled data and fonts are committed,
so no Python or network access is needed just to run the app.

```bash
npm install
npm run dev           # local dev server (http://localhost:5173)
npm test              # 39 Vitest checks
npm run build         # tsc -b && vite build → dist/
npm run preview       # serve the production build (http://localhost:4173)
npm run payload:check # default first-load payload budget (run build first)
npm run test:e2e      # 363-assertion Playwright suite (run build first)
```

`npm run data:verify` checks the committed data, fonts, licences and font-chunk manifest
(155 checks with the pinned source cache, 115 without). The build uses a relative base, so
`dist/` can be served from any static host or sub-path.

See the [development guide](docs/development.md) for data regeneration, the OpenCC
pin-update checklist, full verification coverage, CI details and the project layout.

## How to use

- **Type or paste Chinese text.** Traditional is recommended; punctuation, Latin text,
  numbers, whitespace and newlines pass through. Three built-in examples show a clean
  `千字文` opening, ambiguous/missing characters (`皇后在後宮梳頭髮；乾杯！玻璃碎了。`), and
  `說文解字 · 序`.
- **Click any tile** to inspect it in the sidebar: the hero glyph, input → transcription
  chain, status, resolution path, historical identities with THX/CCZ/QJZ/DYC witnesses, glyph
  provenance, and alternative readings. Context-needed cells carry `!`; provisional glyphs
  carry `P`; unverified 漢典 fills carry `Z`.
- **Toggle “Show provisional & unverified”** to replace provisional and 漢典 drawings with
  labelled placeholders. The mapping and provenance stay visible; reviewed and LXGW glyphs
  are unaffected.
- **Copy, share or print.** Copy the Seal text, the reading, or a shareable URL encoding the
  input, language, toggle and selected cell; or print / save the current view as PDF.
- **Switch language** with the header `中文 / English` toggle. UI labels, ARIA text,
  document metadata and provenance explanations switch language without resetting the input.

The full guide, including URL parameters, accessibility, and webfont failure/retry
behaviour, is in [docs/usage.md](docs/usage.md).

## How it works

Modern text, historical character identity, and a drawing of that identity are separate
layers:

| Layer | What it is | Source of truth |
| --- | --- | --- |
| Modern resolution | Input span → Traditional candidates → transcription, e.g. `荒` → `荒` → `𮎰` | OpenCC `STPhrases`, `STCharacters`, `SealVariants` |
| Historical identity | One Unicode 18.0 Seal code point with edition witnesses, e.g. `U+3D272` | Unicode 18.0.0 `SealSources.txt` |
| Glyph witness | One webfont glyph or scan trace of an identity | LXGW Seal, Kaiyuan provenance, pinned 漢典 gap fills |

The lookup engine runs synchronously in the browser over committed JSON:

1. Compatibility ideographs (1,002 mappings) are normalised for lookup; the original
   characters are preserved for display and copy.
2. Input is split into newlines, non-Han passthrough text, and Han tokens matched greedily by
   the longest `STPhrases` key (2–12 characters), then `STCharacters`, then the character
   itself. Every candidate is kept in source order.
3. Candidates are transcribed through `SealVariants` when present, then reverse-looked-up into
   Unicode Seal identities. Every identity and alternative is kept; `@reverse-prefer` puts
   the preferred identity first.
4. Each cell gets a status — `direct`, `variant`, `context`, `missing`, or `passthrough` —
   and projects primary Seal text and reading text. Phrase matches are token-level.

Mapping is not semantic disambiguation: it relies on OpenCC's lexicalised phrase tables and
flags disagreements. **Mapping validity is independent of glyph status** — an identity can be
fully attested while its drawing is provisional, unverified or absent. See
[docs/mapping.md](docs/mapping.md) for the status rules, worked examples, the documented
`U+3D06D` (`玉`/`王`) source disagreement and phrase-level notes.

### Glyph tiers

| Tier | Source | Identities | Rendering |
| --- | --- | ---: | --- |
| `lxgw` | [LXGW Seal](https://github.com/lxgw/LxgwSeal) (preferred reviewed glyph) | 165 | `lxgw-seal-web.woff2`, labelled **LXGW Seal** |
| `reviewed` | Kaiyuan approved CCZ scan traces, not covered by LXGW | 1,160 | 10 `unicode-range` chunks, labelled **Kaiyuan · approved** |
| `provisional` | Kaiyuan traces with status `aligned` or `manual`, not covered by LXGW | 9,658 | 76 `unicode-range` chunks, dashed edge, **P** badge, can be hidden |
| `zdic` | 漢典 (zdic.net) gap fills via `changweihua/hanzi-glyphs-svg`, CC0-1.0, **unverified** | 151 | `seal-atlas-zdic.woff2`, **Z** badge, hidden with the same toggle |
| `none` | Attested in Unicode, but no bundled glyph at the pinned commits | 194 | Explicit “No glyph asset” placeholder |

Any-glyph coverage is **11,134 / 11,328 identities (98.29%)**. Precedence is strict:
`lxgw` > `reviewed` > `provisional` > `zdic` > `none`; the 漢典 layer never overwrites a
higher tier and is never applied where LXGW or Kaiyuan already draws. The 151 漢典 fills are
pinned by path and SHA-256 (149 部次 + 2 古文; 68 share image bytes with another row).

At runtime the lookup tables load as a lazy async chunk. The two large Kaiyuan tiers are
split into a deterministic starter chunk plus 128-glyph `unicode-range` chunks, and only the
chunks covering rendered glyphs are requested. On the default landing view that means 8 font
requests / 884,428 B encoded bodies (down from 3 files / 10,407,496 B) and 5,676,345 B of
total encoded bodies (down from 15,136,109 B); the `zdic` font is not fetched. A failed chunk
becomes labelled placeholders with a tier alert and explicit cache-busting retry — never a
silent system-font lookalike. Details on chunking, manifests, provenance and payload
budgets are in [docs/glyphs-and-data.md](docs/glyphs-and-data.md).

## Data, fonts and licences

Bundled data comes from pinned upstream sources: Unicode 18.0.0 `SealSources.txt` (11,328
identities), OpenCC at commit `553a897` (candidate tables and reverse lookup), LXGW Seal
(165 glyphs), Kaiyuan Small Seal Font (10,980 provenance rows → 1,160 reviewed + 9,658
provisional glyphs) and the CC0 漢典 seal layer (151 gap fills). Sources with incompatible or
unclear licensing — including AGPL/AI-drafted, NoDerivatives, proprietary and unprovenanced
fonts — were rejected; Shuowen glosses and 正篆/重文 labels were evaluated and deferred.

Licence texts ship in `public/licenses/`; file-level provenance, modification notes and
copyright lines are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The full source
tables, rejected-source list, licence constraints, runtime/payload measurements and primary
references are in [docs/glyphs-and-data.md](docs/glyphs-and-data.md).

## Known limitations

- **Post-Shuowen characters are absent.** Characters such as `玻`, `璃`, `於` and `俯` have
  no entry and are shown as missing rather than synthesised.
- **Not a semantic parser.** Simplified input with multiple historical equivalents (`后`,
  `发`, `干`, `了`, …) and shared characters remain flagged unless an OpenCC phrase resolves
  them; `干杯` is only partly attested and stays context-needed.
- **Glyph review is incomplete.** Reviewed coverage is LXGW (165) plus approved Kaiyuan
  traces (1,160); 9,658 identities rely on provisional traces, 151 on unverified 漢典 gap
  fills, and 194 have no glyph asset.
- **No Shuowen glosses or 正篆/重文 classification.** The upstream `shuowenjiezi/shuowen`
  `seal_character` field is a synthetic CJK sequence, and deterministic identity mapping is
  unresolved, so labels remain deferred.
- **Payload still starts with a large lookup chunk.** The lazy data chunk is 4,401.17 KB raw
  / 825.68 KB gzip; `npm run payload:check` guards the default first-load budget in CI.

The complete list — including witness scope, upstream gaps, licence follow-ups, bilingual
maintenance and browser coverage — is in [docs/limitations.md](docs/limitations.md).

## Documentation

| Document | What it covers |
| --- | --- |
| [docs/usage.md](docs/usage.md) | What the app does/doesn't do, interface guide, share URLs, print, accessibility, webfont failure handling |
| [docs/mapping.md](docs/mapping.md) | Three-layer design, deterministic lookup chain, status rules, worked examples, `U+3D06D`, phrase notes |
| [docs/glyphs-and-data.md](docs/glyphs-and-data.md) | Glyph tiers and provenance, datasets and licences, rejected sources, runtime loading and payload budgets, references |
| [docs/development.md](docs/development.md) | Local development, data regeneration, OpenCC pin updates, verification suites, CI, project structure |
| [docs/limitations.md](docs/limitations.md) | Known limitations and unresolved editorial/licensing questions |
| [docs/TECHNICAL_PLAN.md](docs/TECHNICAL_PLAN.md) | Pre-implementation design plan, reconciled with the delivered build |
| [docs/audit-hanzi-glyphs.md](docs/audit-hanzi-glyphs.md) | Dated audit of the 漢典 layer and Kaiyuan licence finding |
| [docs/shuowen-glosses-evaluation.md](docs/shuowen-glosses-evaluation.md) | Shuowen gloss/正篆/重文 evaluation and deferral record |
