# 小篆 Atlas · Seal Script Atlas

A deterministic, source-linked web atlas that turns Simplified or Traditional Chinese text
into historically attested **Small Seal (小篆)** characters for calligraphy reference.
Traditional Chinese input is recommended: Simplified input already goes through OpenCC's
phrase-aware conversion first, but Traditional avoids many merged characters up front.

Every glyph on screen is either a bundled licensed webfont drawing or an explicit
placeholder. Reviewed Kaiyuan traces and LXGW drawings sit above **provisional** Kaiyuan
traces and an **unverified** 漢典 (zdic) gap-fill tier; each tier is labelled and can be
told apart at a glance. Every mapping is a lookup in pinned Unicode and OpenCC tables. There
is no language model, no generated image, and no “seal-style” approximation of a modern
character. If the data cannot attest a form, the app says so.

The interface is bilingual: **Traditional Chinese is the default** (`小篆圖譜`), and a
`中文 / English` toggle switches the whole interface to English (example texts stay Chinese).
The toggle always shows each language in its own script (`中文` / `English`) in both UI
modes. The choice is persisted in `localStorage` (`seal-script-atlas.lang`); invalid stored
values fall back to Chinese.

- **Live site:** <https://martinctc.github.io/seal-script-atlas/>
- **Stack:** Vite 8 + React 19 + TypeScript 7, static build, no backend, no runtime network calls.
- **Code licence:** MIT (`LICENSE`). Bundled data and fonts keep their upstream licences
  (`THIRD_PARTY_NOTICES.md`, full texts in `public/licenses/`).
- **Design notes:** `docs/TECHNICAL_PLAN.md` (written before implementation, then reconciled
  with the delivered paths and counts).

## Quick start

Bundled data and fonts are committed, so no Python or network access is needed just to run
the app. Node **22.12 or newer** (tested on Node 26) is required for Vite 8 and Vitest 5.

```bash
npm install
npm run dev           # local dev server (http://localhost:5173)
npm test              # 39 Vitest checks: engine/data (25), i18n (7), polish (7)
npm run build         # tsc -b && vite build → dist/
npm run preview       # serve the production build (http://localhost:4173)
npm run payload:check # default first-load payload budget against dist/ (run build first)
npm run test:e2e      # 363-assertion Playwright suite against dist/ (run build first)
```

The build uses a relative base (`base: "./"`), so `dist/` can be served from any static host,
including a sub-path such as `https://example.org/atlas/`.

`npm run payload:check` reuses the same loopback server and browser launch, measures the
default landing view after `document.fonts.ready`, and fails if the lazy data chunk is not
loaded, if the unverified 漢典 (`zdic`) font is fetched on the default preset, or if the
budgets in `scripts/check_payload.mjs` are exceeded (default first-load total ≤ 6.5 MiB, font
transfer ≤ 1.5 MiB, ≤ 16 font requests, largest font chunk ≤ 256 KiB).

`npm run test:e2e` starts a loopback static server for `dist/` on an ephemeral port, launches
Playwright Chromium (falling back to an installed Edge/Chrome on Windows if bundled Chromium
is not downloaded), writes screenshots/reports to the ignored `e2e/artifacts/` directory, and
fails on any console error, page error, failed request or HTTP ≥400 response. Set `E2E_URL`
(for example `https://martinctc.github.io/seal-script-atlas/`) to run the suite against a
deployed site, or `E2E_BROWSER_PATH` to pin a browser executable. CI runs the payload check
and the same suite in `.github/workflows/ci.yml` (the `e2e` job, after installing Chromium
with `npx playwright install --with-deps chromium`) and uploads `e2e/artifacts` even on
failure.

### Regenerating data and fonts

Only needed when changing pins, mappings, or glyph assets.

Prerequisites for regeneration: Python 3.10+ with
`pip install "fonttools[woff]"` (tested with fontTools 4.63 + brotli), `tar` on `PATH`
(bsdtar or GNU tar), and network access for the first fetch.

```bash
npm run data:fetch                  # download pinned sources into .cache/seal-research
npm run data:build                  # rebuild JSON + fonts + manifest/CSS + licences (a few minutes)
npm run data:build -- --data-only   # rebuild src/data/*.json only (fast, no fonts)
npm run data:verify                 # 155 integrity checks (115 without the source cache)
```

Environment variables:

- `SEAL_RESEARCH_DIR` — override the source cache directory (default `.cache/seal-research`).
- `SEAL_BROTLI_QUALITY` — WOFF2 Brotli quality for the Kaiyuan-derived font chunks (default
  `9`; upstream fontTools defaults to 11, which is impractical across the 9,658-glyph
  provisional tier).
- `SEAL_RESEARCH_DIR=... npm run data:fetch -- --only=OpenCC` fetches one repository
  (`OpenCC`, `kaiyuan`, `LxgwSeal`, `zdic`); `--force` re-downloads a source that is already
  present. `--only=zdic` fetches the 漢典 seal-layer metadata and the 151 fill SVGs pinned in
  `scripts/zdic-fills.json`.

The `data:build` npm script invokes `python`; if your system only provides `python3`, run
`python3 scripts/build_assets.py` (or `python3 scripts/build_assets.py --data-only`) directly.

`data:fetch` downloads the exact codeload tarballs at the pinned commits (no git required),
the Unicode 18.0.0 `SealSources.txt`, and — for `zdic` — the pinned `index.csv`,
`provenance/seal.jsonl`, five metadata/doc files and the 151 fill SVGs. `data:build` prints
per-step progress; fontTools prints harmless `feat`/`morx NOT subset` warnings for the LXGW
subset. Each build removes stale generated reviewed/provisional WOFF2 files before writing
the current chunk set, regenerates `src/data/font-chunks.json` and `src/font-faces.css`, and
partitions the reviewed and provisional tiers deterministically (starter chunk + 128-glyph
remainder chunks; see “Runtime loading and payload”).

### OpenCC pin-update checklist

OpenCC is pinned at `553a89715de7a5dabcd5706b8987179e7fe82eec` (a post-1.4.2 development
commit that adds Unicode 18.0 Seal data). Treat any bump as a data change, not a routine
dependency refresh:

1. Update the pin in both `scripts/fetch_sources.mjs` and `scripts/build_assets.py` (and any
   docs that quote it); confirm the new commit exists and still ships `STPhrases`,
   `STCharacters`, `SealVariants`, `SealCharacters`, `CJK_Compatibility_Ideographs` and
   `@reverse-prefer`.
2. Re-fetch and rebuild: `npm run data:fetch -- --only=OpenCC --force`, then
   `npm run data:build`.
3. Review the semantic diff of the regenerated JSON: added/removed/changed candidates,
   `SealVariants`, `reverse-prefer` and compatibility mappings; inspect `meta.pinned` and
   `meta.counts` and update documented counts deliberately if they changed.
