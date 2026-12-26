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

The interface is bilingual: **Traditional Chinese is the default** (`小篆圖譜`), and an
`中文 / 英文` toggle switches the whole interface to English (example texts stay Chinese).
The choice is persisted in `localStorage` (`seal-script-atlas.lang`); invalid stored values
fall back to Chinese.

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
npm run dev        # local dev server (http://localhost:5173)
npm test           # 32 Vitest checks over the engine, bundled data and i18n (25 + 7)
npm run build      # tsc -b && vite build → dist/
npm run preview    # serve the production build (http://localhost:4173)
```

The build uses a relative base (`base: "./"`), so `dist/` can be served from any static host,
including a sub-path such as `https://example.org/atlas/`.

### Regenerating data and fonts

Only needed when changing pins, mappings, or glyph assets.

Prerequisites for regeneration: Python 3.10+ with
`pip install "fonttools[woff]"` (tested with fontTools 4.63 + brotli), `tar` on `PATH`
(bsdtar or GNU tar), and network access for the first fetch.

```bash
npm run data:fetch                  # download pinned sources into .cache/seal-research
npm run data:build                  # rebuild JSON + fonts + licences (a few minutes)
npm run data:build -- --data-only   # rebuild src/data/*.json only (fast, no fonts)
npm run data:verify                 # 132 integrity checks (92 without the source cache)
```

Environment variables:

- `SEAL_RESEARCH_DIR` — override the source cache directory (default `.cache/seal-research`).
- `SEAL_BROTLI_QUALITY` — WOFF2 Brotli quality for the Kaiyuan-derived fonts (default `9`;
  upstream fontTools defaults to 11, which is impractical on the 9,658-glyph font).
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
subset.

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
- Copies either the Seal text or the transcription/reading text.
- Provides a fully bilingual interface — Traditional Chinese by default, English on demand —
  with a persistent header toggle; example texts remain Chinese in both languages, and all
  data provenance (CCZ records, 漢典 gap fills, witness notes) is presented in the chosen
  language while the underlying JSON stays untouched.

**Does not (by design, in this slice)**

- Invent a glyph, or substitute a modern or seal-style character for an unattested one.
- Semantically disambiguate arbitrary context. Disambiguation is limited to OpenCC's
  lexicalised phrase dictionaries; everything else is flagged where candidates disagree.
- Certify a drawing as calligraphically authentic or as an edition-level witness, or label
  an identity as 正篆 vs 重文.
- Provide visual witnesses for THX, QJZ or DYC (they are textual witnesses only here), or
  export layouts, PDFs or images.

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
| `lxgw` | Present in the pinned LXGW Seal font (preferred reviewed glyph) | 165 | Rendered from `lxgw-seal-web.woff2`, labelled **LXGW Seal** |
| `reviewed` | Kaiyuan approved CCZ scan trace, not covered by LXGW | 1,160 | Rendered from `seal-atlas-reviewed.woff2`, labelled **Kaiyuan · approved** |
| `provisional` | Kaiyuan trace with provenance status `aligned` or `manual`, not covered by LXGW | 9,658 (9,636 aligned + 22 manual) | Rendered from `seal-atlas-provisional.woff2`, dashed edge, **P** badge, amber tier dot; can be hidden |
| `zdic` | 漢典 (zdic.net) 小篆 gap fill mirrored by `changweihua/hanzi-glyphs-svg`, CC0-1.0, **unverified**; applied only where the four tiers above are absent (all 151 are primary identities) | 151 (149 部次 + 2 古文; 68 share image bytes with another 漢典 row) | Rendered from `seal-atlas-zdic.woff2`, dotted slate edge, **Z** badge and slate tier dot; labelled **漢典小篆 · unverified**; hidden with the same toggle |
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

- **Language toggle** — the header shows `中文` / `英文` in Chinese mode and `Chinese` /
  `English` in English mode. Chinese (`zh-Hant`, `小篆圖譜`) is the default; switching to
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
  character where a position did not resolve); “Copy reading” copies the transcription text.
- **Examples and notes** — the collapsed “How to read this atlas” card repeats the tier and
  flag rules and links to the five licence texts (Unicode v3, OpenCC Apache-2.0, LXGW Seal
  OFL 1.1, Kaiyuan OFL 1.1, 漢典 CC0 1.0); the footer repeats the `U+3D06D` caveat.

## Datasets, fonts and licences

### Used and redistributed

| Source | Pin | Licence | What is bundled |
| --- | --- | --- | --- |
| [Unicode `SealSources.txt`](https://www.unicode.org/Public/18.0.0/ucd/SealSources.txt) | Unicode 18.0.0 (2026-06-03) | Unicode License v3 | 11,328 identities: code point, radicals, THX/CCZ/QJZ/DYC source IDs, attestation counts |
| [OpenCC](https://github.com/BYVoid/OpenCC) `STPhrases`, `STCharacters`, `SealVariants`, `SealCharacters`, `CJK_Compatibility_Ideographs`, `@reverse-prefer` | `553a89715de7a5dabcd5706b8987179e7fe82eec` (after 1.4.2; adds Unicode 18.0 Seal data) | Apache-2.0 | Compact JSON candidate tables and reverse lookup (inside `src/data/seal-data.json`) |
| [LXGW Seal](https://github.com/lxgw/LxgwSeal) | `2b1d01195168110b9a8f3a8abaff844ff22fa716` | SIL OFL 1.1; Reserved Font Names + explicit web-only subset permission | `public/fonts/lxgw-seal-web.woff2` (165 glyphs, 43.7 KB) |
| [Kaiyuan Small Seal Font](https://github.com/frankslin/kaiyuan-small-seal-font) `glyphs/*.svg`, `data/approved.csv`, `data/provenance/glyphs.csv` | `97433695858330ec9fdb7de9c4604da2f635eba6` | SIL OFL 1.1 (official OFL 1.1 text + upstream copyright line + addendum; upstream `OFL.txt` itself is non-official and not shipped — see `THIRD_PARTY_NOTICES.md` §4) | `seal-atlas-reviewed.woff2` (1,160 glyphs, 1.07 MB), `seal-atlas-provisional.woff2` (9,658 glyphs, 9.29 MB), per-glyph provenance |
| [漢典 (zdic.net) 小篆 gap fills](https://github.com/changweihua/hanzi-glyphs-svg) via the `changweihua/hanzi-glyphs-svg` seal layer (`glyphs/seal/<cp>.svg`, `index.csv`, `provenance/seal.jsonl`) | `0760adbb5ec94dca127dcffbdafcc94321e026dd` | CC0 1.0 Public Domain Dedication (漢典 書法 works; mirror seal layer only, the repository as a whole is not CC0) | `public/fonts/seal-atlas-zdic.woff2` (151 glyphs, 101,020 B), per-glyph `zdic` provenance, `public/licenses/Zdic-CC0.txt` |
| [Wikimedia Commons](https://commons.wikimedia.org/) scans of 陳昌治本《說文解字》 | referenced by title, not downloaded | Public-domain scans; Commons terms | 8 file titles + locators; links only |

Data totals in `src/data/seal-data.json` (2.66 MB): 11,328 identities, 11,231 modern
referents, 49,312 `STPhrases` keys (133 with multiple candidates; maximum key length 12),
4,013 `STCharacters` keys (277 with multiple candidates), 1,080 `SealVariants` keys,
4 reverse preferences, 1,002 compatibility mappings. Attestation counts: THX 11,328,
CCZ 11,090, QJZ 10,703, DYC 10,683. `src/data/glyphs.json` (1.92 MB) holds the glyph tiers,
CCZ provenance and the `zdic` provenance for the 151 fills. `meta` records the pins and
counts, including `zdicRows` 10,591, `zdicFills` 151, `zdicShared` 68 and `zdicGuwen` 2.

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
| `shuowenjiezi/shuowen` | Apache-2.0 | Not used yet; candidate source for glosses and 正篆/重文 labels, needs review |

Details of the 漢典 layer evaluation (overlap, duplicates, licence, quality) are in
`docs/audit-hanzi-glyphs.md`.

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

## Verification

- **`npm run data:verify`** — 132 checks when the pinned source cache is present
  (`SEAL_RESEARCH_DIR` or `.cache/seal-research`), 92 without it. It checks identity count,
  range, sorting, source counts and fields, `U+3D06D`/`U+3D068` handling, dictionary shapes
  and position preservation, variant targets, preference targets, compatibility mappings,
  glyph tiers against provenance status, CCZ row metadata, the `zdic` tier shape (provenance
  only under `glyph.zdic` on `zdic` rows, no CCZ record, primary-only fills, 68 shared / 2
  古文), pinned `zdic` counts and pin, WOFF2 magic/size for all four fonts, official SIL OFL
  1.1 composition of `Kaiyuan-OFL.txt` (and that the upstream non-official file is not
  reproduced) and the `Zdic-CC0.txt` contents. With the cache it also re-derives identities
  and all dictionary tables from the pinned upstream files, recomputes the glyph tiers, and
  cross-checks the 漢典 manifest, `index.csv`, `provenance/seal.jsonl`, the 151 cached SVGs
  (hash, source fields, shared-image map) and that no `zdic` fill has a Kaiyuan SVG.
- **`npm test`** — 32 tests: 25 engine/data tests (dataset invariants; `天地玄黄`; phrase
  matching; `后`/`皇后`/`后面`; `发`/`头发`; Traditional `後`/`髮`/`乾` direct versus shared
  `了`; `萬`/`面`/`小`; `万`; `干`; `干杯`; `了`; `玻璃`; punctuation, whitespace, newlines;
  `U+F900`; `@reverse-prefer`; `U+3D06D` vs `王`; glyph tier mapping including the `zdic`
  tier; 漢典 provenance, form labels and shared-image notes; gap-fill only / never-override
  checks; determinism and non-Han pass-through; default inspector cell; preset counts and
  tiers) plus 7 i18n tests covering the default language and storage fallback, tier/status
  labels, localized reason rendering, data-origin localization, document metadata and
  localized presets/UI copy.
- **Production build** — `dist/index.html` 0.81 KB (gzip 0.56 KB), CSS 32.71 KB (gzip
  7.16 KB), JS 4,684.65 KB (gzip 913.66 KB, including the lookup tables so the app works
  offline), fonts 43,728 B + 1,073,088 B + 9,290,680 B + 101,020 B (漢典, loaded only when a
  `zdic` glyph is shown), five licence texts, `favicon.svg`.
- **Browser checks** — the built site was exercised with a bilingual Playwright (Edge,
  headless) suite: **352 assertions** with no console errors, page errors, failed requests
  or HTTP ≥400 responses. It covers, in both Chinese (default) and English:
  the full header/toggle/input/presets/strip/legend/about/inspector chrome and ARIA labels;
  a no-UI-language-leak check in each direction (English UI strings in Chinese mode, Chinese
  UI labels and raw `漢典`/`汉典` in English mode); document title, meta description and
  `<html lang>`; provisional & unverified toggle (P/Z placeholders and badges); the 漢典 tier
  and its localized provenance for 皇 `U+3D06C` on the `歧義與缺字` preset; inspector output
  for `了`, Simplified `干` / `干杯`, `玻璃` (`缺` vs `∅` placeholders), `玉`/`王`, `萬`,
  `U+F900`, no-asset `玊`, copy-to-clipboard behaviour, five licence links and their
  contents, a 390 px mobile viewport with no horizontal overflow, `/atlas/` sub-path hosting
  with all fonts and licence links resolving, persistence across reloads in both directions,
  live re-localization preserving input, invalid/blank stored-language fallback to Chinese,
  and a live language switch under the sub-path deployment.

## Project structure

```text
.
├─ .github/workflows/
│  ├─ ci.yml                     # verify, test and build on pushes and pull requests
│  └─ pages.yml                  # build and deploy to GitHub Pages on main
├─ docs/TECHNICAL_PLAN.md        # pre-implementation plan (reconciled with final build)
├─ scripts/
│  ├─ fetch_sources.mjs          # pinned downloads → cache (Node 20+, tar, no git)
│  ├─ build_assets.py            # source cache → JSON, WOFF2 fonts, licences
│  ├─ verify_data.mjs            # artifact + upstream cross-checks
│  ├─ zdic-fills.json            # pinned 漢典 gap fills (151 paths + SHA-256s) and metadata hashes
│  └─ templates/                 # OFL-1.1.txt (official, pinned), Kaiyuan-OFL-note.txt, Zdic-CC0.txt
├─ src/
│  ├─ data/seal-data.json        # identities, candidate tables, prefer, compat, meta
│  ├─ data/glyphs.json           # tiers, CCZ provenance, zdic provenance, Commons title index
│  ├─ lib/engine.ts              # deterministic resolution, statuses, alternatives
│  ├─ lib/i18n.ts                # zh/en metadata, labels, reasons, provenance copy, storage
│  ├─ lib/types.ts               # data + view-model contracts
│  ├─ lib/data.ts, labels.ts, presets.ts
│  ├─ components/RichText.tsx    # safe <strong>/<code> renderer for internal i18n strings
│  ├─ components/SealGlyph.tsx   # tier → webfont/placeholder
│  ├─ components/GlyphStrip.tsx  # output tiles, badges, reading line
│  ├─ components/DetailPanel.tsx # inspector: chain, identities, provenance, alternatives
│  ├─ App.tsx, styles.css, main.tsx
├─ tests/engine.test.ts          # Vitest engine/data suite (25 tests)
├─ tests/i18n.test.ts            # Vitest i18n suite (7 tests)
├─ public/fonts/*.woff2          # four derived web fonts (copied to dist/fonts)
├─ public/licenses/*.txt         # five third-party licence texts (copied to dist/licenses)
├─ docs/audit-hanzi-glyphs.md    # 漢典 layer audit + Kaiyuan licence finding (decisions applied)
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
- **No 正篆 / 重文 classification.** Unicode's data does not mark headword vs variant status;
  the UI avoids claiming it (“Preferred for this transcription”, “Also read as this
  transcription”). The 漢典 `form` field only repeats what the mirror records (`說文‧X部` is
  shown as 部次, not as an independently confirmed 正篆 label). Aligning
  `shuowenjiezi/shuowen` glosses and labels and reviewing the result is future work.
- **Gaps in upstream data.** OpenCC's dictionaries cover what they cover: e.g. `杯` and `瞭`
  have no identities, and the `干` default (`幹`) is unattested. These are reported, not
  patched. `kSEAL_MCJK` and `kSEAL_Rad` are provisional Unicode properties; `U+3D06D` is the
  known conflict and is documented. The OpenCC pin is a development commit after 1.4.2
  rather than a tagged release, so the pin must be updated deliberately.
- **Licence follow-up.** Kaiyuan upstream has no root `LICENSE`, its `glyphs/**` has no
  directory-level licence mark, its own `OFL.txt` is non-official, the pipeline scripts'
  licence and the Reserved Font Name are undecided. Our shipped `Kaiyuan-OFL.txt` is the
  official OFL 1.1 text plus the upstream copyright line and an addendum recording this; only
  glyph sources and metadata are used. Filing an upstream issue asking for a proper licence
  file is still optional and not done. Only the 漢典 seal layer of the mirror is CC0 (the
  repository root is not); 漢典 cannot dedicate third-party rights. LXGW's reserved-name
  permission and both mirrors' terms must be rechecked whenever the pins change. The derived
  WOFF2 files are for web delivery only.
- **Bundle size.** Lookup tables ship inside the single JS chunk (≈914 KB gzip) to keep the
  app fully offline and statically deployable; fonts add ≈10.5 MB. Code-splitting or
  lazy-loading the provisional font would be a straightforward future optimisation.
- **Bilingual copy maintenance.** All UI strings live in `src/lib/i18n.ts` and both
  languages are covered by unit and browser tests, but any new UI string must be added to
  both `zh` and `en` maps (TypeScript enforces the shape). English source-data labels keep
  a few Chinese glyphs where they quote the data itself (e.g. the `Shuowen · 王 radical`
  book label, example texts and readings).
- **Browser coverage and new code points.** Unicode 18.0 Seal characters are not in system
  fonts; the app relies on the bundled webfonts. If a font fails to load, the placeholder
  logic still distinguishes “missing identity” from “missing asset”, but the site does not
  yet detect a failed font download explicitly.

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
- Shuowen text data (future): <https://github.com/shuowenjiezi/shuowen>