4. Re-check the worked examples (`天地玄黄`, `皇后`, `后面`, `头发`, `干`, `干杯`, `萬`,
   `玉`/`王`, `了`, `玻璃`, `U+F900`, `叡`) and the `U+3D06D` deviation note; add or adjust
   tests for any intentional behaviour change.
5. Run `npm run data:verify` (155 checks with the cache, 115 without), `npm test`,
   `npm run build`, `npm run payload:check` and `npm run test:e2e`; record the pin change and
   any UI/doc updates in the PR. OpenCC is Apache-2.0, so keep the notice and bundled licence
   in sync.

Licence inputs for the Kaiyuan and 漢典 layers live in `scripts/templates/`
(`OFL-1.1.txt`, the official SIL OFL 1.1 text pinned by SHA-256; `Kaiyuan-OFL-note.txt`;
`Zdic-CC0.txt`). `data:build` composes `public/licenses/Kaiyuan-OFL.txt` from the official
OFL body, the upstream copyright line and the addendum; it never copies the defective
upstream `OFL.txt` (see `THIRD_PARTY_NOTICES.md` §4 and `docs/audit-hanzi-glyphs.md`).

## What the app does — and does not do

**Does**

- Accepts Traditional Chinese (recommended) and Simplified Chinese (converted through
  OpenCC's phrase-aware candidates first), mixed with punctuation, Latin text, numbers,
  whitespace and newlines.
- Resolves each input span through a fixed lookup chain and shows the primary Seal glyph,
  the reading used, and status/tier summary counts.
- Shows **all** alternatives the dictionaries allow (never silently merging them), with the
  default reading first.
- Shows historical identities with the four Unicode edition witnesses (THX, CCZ, QJZ, DYC),
  the modern referent and radical, and the glyph provenance behind each drawing.
- Flags missing and uncertain results, distinguishes reviewed, provisional and unverified
  glyphs, and lets the user hide provisional and unverified glyphs together.
- Copies either the Seal text or the transcription/reading text, copies a shareable link, and
  prints/saves the current view as PDF. The current input, language, provisional toggle and
  selected cell are also encoded in the URL so a view can be shared or reloaded.
- Detects webfont load failures explicitly: affected glyphs become labelled placeholders and
  an alert offers a retry instead of silently falling back to a system font.
- Provides a fully bilingual interface — Traditional Chinese by default, English on demand —
  with a persistent header toggle that always shows the native labels `中文` / `English`;
  example texts remain Chinese in both languages, and all data provenance (CCZ records, 漢典
  gap fills, witness notes) is presented in the chosen language while the underlying JSON
  stays untouched.
- Includes accessibility and reading-preference support: a skip link to the main workspace,
  visible focus styles, live regions for result updates, reduced-motion handling and a print
  stylesheet.

**Does not (by design, in this slice)**

- Invent a glyph, or substitute a modern or seal-style character for an unattested one.
- Semantically disambiguate arbitrary context. Disambiguation is limited to OpenCC's
  lexicalised phrase dictionaries; everything else is flagged where candidates disagree.
- Certify a drawing as calligraphically authentic or as an edition-level witness, or label
  an identity as 正篆 vs 重文. Shuowen glosses and labels were evaluated and are deferred
  (see `docs/shuowen-glosses-evaluation.md`).
- Provide visual witnesses for THX, QJZ or DYC (they are textual witnesses only here), or a
  custom layout/PNG exporter. Print/save-as-PDF prints the current page through the browser
  using the print stylesheet rather than exporting a designed layout.

## Three separate layers

The central design decision is that modern text, historical character identity, and a
drawing of that identity are different things:

| Layer | What it is | Example | Source of truth |
| --- | --- | --- | --- |
| Modern resolution | Input span → Traditional candidates → transcription | `荒` (Simplified) → `荒` (Traditional) → `𮎰` (variant transcription) | OpenCC `STPhrases`, `STCharacters`, `SealVariants` |
| Historical character identity | One Unicode 18.0 Seal code point with its witnesses | `U+3D272` (`𽉲`) for the `荒` reading | Unicode 18.0.0 `SealSources.txt` |
| Glyph witness / asset | One font glyph or scan trace of an identity | `U+3D272`: approved CCZ scan trace (tier `reviewed`); `U+3D06C` 皇: unverified 漢典 gap fill (tier `zdic`) | Kaiyuan provenance, LXGW Seal font, 漢典 (zdic) fill provenance |

- A modern character can legitimately point to several identities (93 modern referents have
  2–3 identities; e.g. `叡` → `U+3DB79`, `U+3D08A`). These are alternatives, never duplicates.
- An identity can have several edition witnesses, recorded separately.
- **Mapping validity is independent of glyph status.** An identity can be fully attested in
  Unicode while its glyph is provisional, unverified or absent; the UI never hides or
  downgrades the identity because its drawing is weak.

Types in `src/lib/types.ts` mirror these layers (`CandidateResolution → ResolvedCell →
ResolvedIdentity → GlyphAsset`), which is where a contextual reranker, further script
assets, or a layout exporter can attach later.

## Deterministic mapping chain

All conversion happens synchronously in `src/lib/engine.ts` over the committed JSON. Nothing
is fetched at runtime.

1. **Compatibility normalisation.** Each character in the OpenCC
   `CJK_Compatibility_Ideographs` map (1,002 entries, both CJK Compatibility Ideograph
   blocks) is replaced by its unified form for lookup. The original characters are preserved
   for display and for copy.
2. **Split input into tokens.** Newlines are separate `newline` tokens; non-Han characters
   pass through unchanged (`passthrough`). Han characters are matched greedily with the
   longest key in `STPhrases` (length 2–12), else the single character in `STCharacters`,
   else the character is used as its own candidate (`identity`).
3. **Keep every candidate.** `STPhrases`/`STCharacters` values are candidate lists; all
   entries are kept in source order and the first is the default. Candidates are
   position-preserving (every candidate has the same code-point length as its key; checked
   by tests and `data:verify`).
4. **Transcription.** For each candidate character, if `SealVariants` has an entry, its
   single-character value replaces the character for the reverse lookup; otherwise the
   character is used directly. A reading is *variant-only* when a variant was applied, a
   hit exists, and the direct form does not already map to the same set of identities
   (73 `SealVariants` keys double as direct referents and do not trigger the flag;
   1,007 keys are variant-only).
5. **Reverse lookup.** `SealCharacters` (as folded into `identities[].modern`) is inverted:
   transcription form → list of Seal code points. OpenCC's four `@reverse-prefer`
   promotions (`叡`, `𣀤`, `歖`, `孌`) put the preferred identity first. If a transcription
   has several identities, all are kept on the cell (primary first).
6. **Per-cell alternatives.** For each position in a token, the union of identities from
   all other ST candidates is collected in candidate order and deduplicated. Those become
   “Alternative readings” in the inspector.
7. **Status and projection.** Token status is assigned from the default and alternative
   candidates (see below). Projections: the Seal text uses each primary identity's character,
   or keeps the typed character where the default did not resolve; the reading text uses the
   default transcription.

**Why Traditional input is recommended.** OpenCC's `STPhrases`/`STCharacters` tables already
do phrase-aware Simplified→Traditional conversion before Seal lookup, and the engine keeps
every candidate instead of forcing a single reading. A Simplified character with several
Traditional equivalents (`后` → 後/后, `发` → 發/髮, `干` → 幹/乾/干/榦) therefore stays
visible and is flagged `context` unless a lexicalised phrase resolves it. Typing Traditional
picks that distinction up front. Traditional input still passes through the same tables, so
characters shared by both scripts (e.g. `了`, `象`, `杯`) can still be `context` or `missing`;
the app is not a semantic parser.

### Status rules

| Status | Rule | Example |
| --- | --- | --- |
| `direct` | The default reading maps to attested identities, no alternative candidate leads to a different set of identities, and no part of the default relies on a variant-only transcription. | `皇后` (phrase → 皇后: `U+3D06C`, `U+3E9FC`); `头发` (phrase → 頭髮: `U+3E93C`, `U+3E9CB`) |
| `variant` | Same as direct, except the default relies on at least one variant-only transcription. | `萬` → `𥝅` → `U+3FB84`; `之` → `𡳿` → `U+3E195`; `后面` → 後面 with `面` → `𡇢` → `U+3E9A7` |
| `context` | Candidates lead to different readings; the default is only partly attested; or the default is unattested while another candidate resolves. | `后` (後 `U+3D590` default vs 后 `U+3E9FC`); `发` (發 `U+3F5FA` vs 髮 `U+3E9CB`); `干`; `干杯`; `了`; `余` |
| `missing` | No candidate yields any identity. | `玻璃` (post-Shuowen characters) |
| `passthrough` | Non-Han text, punctuation, whitespace, digits; newlines are a separate kind. | `，`, spaces, Latin text |

### Worked examples (all covered by tests)

| Input | Result |
| --- | --- |
| `天地玄黄` | Reading `天地玄黃`; primary `U+3D003`, `U+3F85A`, `U+3DB5D`, `U+3F936`; all `direct`. |
| `皇后` / `后面` / `后` | `皇后` direct (后 = `U+3E9FC`, not 後); `后面` variant (`U+3D590`, `U+3E9A7`); lone `后` context, default `後` `U+3D590`, alternative `后` `U+3E9FC`. |
| `头发` / `发` | `头发` direct (頭 `U+3E93C`, 髮 `U+3E9CB`); lone `发` context, default 發 `U+3F5FA`, alternative 髮 `U+3E9CB`. |
| `後` / `髮` / `乾` | Traditional characters resolve directly (`U+3D590`, `U+3E9CB`, `U+3FB91`); Simplified `后` / `发` / `干` above remain context-needed. |
| `干` | Context: default reading `幹` has no identity; alternatives 乾 `U+3FB91`, 干 `U+3D664`, 榦 → `𣘒` → `U+3E08A`. Seal text keeps `干`; reading text is `幹`; hero shows `?`. |
| `干杯` | Phrase `干杯` → candidate `乾杯`, `context` because only 干 resolves (`U+3FB91`); the 杯 cell has no identity and no alternative. The candidate is marked “partly attested”. |
| `玻璃` | Two `missing` tokens; strip shows `缺` placeholders; no form is substituted. |
| `了` | Context: `了` `U+3FBC4` is attested, the alternative `瞭` is not. |
| `玉` / `王` | `玉` → `U+3D06D` with the OpenCC / `kSEAL_MCJK` deviation note; `王` → `U+3D068`. |
| `叡` | `@reverse-prefer` puts `U+3DB79` before `U+3D08A`; both stay on the cell. |
| `豈` (U+F900) | Normalised to `豈` → `U+3DE11`; the tile label and copy preserve the original `豈`. |

### `U+3D06D`: a documented source disagreement

OpenCC's `SealCharacters.txt` maps `U+3D06D` to `玉`, whereas Unicode's provisional
`kSEAL_MCJK` says `王` (`738B`), which collides with `U+3D068`. OpenCC documents this
correction upstream. The app follows the mapping data, keeps `U+3D06D` distinct from `王`,
and exposes the disagreement in `meta.deviations`, in the identity card, in the inspector's
reason text where relevant, and in the site footer. `kSEAL_Rad` and `kSEAL_MCJK` are
provisional in Unicode; the four `kSEAL_*Src` properties are normative.

### Phrase-level note

Status is a property of a token. When `STPhrases` matches a multi-character phrase, every
cell in that phrase inherits the phrase token's status. For example, `秋收冬藏` is matched as
a phrase whose reading is variant because `秋` → `秌`; the 收/冬/藏 cells are therefore drawn
with the variant style even though those individual characters map directly. Clicking any of
them shows the phrase footnote and the variant explanation for 秋.

## Glyph tiers and provenance

Each identity has a glyph tier in `src/data/glyphs.json`; the mapping layer never changes
because of it.

| Tier | Source and rule | Code points | UI treatment |
| --- | --- | --- | --- |
| `lxgw` | Present in the pinned LXGW Seal font (preferred reviewed glyph) | 165 | Rendered from `lxgw-seal-web.woff2` (1 chunk), labelled **LXGW Seal** |
| `reviewed` | Kaiyuan approved CCZ scan trace, not covered by LXGW | 1,160 | Rendered from `seal-atlas-reviewed.woff2` (starter chunk, 131 glyphs) + `seal-atlas-reviewed.part-001.woff2` … `part-009.woff2`, labelled **Kaiyuan · approved** |
| `provisional` | Kaiyuan trace with provenance status `aligned` or `manual`, not covered by LXGW | 9,658 (9,636 aligned + 22 manual) | Rendered from `seal-atlas-provisional.woff2` (starter chunk, 150 glyphs) + `seal-atlas-provisional.part-001.woff2` … `part-075.woff2`, dashed edge, **P** badge, amber tier dot; can be hidden |
| `zdic` | 漢典 (zdic.net) 小篆 gap fill mirrored by `changweihua/hanzi-glyphs-svg`, CC0-1.0, **unverified**; applied only where the four tiers above are absent (all 151 are primary identities) | 151 (149 部次 + 2 古文; 68 share image bytes with another 漢典 row) | Rendered from `seal-atlas-zdic.woff2` (1 chunk), dotted slate edge, **Z** badge and slate tier dot; labelled **漢典小篆 · unverified**; hidden with the same toggle |
| `none` | Identity attested in Unicode, but no bundled glyph in LXGW, Kaiyuan or 漢典 at the pinned commits | 194 (145 primary + 49 secondary) | Placeholder “No glyph asset”, never a substitute glyph |

Any-glyph coverage is therefore **11,134 / 11,328 identities (98.29%)**, up from 10,983
(96.95%) before the 漢典 layer. Precedence is strict:
`lxgw` > `reviewed` > `provisional` > `zdic` > `none`; the 漢典 layer never overwrites a
higher tier and is never applied to an identity that Kaiyuan or LXGW already draws (its
index also covers 10,440 already-drawn identities, which are left untouched). The 151
selected fills are pinned by path and SHA-256 in `scripts/zdic-fills.json`; the build fails if
the generated `zdic` set differs from that manifest.

Kaiyuan provenance rows: 10,980 in total — 1,197 `approved`, 9,761 `aligned`, 22 `manual`.
Of the 165 LXGW code points, 162 also have a CCZ provenance row (37 approved, 125 aligned)
and 3 have none; LXGW takes precedence for those 165. All CCZ rows point at one of 8
Wikimedia Commons file titles (the 陳昌治 woodblock edition); each identity card links to the
relevant Commons page and lists status, sequence, kind, juan/page/side, alignment score and
similarity.

漢典 gap fills carry their own provenance record under `glyph.zdic` (never a CCZ record, and
never present on another tier): mirror `sourceId`, 漢典 page URL, image URL, `sourceImageId`,
SHA-256 of the cleaned mirrored SVG, SHA-256 of the original 漢典 image, `capturedAt`
(2026-10-22), the mirror's watermark-removal record, `form` (`buci` 部次 for 149, `guwen` 古文
for `U+3D007` 𠄞 and `U+3D010` 𠄟; no 籀文 among the fills), `book`, and `sharedWith` for the
68 shared-byte rows. For example `U+3D06C` 皇 uses image `27_7687` (`說文‧王部`, `27_7687.svg`)
and shares its bytes with `U+3D06B` 𦤃, so it is not an independent drawing for 皇. The
inspector shows all of this, including both hashes and links to the 漢典 page, the 漢典 image
and the mirror SVG at the pinned commit.

To hide provisional and unverified glyphs, turn off **Show provisional & unverified**.
Provisional Kaiyuan glyphs are replaced by a `P` box and 漢典 glyphs by a slate `Z` box;
reviewed, LXGW and no-asset placeholders are unaffected. The inspector keeps showing the same
identity and provenance, so hiding a drawing never hides the mapping.

## Using the interface

- **Language toggle** — the header always shows the native labels `中文` / `English` (with
  `lang="zh-Hant"` / `lang="en"` on the buttons) in both UI modes, so a monolingual visitor can
  recognise their own language. Chinese (`zh-Hant`, `小篆圖譜`) is the default; switching to
  English updates the document title, description, `<html lang>`, visible UI, ARIA labels and
  tooltips, placeholders (`缺` ↔ `∅`), and the inspector's provenance explanations without
  resetting the current input. The choice is saved in `localStorage` under
  `seal-script-atlas.lang`; an invalid or empty stored value falls back to Chinese. Code
  points, font family names, licence files and Chinese example/reading text do not change.
- **Input text** — free text area; Traditional Chinese is recommended and all three examples
  are Traditional:
  - `千字文 · 開篇` — 32 glyph cells: 23 direct, 9 variant, 0 context, 0 missing;
    tiers 12 LXGW, 5 approved, 15 provisional, 0 zdic, 0 none.
  - `歧義與缺字` — `皇后在後宮梳頭髮；乾杯！玻璃碎了。` — 10 direct, 1 context, 3 missing
    (了 needs context; 杯, 玻 and 璃 are unattested); tiers 1 reviewed, 9 provisional,
    1 zdic (皇 `U+3D06C` in 皇后), 0 none. Use this preset to see the 漢典 tier and its
    inspector box.
  - `說文解字 · 序` — 17 direct, 1 variant, 1 context, 3 missing
    (including `於`/`俯` alongside `之 → 𡳿`); tiers 7 LXGW, 1 reviewed, 11 provisional, 0 zdic.
- **Seal strip** — click any tile to inspect it. Each tile shows the glyph or placeholder
  (`缺` for missing, `?` for an unattested default with/inside a partial reading), the reading
  label, status/tier dots, a `!` badge when context is needed, a `P` badge for provisional
  glyphs and a `Z` badge for unverified 漢典 glyphs. The reading line below is the
  concatenated default transcription and preserves line breaks.
- **Inspector** (sticky sidebar on wide screens, stacked below on mobile):
  1. hero glyph, position, input → transcription chain, status and code chip;
  2. explanatory note and “Why this needs context / Why this is flagged / Why this is missing”;
  3. **Resolution path** — all ST candidates with code-point labels, including variant
     transcriptions such as `荒 U+8352 → 𮎰 U+2E3B0 → U+3D272`, tagged attested /
     partly attested / unattested / variant transcription;
  4. **Historical identity** cards — code point and Seal character, modern referent, radical,
     tier, glyph provenance (LXGW; CCZ record + Commons link; or the 漢典 provenance box with
     source ID, 部次/古文 form, licence, capture and watermark-removal note, shared-image list,
     both SHA-256 hashes and links to the 漢典 page, 漢典 image and mirror SVG), and the four
     edition witnesses (THX 藤花榭本, CCZ 陳昌治本, QJZ 祁寯藻本《繫傳》, DYC 經韻樓本段玉裁注);
  5. **Alternative readings** — identity cards for the identities reachable only through
     other candidates.
- **Copy buttons** — “Copy seal text” copies the projected Seal characters (with the typed
  character where a position did not resolve); “Copy reading” copies the transcription text;
  “Copy link” copies the current shareable URL and shows localized confirmation.
- **Share, URL state and print** — the URL tracks input text (`text`), language (`lang=en`),
  the provisional/unverified toggle (`prov=0`) and the selected cell (`cell=tN:M`) via
  `history.replaceState`, omitting default values so the clean site URL stays canonical.
  `lang`, `prov` and `cell` with invalid values are ignored and fall back to defaults.
  “Print / save PDF” opens the browser print dialog with a print stylesheet that hides
  interactive controls and keeps the reading, result and inspector legible.
- **Webfont failure handling** — each tier's font chunks are requested only when a rendered
  glyph (in the result or the selected cell's identities/alternatives) needs that chunk. If a
  chunk fails, only glyphs in that chunk become labelled tier-letter placeholders
  (`L`/`R`/`P`/`Z`) with localized aria/title/sr text, and an alert names the failed tiers and
  offers “Retry loading fonts”. Retry re-requests failed chunks only on explicit click;
  because a failed CSS-connected `FontFace` is terminal, it registers a fresh `FontFace` with
  a `?retry=<timestamp>` URL and the chunk's `unicodeRange` so a recovered network can
  succeed. A webfont failure is never silently replaced by a system-font lookalike.
- **Accessibility** — a “Skip to main content” link is the first Tab stop, focus-visible
  outlines apply to interactive controls, the summary and status regions use `aria-live`,
  reduced-motion preferences are respected, and the print stylesheet is dedicated to print.
- **Examples and notes** — the collapsed “How to read this atlas” card repeats the tier and
  flag rules and links to the five licence texts (Unicode v3, OpenCC Apache-2.0, LXGW Seal
  OFL 1.1, Kaiyuan OFL 1.1, 漢典 CC0 1.0); the footer repeats the `U+3D06D` caveat.

## Datasets, fonts and licences

### Used and redistributed

| Source | Pin | Licence | What is bundled |
| --- | --- | --- | --- |
| [Unicode `SealSources.txt`](https://www.unicode.org/Public/18.0.0/ucd/SealSources.txt) | Unicode 18.0.0 (2026-06-03) | Unicode License v3 | 11,328 identities: code point, radicals, THX/CCZ/QJZ/DYC source IDs, attestation counts |
| [OpenCC](https://github.com/BYVoid/OpenCC) `STPhrases`, `STCharacters`, `SealVariants`, `SealCharacters`, `CJK_Compatibility_Ideographs`, `@reverse-prefer` | `553a89715de7a5dabcd5706b8987179e7fe82eec` (after 1.4.2; adds Unicode 18.0 Seal data) | Apache-2.0 | Compact JSON candidate tables and reverse lookup (inside `src/data/seal-data.json`) |
| [LXGW Seal](https://github.com/lxgw/LxgwSeal) | `2b1d01195168110b9a8f3a8abaff844ff22fa716` | SIL OFL 1.1; Reserved Font Names + explicit web-only subset permission | `public/fonts/lxgw-seal-web.woff2` (1 chunk, 165 glyphs, 43,728 B) |
| [Kaiyuan Small Seal Font](https://github.com/frankslin/kaiyuan-small-seal-font) `glyphs/*.svg`, `data/approved.csv`, `data/provenance/glyphs.csv` | `97433695858330ec9fdb7de9c4604da2f635eba6` | SIL OFL 1.1 (official OFL 1.1 text + upstream copyright line + addendum; upstream `OFL.txt` itself is non-official and not shipped — see `THIRD_PARTY_NOTICES.md` §4) | `seal-atlas-reviewed*.woff2` (10 chunks, 1,160 glyphs, 1,107,652 B total; starter 131 glyphs 109,908 B), `seal-atlas-provisional*.woff2` (76 chunks, 9,658 glyphs, 9,684,620 B total; starter 150 glyphs 115,436 B), per-glyph provenance |
| [漢典 (zdic.net) 小篆 gap fills](https://github.com/changweihua/hanzi-glyphs-svg) via the `changweihua/hanzi-glyphs-svg` seal layer (`glyphs/seal/<cp>.svg`, `index.csv`, `provenance/seal.jsonl`) | `0760adbb5ec94dca127dcffbdafcc94321e026dd` | CC0 1.0 Public Domain Dedication (漢典 書法 works; mirror seal layer only, the repository as a whole is not CC0) | `public/fonts/seal-atlas-zdic.woff2` (151 glyphs, 101,020 B), per-glyph `zdic` provenance, `public/licenses/Zdic-CC0.txt` |
| [Wikimedia Commons](https://commons.wikimedia.org/) scans of 陳昌治本《說文解字》 | referenced by title, not downloaded | Public-domain scans; Commons terms | 8 file titles + locators; links only |

Data totals in `src/data/seal-data.json` (2.66 MB): 11,328 identities, 11,231 modern
referents, 49,312 `STPhrases` keys (133 with multiple candidates; maximum key length 12),
4,013 `STCharacters` keys (277 with multiple candidates), 1,080 `SealVariants` keys,
4 reverse preferences, 1,002 compatibility mappings. Attestation counts: THX 11,328,
CCZ 11,090, QJZ 10,703, DYC 10,683. `src/data/glyphs.json` (1.92 MB) holds the glyph tiers,
CCZ provenance and the `zdic` provenance for the 151 fills. `meta` records the pins and
counts, including `zdicRows` 10,591, `zdicFills` 151, `zdicShared` 68 and `zdicGuwen` 2.
`src/data/font-chunks.json` (27,260 B) is the generated runtime manifest (`version`, `chunkSize` 128,
tier families and per-chunk `file` / CSS `unicodeRange` / `glyphCount`), and
`src/font-faces.css` (38,649 B) contains the generated `@font-face` rules imported by
`src/styles.css`.

### Evaluated and rejected / not used

| Candidate | Licence / issue | Decision |
| --- | --- | --- |
| Seal Sans (Ghimist), 11,328 glyphs | AGPL-3.0; upstream README describes its glyphs as AI-drafted and crude | Rejected |
| Chongxi Seal (中研院小學堂), 11,596 glyphs | CC BY-ND 3.0 TW — no derivatives, blocks subsetting into a web font; keyed to modern characters | Rejected |
| 全字庫說文解字, 6,721 glyphs | Open Government Data License v1; incomplete coverage; keyed to modern/CNS code points | Not used |
| Seal Hanzi (Richard S. Cook), 11,246 | Proprietary | Rejected |
| BeiShiDa Shuowen XiaoZhuan, 11,101 | No clear public licence / provenance | Rejected |
| Unicode 18 code-chart font, 11,328 | Not redistributable as a font | Reference only, not extracted |
| `zhouyongh/hanzi-glyphs` @ `4c8dd2fe9ecb23bc6bd0c67a7cd55002e78bc836` (seal layer) | CC0 per row; its 10,591 漢典 files are byte-identical to the mirror above and its 19 extra `xxt-xiaozhuan` files are auto-traced from 小學堂 PNGs with an extra underlying-font caveat | Not used: adds 0 primary gap fills, only 5 secondary gaps |
| Multi-script layers of both packages (oracle bone, bronze, clerical, Chu, Qin, guwen, modern fonts) | Out of scope and not fetched; 小篆 only | Not used |
| [`shuowenjiezi/shuowen`](https://github.com/shuowenjiezi/shuowen) @ `6553a350763ce4feca2c5d1cc2cad7e594dc2975` | Apache-2.0; 9,833 entries, 1,253 variants | **Evaluated and deferred.** `seal_character` is a synthetic CJK sequence (11,086 rows / 11,082 unique values, 4 duplicate values, 35 gaps in the sequence), not Unicode Seal code points; head/index matching covers only 8,652/11,328 identities by head (9,775/11,328 with indexes), with ambiguity for multi-identity characters. See `docs/shuowen-glosses-evaluation.md`. |

Details of the 漢典 layer evaluation (overlap, duplicates, licence, quality) are in
`docs/audit-hanzi-glyphs.md`; the Shuowen gloss/label evaluation and deferral are in
`docs/shuowen-glosses-evaluation.md`.

Licence constraints that shaped the build:

- Code is MIT. Derived data keeps the Unicode v3 and Apache-2.0 notices; LXGW and
  Kaiyuan-derived fonts stay under OFL 1.1, and the 漢典-derived font is CC0 1.0. Full texts
  are shipped in `public/licenses/` and reproduced/referenced in `THIRD_PARTY_NOTICES.md`.
- LXGW Seal permits modified versions (including WOFF2 web subsets) to keep the reserved
  names only when delivered solely as web fonts and not as installable desktop fonts. The
  build ships the subset only as a site asset; CSS exposes it through the alias
  `Seal Atlas LXGW`; no desktop font is offered.
- Kaiyuan's glyph sources are OFL 1.1 per upstream's written statements. Upstream's own
  `OFL.txt` is a rewritten, non-official text (no root `LICENSE`, scripts' licence undecided,
  Reserved Font Name undecided), so it is **not** shipped: the build emits
  `Kaiyuan-OFL.txt` from the official SIL OFL 1.1 body (pinned template, SHA-256 verified),
  the upstream copyright line and a Seal Atlas addendum. The two derived fonts use new family
  names; only glyph SVG sources and provenance metadata are used, converted with this
  project's own script.
- 漢典 書法 works are dedicated to the public domain under CC0 1.0. Only the mirror's seal
  layer is used (the mirror's root `LICENSE` covers a separate oracle-bone batch and is not
  CC0), and only the 151 pinned fill SVGs are fetched. They are the lowest glyph tier, clearly
  labelled unverified, never override LXGW or Kaiyuan, and 68 shared-byte rows carry a
  shared-image note.
- Provisional and unverified status are therefore both editorial and licence-driven
  safeguards: every non-approved Kaiyuan trace and every 漢典 fill is labelled and can be
  hidden.

See `THIRD_PARTY_NOTICES.md` for file-level detail, modification notes and copyright lines.

### Runtime loading and payload

- The bulky lookup tables (`seal-data.json` + `glyphs.json`) are bundled by Vite into an async
  `data-*.js` chunk that the app imports after the small interface shell paints. The shell
  shows a localized loading state and a retryable error if that chunk fails to load. The
  main entry JS no longer carries the dictionary data.
- Fonts are separate static WOFF2 assets under distinct `@font-face` families, split into
  CSS `unicode-range` chunks for the two large Kaiyuan tiers so the browser fetches only the
  glyph ranges actually rendered. `lxgw` (165 glyphs) and `zdic` (151 glyphs) stay single
  files. `reviewed` is split into a 131-glyph starter plus nine chunks of at most 128 glyphs;
  `provisional` is split into a 150-glyph starter plus 75 chunks of at most 128 glyphs (last
  chunk 36). The starter chunk contains every glyph of the tier whose modern referent appears
  in the bundled preset texts, plus glyphs for the tier's top 128 modern referents ranked by a
  deterministic score derived only from the pinned OpenCC tables (single-character mappings
  weighted 10, phrase mappings 1, variants 2, with each modern referent counted once; ties
  break by code point). This is a deterministic coverage proxy, not a corpus frequency list.
  Remainder chunks are sorted by code point. Starter chunks keep the original filenames
  `seal-atlas-reviewed.woff2` / `seal-atlas-provisional.woff2`; remainder chunks are
  `seal-atlas-{tier}.part-001.woff2`, etc. `scripts/build_assets.py` writes
  `src/data/font-chunks.json` and the generated `src/font-faces.css` (imported by
  `src/styles.css`), and `data:verify` checks coverage, disjointness, naming and CSS/manifest
  agreement.
- At runtime `fontStatus.ts` parses the manifest ranges and requests only the chunks covering
  glyphs currently rendered (result cells plus the selected inspector cell's identities and
  alternatives). A chunk failure affects only glyphs in that chunk, while the alert names the
  affected tier(s); retry registers one fresh `FontFace` per failed chunk with
  `?retry=<timestamp>` and the same `unicodeRange`. A failed webfont is never silently
  replaced by a system-font lookalike.
- **Measured payload effect (local uncompressed static server, default landing view).**
  Before chunking, first load transferred 15,138,209 B in total, including 10,407,496 B of
  fonts (LXGW 43,728 B + reviewed 1,073,088 B + provisional 9,290,680 B; 3 font requests).
  After chunking, the default first load transferred **5,679,945 B** (5,676,345 B encoded
  bodies; 12 resources) — a **62.5% reduction** — with **8 font requests totalling 886,828 B
  transfer / 884,428 B encoded bodies** (LXGW + reviewed starter + one reviewed part +
  provisional starter + four provisional parts), a **91.5% reduction in font bytes**. The
  漢典 font is still not fetched on the default preset; the `歧義與缺字` preset transfers
  5,782,147 B including its 101,020 B `zdic` file, and `說文解字 · 序` 5,680,827 B. The
  remaining bulk is the 4,401.17 KB (825.68 KB gzip) lazy lookup-table chunk.
  `npm run payload:check` enforces the default budget in CI (`total ≤ 6.5 MiB`,
  `font transfer ≤ 1.5 MiB`, `font requests ≤ 16`, `largest font chunk ≤ 256 KiB`, no
  `zdic` request and a loaded lazy data chunk), and `npm run data:verify` guards the chunk
  manifest/CSS/WOFF2 invariants.

## Verification

- **`npm run data:verify`** — 155 checks when the pinned source cache is present
  (`SEAL_RESEARCH_DIR` or `.cache/seal-research`), 115 without it. It checks identity count,
  range, sorting, source counts and fields, `U+3D06D`/`U+3D068` handling, dictionary shapes
  and position preservation, variant targets, preference targets, compatibility mappings,
  glyph tiers against provenance status, CCZ row metadata, the `zdic` tier shape (provenance
  only under `glyph.zdic` on `zdic` rows, no CCZ record, primary-only fills, 68 shared / 2
  古文), pinned `zdic` counts and pin, the chunk manifest (`version`, `chunkSize`, families,
  filenames, per-chunk `glyphCount` and CSS `unicodeRange` coverage/disjointness, preset glyphs
  in starter chunks), exact WOFF2 file set/magic for all 88 chunks, generated
  `src/font-faces.css` agreement with the manifest and `src/styles.css` importing it, official
  SIL OFL 1.1 composition of `Kaiyuan-OFL.txt` (and that the upstream non-official file is
  not reproduced) and the `Zdic-CC0.txt` contents. With the cache it also re-derives
  identities and all dictionary tables from the pinned upstream files, recomputes the glyph
  tiers, and cross-checks the 漢典 manifest, `index.csv`, `provenance/seal.jsonl`, the 151
  cached SVGs (hash, source fields, shared-image map) and that no `zdic` fill has a Kaiyuan
  SVG.
- **`npm test`** — 39 tests: 25 engine/data tests (dataset invariants; `天地玄黄`; phrase
  matching; `后`/`皇后`/`后面`; `发`/`头发`; Traditional `後`/`髮`/`乾` direct versus shared
  `了`; `萬`/`面`/`小`; `万`; `干`; `干杯`; `了`; `玻璃`; punctuation, whitespace, newlines;
  `U+F900`; `@reverse-prefer`; `U+3D06D` vs `王`; glyph tier mapping including the `zdic`
  tier; 漢典 provenance, form labels and shared-image notes; gap-fill only / never-override
  checks; determinism and non-Han pass-through; default inspector cell; preset counts and
  tiers), 7 i18n tests covering the default language and storage fallback, native
  `中文`/`English` toggle labels in both UI languages, tier/status labels, localized reason
  rendering, data-origin localization, document metadata and localized presets/UI copy, and
  7 polish tests covering share-URL parsing/building, invalid-parameter fallback, omission of
  defaults, chunk-aware webfont status transitions, per-chunk failure isolation, forced retry
  with fresh cache-busting `FontFace` objects and empty-match failure.
- **Production build** — `dist/index.html` 0.81 KB (gzip 0.56 KB), CSS 68.75 KB (gzip
  16.19 KB; the generated `unicode-range` rules add ~34 KB raw / ~8.5 KB gzip), main JS
  321.40 KB (gzip 101.67 KB), async data chunk 4,401.17 KB (gzip 825.68 KB), 88 font chunk
  files totalling 10,937,020 B (LXGW 43,728 B; reviewed 10 chunks 1,107,652 B; provisional 76
  chunks 9,684,620 B; 漢典 101,020 B, loaded only when a `zdic` glyph is shown), five licence
  texts, `favicon.svg`. Only the needed chunks are requested at runtime. The lookup tables
  are split out of the entry chunk so the interface shell paints before they are parsed.
- **Browser checks** — `npm run test:e2e` runs a bilingual Playwright suite (headless
  Chromium; locally Edge/Chrome fallback is used if bundled Chromium is absent): **363
  assertions** with no console errors, page errors, failed requests or HTTP ≥400 responses.
  It covers, in both Chinese (default) and English: the full
  header/toggle/input/presets/strip/legend/about/inspector chrome and ARIA labels; native
  `中文` / `English` toggle labels in both modes; a no-UI-language-leak check in each
  direction (English UI strings in Chinese mode, Chinese UI labels and raw `漢典`/`汉典` in
  English mode, with the intentional native `中文` toggle label excepted); document title,
  meta description and `<html lang>`; provisional & unverified
  toggle (P/Z placeholders and badges); the 漢典 tier and its localized provenance for 皇
  `U+3D06C` on the `歧義與缺字` preset; inspector output for `了`, Simplified `干` / `干杯`,
  `玻璃` (`缺` vs `∅` placeholders), `玉`/`王`, `萬`, `U+F900`, no-asset `玊`,
  copy-to-clipboard behaviour, copy-link feedback, shareable URL round-trip/reload and
  malformed-parameter fallback, print invocation, five licence links and their contents, a
  390 px mobile viewport with no horizontal overflow, `/atlas/` sub-path hosting with all
  fonts and licence links resolving, persistence across reloads in both directions, live
  re-localization preserving input, invalid/blank stored-language fallback to Chinese, a live
  language switch under the sub-path deployment, skip-link/focus/live-region accessibility
  checks, and a simulated broken-webfont run that verifies the alert, labelled placeholders,
  failed retry while still broken and recovery after the fault is removed (with chunked
  fonts, the broken request route fails every chunk). The same suite runs in CI's `e2e` job
  on every push and pull request, after `npm run payload:check`.

## Project structure

```text
.
├─ .github/workflows/
│  ├─ ci.yml                     # verify, unit tests, build and Playwright E2E on pushes/PRs
│  └─ pages.yml                  # build and deploy to GitHub Pages on main
├─ docs/
│  ├─ TECHNICAL_PLAN.md          # pre-implementation plan (reconciled with final build)
│  ├─ audit-hanzi-glyphs.md      # 漢典 layer audit + Kaiyuan licence finding (dated record)
│  └─ shuowen-glosses-evaluation.md # Shuowen gloss/label evaluation and deferral (dated)
├─ e2e/
│  ├─ e2e.mjs                    # runner: start server, run suites, write e2e/artifacts
│  ├─ e2e-lib.mjs                # portable URLs, browser launch, helpers, report model
│  └─ e2e-*.mjs                  # zh/en/flows/persist/mobile/subpath/extras suites
├─ scripts/
│  ├─ fetch_sources.mjs          # pinned downloads → cache (Node 20+, tar, no git)
│  ├─ build_assets.py            # source cache → JSON, font chunks, manifest/CSS, licences
│  ├─ verify_data.mjs            # artifact + upstream cross-checks
│  ├─ check_payload.mjs          # default first-load payload budget against dist/
│  ├─ zdic-fills.json            # pinned 漢典 gap fills (151 paths + SHA-256s) and metadata hashes
│  └─ templates/                 # OFL-1.1.txt (official, pinned), Kaiyuan-OFL-note.txt, Zdic-CC0.txt
├─ src/
│  ├─ data/seal-data.json        # identities, candidate tables, prefer, compat, meta
│  ├─ data/glyphs.json           # tiers, CCZ provenance, zdic provenance, Commons title index
│  ├─ data/font-chunks.json      # generated unicode-range chunk manifest
│  ├─ font-faces.css             # generated @font-face rules imported by styles.css
│  ├─ lib/engine.ts              # deterministic resolution, statuses, alternatives
│  ├─ lib/i18n.ts                # zh/en metadata, labels, reasons, provenance copy, storage
│  ├─ lib/types.ts               # data + view-model contracts
│  ├─ lib/data.ts                # lazy-loaded JSON bundle + singleton index
│  ├─ lib/fontStatus.ts          # chunk-aware webfont state, retry and placeholder support
│  ├─ lib/links.ts               # Commons URL helper kept outside the async data chunk
│  ├─ lib/urlState.ts            # shareable URL parse/build with safe fallbacks
│  ├─ lib/labels.ts, presets.ts
│  ├─ components/RichText.tsx    # safe <strong>/<code> renderer for internal i18n strings
│  ├─ components/SealGlyph.tsx   # tier → webfont / placeholder / font-error placeholder
│  ├─ components/GlyphStrip.tsx  # output tiles, badges, reading line
│  ├─ components/DetailPanel.tsx # inspector: chain, identities, provenance, alternatives
│  ├─ App.tsx, styles.css, main.tsx
├─ tests/engine.test.ts          # Vitest engine/data suite (25 tests)
├─ tests/i18n.test.ts            # Vitest i18n suite (7 tests)
├─ tests/polish.test.ts          # Vitest share-state + webfont-status suite (7 tests)
├─ public/fonts/*.woff2          # 88 derived web-font chunks (copied to dist/fonts)
├─ public/licenses/*.txt         # five third-party licence texts (copied to dist/licenses)
├─ LICENSE                       # MIT (code only)
├─ THIRD_PARTY_NOTICES.md
└─ README.md
```

## Known limitations and unresolved issues

- **Post-Shuowen characters are absent.** Common characters such as `玻`, `璃`, `於` and `俯`
  have no entry in the bundled data; the app reports them as missing rather than synthesising
  a form. Coverage stops at Unicode 18.0's 11,328 Seal identities.
- **Not a semantic parser.** Traditional input avoids most merged-character ambiguity up
  front, but both scripts pass through the same OpenCC candidate tables: Simplified
  characters with several historical equivalents (`后`, `发`, `干`, `了`, `余`, `里`, `只`,
  `云`, `系` …) and shared characters (`了`, `象`, `杯`) stay flagged unless a lexicalised
  phrase resolves them. `干杯` is found as a phrase candidate `乾杯` but is only partly
  attested, so it remains context-needed. Phrase status is token-level, so a variant inside a
  phrase marks all cells of that phrase visually (see “Phrase-level note”).
- **Glyph review is incomplete.** Reviewed coverage is LXGW (165) plus approved Kaiyuan
  traces (1,160); 9,658 identities rely only on provisional Kaiyuan traces, 151 on unverified
  漢典 gap fills (68 of which share image bytes with another 漢典 row, and 2 are 古文 rather
  than 部次 forms), and 194 have no glyph asset at all. Reviewing or replacing these drawings
  is scholarly/editorial work not settled by this app.
- **Single visual witness.** The bundled glyphs are CCZ scans (Kaiyuan), LXGW drawing, and
  漢典 小篆 SVGs. 漢典 provenance is asset-level only (a source image ID, capture time and
  watermark-removal record; no edition, juan or page), and shared-byte rows are not
  independent witnesses. THX, QJZ and DYC exist here only as textual source IDs; their page
  images/vectors are not bundled. CCZ witness absence is shown as `—` on the identity card.
- **No Shuowen glosses or 正篆 / 重文 classification.** Unicode's data does not mark headword
  vs variant status; the UI avoids claiming it (“Preferred for this transcription”, “Also
  read as this transcription”). The 漢典 `form` field only repeats what the mirror records
  (`說文‧X部` is shown as 部次, not as an independently confirmed 正篆 label).
  `shuowenjiezi/shuowen` (Apache-2.0) was evaluated on 2026-12-29: its 9,833 entries all have
  explanations, but `seal_character` is a synthetic CJK sequence (11,086 entry/variant rows,
  11,082 unique values, 4 duplicate values, 35 gaps; a naive code-point offset diverges from
  Unicode Seal identities after the first few entries), not Unicode Seal code points, and
  `wordhead`/`indexes` matching covers only 8,652 / 9,775 of our 11,328 identities (with
  ambiguity for multi-identity characters). Glosses and 正篆/重文 labels remain deferred until
  an authoritative deterministic identity mapping exists. See
  `docs/shuowen-glosses-evaluation.md`.
- **Gaps in upstream data.** OpenCC's dictionaries cover what they cover: e.g. `杯` and `瞭`
  have no identities, and the `干` default (`幹`) is unattested. These are reported, not
  patched. `kSEAL_MCJK` and `kSEAL_Rad` are provisional Unicode properties; `U+3D06D` is the
  known conflict and is documented. The OpenCC pin is a development commit after 1.4.2
  rather than a tagged release, so the pin must be updated deliberately using the OpenCC
  pin-update checklist above.
- **Licence follow-up.** Kaiyuan upstream has no root `LICENSE`, its `glyphs/**` has no
  directory-level licence mark, its own `OFL.txt` is non-official, the pipeline scripts'
  licence and the Reserved Font Name are undecided. Our shipped `Kaiyuan-OFL.txt` is the
  official OFL 1.1 text plus the upstream copyright line and an addendum recording this; only
  glyph sources and metadata are used. Filing an upstream issue asking for a proper licence
  file remains an optional follow-up and has not been done. Only the 漢典 seal layer of the
  mirror is CC0 (the repository root is not); 漢典 cannot dedicate third-party rights. LXGW's
  reserved-name permission and both mirrors' terms must be rechecked whenever the pins
  change. The derived WOFF2 files are for web delivery only.
- **Payload and webfont size.** The lookup tables are split into an async data chunk
  (4,401.17 KB raw / 825.68 KB gzip, loaded on startup after the shell paints) rather than
  the entry chunk, and the two large Kaiyuan tiers are split into `unicode-range` WOFF2
  chunks so only chunks covering rendered glyphs are fetched (default landing view: 8 font
  requests / 884,428 B encoded bodies; total 5,676,345 B encoded bodies on an uncompressed
  local server). The full font set is still 10.94 MB on disk, the lookup-table chunk remains
  the single largest first-load cost, and unusual inputs covering many glyph ranges can still
  request several chunks; `npm run payload:check` guards the default budget in CI, and further
  data trimming or deferring provisional chunks until the toggle is enabled could reduce it
  more.
- **Bilingual copy maintenance.** All UI strings live in `src/lib/i18n.ts` and both
  languages are covered by unit and browser tests, but any new UI string must be added to
  both `zh` and `en` maps (TypeScript enforces the shape). The toggle labels are deliberately
  always `中文` / `English` (with `lang` attributes) in both UI languages; only the group
  label is localized. English source-data labels keep a few Chinese glyphs where they quote
  the data itself (e.g. the `Shuowen · 王 radical` book label, example texts and readings).
- **Browser coverage and new code points.** Unicode 18.0 Seal characters are not in system
  fonts; the app relies on the bundled webfonts. In browsers supporting the CSS Font Loading
  API and `FontFace`, a failed tier download is detected, shown as labelled placeholders with
  an explicit retry, and never silently replaced by a system font. Environments without those
  APIs are treated as loaded and fall back to normal CSS font loading; the retry path also
  depends on `FontFace` being available.

## Primary references

- Unicode 18.0.0 UCD (`SealSources.txt`): <https://www.unicode.org/Public/18.0.0/ucd/>
- UAX #60, Unicode Small Seal Database: <https://www.unicode.org/reports/tr60/tr60-3.html>
- Unicode 18.0.0 core specification: <https://www.unicode.org/versions/Unicode18.0.0/>
- Seal block code chart: <https://www.unicode.org/charts/PDF/U3D000.pdf>
- Unicode License v3: <https://www.unicode.org/license.txt>
- OpenCC: <https://github.com/BYVoid/OpenCC>
- Kaiyuan Small Seal Font: <https://github.com/frankslin/kaiyuan-small-seal-font>
- LXGW Seal: <https://github.com/lxgw/LxgwSeal>
- 漢典 (zdic.net): <https://www.zdic.net/> · terms: <https://www.zdic.net/terms/>
- 漢典 小篆 mirror: <https://github.com/changweihua/hanzi-glyphs-svg>
- Official SIL OFL 1.1: <https://openfontlicense.org/documents/OFL.txt>
- Shuowen text data (evaluated 2026-12-29, deferred): <https://github.com/shuowenjiezi/shuowen> · notes in `docs/shuowen-glosses-evaluation.md`
