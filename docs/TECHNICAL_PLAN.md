# 小篆 Atlas — technical plan

Status: written before implementation, 2026-12-24. This plan is intentionally short; the
implementation, the README and the topic guides in `docs/` carry the detail. Paths, counts
and status names below were reconciled with the delivered build on 2026-12-24, again on
2026-12-25 after the 漢典 gap-fill
tier and the Kaiyuan licence remediation were added, on 2026-12-26 after the bundled examples
moved to Traditional input and the bilingual UI toggle was added, on 2026-12-29 after
native toggle labels, E2E/CI, lazy data loading, webfont failure handling, share/print/a11y
polish and the Shuowen gloss evaluation were completed, and on 2026-12-30 after unicode-range
font chunking, the payload budget check and the additional Shuowen `seal_character` findings;
the “as built” summary is in §8.

## 1. Scope and non-goals

**Goal.** A static, open-source web application that turns modern Traditional (recommended)
or Simplified Chinese text into Small Seal (小篆) characters for calligraphy reference. Every
conversion is a lookup against published data. No generative model, no guessed glyph, and no
“seal-style” approximation of a modern character.

**Non-goals for this first slice.** Automatic phrase/semantic disambiguation beyond
lexicalised dictionaries, full Shuowen definitions, per-edition glyph images, PDF/PNG
calligraphy layout, and expert certification of glyph shapes.

## 2. Three-layer data model

The crucial distinction is between what is modern, what is a historical character, and what
is one rendering of that character.

| Layer | Identity | Example | Source of truth |
| --- | --- | --- | --- |
| Modern form | Unicode CJK ideograph + input text span | `後` (input could be `后` or `後`) | User input, OpenCC ST dictionaries |
| Historical character identity | One Unicode 18.0 Seal code point, with its 說文 source witnesses | `U+3D590` (𽖐) | `SealSources.txt`: `kSEAL_THXSrc`, `kSEAL_CCZSrc`, `kSEAL_QJZSrc`, `kSEAL_DYCSrc` |
| Glyph witness / asset | One font glyph or scan trace of an identity | 陳昌治本 scan trace, status `approved`; an LXGW Seal drawing; or an unverified 漢典 (zdic) gap fill (`U+3D06C` 皇) | Kaiyuan provenance CSV, LXGW Seal font, 漢典 fill provenance |

A modern character may legitimately point to several historical identities (for example a
正篆 and a 重文, or two headwords with the same modern equivalent). Those are **alternatives**,
not duplicate rows. A historical identity may have several edition witnesses (THX, CCZ, QJZ,
DYC); they are recorded as separate attestations. A glyph asset is deliberately separate
from the identity, so a missing or provisional drawing never changes the mapping.

The UI types mirror these layers (`ModernResolution → HistoricalIdentity → GlyphAsset`), so
later additions — a contextual disambiguator, oracle-bone/bronze glyph assets, or export
layouts — can attach at the right layer without changing the mapping tables.

## 3. Datasets

| Dataset | Version / commit | Licence | Use in this slice |
| --- | --- | --- | --- |
| [Unicode `SealSources.txt`](https://www.unicode.org/Public/18.0.0/ucd/SealSources.txt) | Unicode 18.0.0, 2026-06-03 | Unicode License v3 | 11,328 identities; four source witnesses, radical, modern CJK reference (`kSEAL_MCJK`, provisional) |
| [UAX #60](https://www.unicode.org/reports/tr60/tr60-3.html) | Unicode 18.0.0 | Unicode Terms of Use (reference only) | Meaning and status of `kSEAL_*` properties; confirms source properties are normative, others provisional |
| [Unicode 18.0 code charts / core spec](https://www.unicode.org/versions/Unicode18.0.0/) | 2026-09-16 | Unicode Terms of Use (reference only) | Block definition U+3D000..U+3FC3F; block and script name are `Seal`, displayed as Small Seal |
| [OpenCC](https://github.com/BYVoid/OpenCC) dictionaries `STPhrases.txt`, `STCharacters.txt`, `SealVariants.txt`, `SealCharacters.txt`, `CJK_Compatibility_Ideographs.txt`, `@reverse-prefer` | pinned at `553a89715de7a5dabcd5706b8987179e7fe82eec` in `scripts/fetch_sources.mjs` / `scripts/build_assets.py` (post-1.4.2 snapshot adding Unicode 18.0 Seal data) | Apache-2.0 | Simplified→Traditional candidates (49,312 phrases, 4,013 characters), variant transcription (1,080 entries), seal→modern reverse index, `@reverse-prefer` ranking (4 entries), compatibility normalisation (1,002 entries) |
| [shuowenjiezi/shuowen](https://github.com/shuowenjiezi/shuowen) | evaluated at `6553a350763ce4feca2c5d1cc2cad7e594dc2975`; not fetched or bundled | Apache-2.0 | **Deferred.** Candidate source for glosses and 正篆/重文 labels, but `seal_character` is not a Unicode Seal code point (it forms a synthetic CJK sequence with duplicate values and gaps) and head/index matching covers only 8,652/9,775 of 11,328 identities with multi-identity ambiguity; see `docs/shuowen-glosses-evaluation.md` |
| [Kaiyuan Small Seal Font](https://github.com/frankslin/kaiyuan-small-seal-font) `glyphs/*.svg`, `data/approved.csv`, `data/provenance/glyphs.csv` | pinned at `97433695858330ec9fdb7de9c4604da2f635eba6` in the fetch/build scripts | SIL OFL 1.1 per upstream statements; upstream `OFL.txt` is non-official and not shipped — we emit the official OFL 1.1 body + upstream copyright line + addendum | Scan-traced CCZ glyphs for two derived web fonts; provenance per code point (10,980 SVG traces used; 1,197 approved, 9,761 aligned, 22 manual) |
| [LXGW Seal](https://github.com/lxgw/LxgwSeal) `TTF/LXGWSeal-Regular.ttf` | pinned at `2b1d01195168110b9a8f3a8abaff844ff22fa716` in the fetch/build scripts | SIL OFL 1.1, Reserved Font Names + web-subset permission | Preferred reviewed glyph for the 165 Seal code points present in the pinned font (subset WOFF2) |
| [漢典 (zdic.net) 小篆 gap fills](https://github.com/changweihua/hanzi-glyphs-svg) via `changweihua/hanzi-glyphs-svg` seal layer (`glyphs/seal/index.csv`, `glyphs/provenance/seal.jsonl`, 151 pinned SVGs) | pinned at `0760adbb5ec94dca127dcffbdafcc94321e026dd` in `scripts/fetch_sources.mjs` and `scripts/zdic-fills.json` | CC0 1.0 for the 漢典 書法 works (mirror seal layer only; repository as a whole is not CC0) | Unverified lowest-tier gap fills for the 151 identities with no LXGW or Kaiyuan glyph; per-glyph `zdic` provenance; `seal-atlas-zdic.woff2` |
| [Wikimedia Commons](https://commons.wikimedia.org/) scans of 陳昌治本 | named per glyph in provenance | Public-domain scans; repository terms recorded upstream | Ultimate scan source for Kaiyuan; not downloaded or redistributed here |

OpenCC’s `SealCharacters.txt` is derived from Unicode 18.0 `kSEAL_MCJK` with one documented
deviation: `U+3D06D` (說文 玉) is mapped to `玉` rather than `王`, avoiding a collision with
`U+3D068` (王). This is surfaced in the data and in the UI when relevant.

## 4. Fonts and licence constraints

Investigated options:

| Font / data | Coverage | Licence | Decision |
| --- | --- | --- | --- |
| **Kaiyuan Small Seal** (frankslin) | 10,980 traced SVGs in the source set (1,197 manually approved, 9,761 auto-aligned, 22 manual at this commit); whole-block font not yet released | OFL 1.1 per upstream statements; upstream `OFL.txt` is a non-official rewrite | **Use.** Build two derived web fonts: reviewed (approved, 1,160 code points not covered by LXGW) and provisional (aligned/manual, 9,658 code points) with different labels. Attribute upstream, mark provisional glyphs clearly, and ship the official OFL 1.1 text + upstream copyright line + addendum instead of the upstream file. |
| **LXGW Seal** (霞鹜篆书) | 165 Seal-block glyphs in the pinned font (an early test release) | OFL 1.1; reserved names 霞鹜 / 霞鶩 / 落霞孤鶩 / LXGW, with explicit permission for web-only subsetting/conversion | **Use as the preferred reviewed glyph** for covered code points (165 code points). Ship only WOFF2, never an installable desktop font, rename the derived font family in the page CSS (`Seal Atlas LXGW`) and include the OFL text. |
| **漢典 (zdic) seal layer** via `changweihua/hanzi-glyphs-svg` @ `0760adb` | 10,591 漢典 小篆 SVGs; 151 fill identities that had no LXGW or Kaiyuan glyph (149 部次, 2 古文; 68 share bytes with another row) | CC0-1.0 (漢典 書法 works); mirror repo root is not CC0 and is not used | **Use as a new lowest `zdic` tier**, gap fills only: 151 glyphs, labelled unverified, never overriding a higher tier, shared-image rows flagged. Do not use the other 10,440 files. See `docs/audit-hanzi-glyphs.md`. |
| **zhouyongh/hanzi-glyphs** seal layer @ `4c8dd2f` | 10,610 SVGs: the same 10,591 漢典 files + 19 auto-traced 小學堂 `xxt` files | CC0-1.0 per row; xxt has an extra underlying-font caveat | **Not used.** Adds 0 primary gap fills and only 5 secondary gaps. |
| Multi-script layers of either package (oracle bone, bronze, clerical, Chu, Qin, guwen, modern fonts) | n/a | various | **Not used.** Out of scope; the product stays on 小篆. |
| **Seal Sans** (Ghimist) | 11,328 | AGPL-3.0 | **Reject.** The README says its glyphs were AI-drafted and are crude; AGPL is also awkward for a permissively licensed front end. |
| **Chongxi Seal** (中研院小學堂) | 11,596 | CC BY-ND 3.0 TW | **Reject.** No-derivatives term blocks subsetting/conversion into a web font; keyed to modern characters rather than the Unicode Seal block. |
| **全字庫說文解字** | 6,721 | Open Government Data License v1 (Taiwan) | **Not used.** Incomplete for the block and keyed to modern/CNS code points. |
| **Seal Hanzi** (Richard S. Cook) | 11,246 | Proprietary | **Reject.** |
| **BeiShiDa Shuowen XiaoZhuan** | 11,101 | No clear public licence | **Reject.** Unclear provenance/licence. |
| Unicode 18 code-chart font | 11,328 | Not redistributable as a font | **Reference only**, not extracted. |

Consequences: code is MIT; the bundled data keeps the Unicode v3, Apache-2.0, OFL 1.1 and CC0
notices in `THIRD_PARTY_NOTICES.md` and `public/licenses/`; the LXGW- and Kaiyuan-derived fonts
remain under OFL 1.1, and the 漢典-derived font is CC0 1.0. All are distributed only as web
assets (88 WOFF2 chunks across four family aliases: LXGW 43,728 B; reviewed 10 chunks
1,107,652 B; provisional 76 chunks 9,684,620 B; 漢典 101,020 B). Kaiyuan upstream's `OFL.txt`
is non-official, so the build emits `Kaiyuan-OFL.txt` from the official SIL OFL 1.1 template
(pinned by SHA-256), the upstream copyright line and a Seal Atlas addendum; see
`THIRD_PARTY_NOTICES.md` §4. Kaiyuan is pre-release, so every non-approved glyph is marked
**provisional** in the UI and never presented as reviewed evidence. 漢典 fills are marked
**unverified** and used only as a lowest-tier gap fill (`zdic`, 151 identities); 194
identities have no glyph asset at all. No font is sold separately.

## 5. Deterministic mapping pipeline

1. **Normalise input** without altering displayed text: map CJK Compatibility Ideographs to
   their unified forms (OpenCC `CJK_Compatibility_Ideographs.txt`); split into code points.
2. **Simplified → Traditional candidates.** At each position, longest-match `STPhrases`
   (max key length bounded), else `STCharacters`, else identity. Keep *all* dictionary
   candidates. The first candidate is the default, matching OpenCC’s `s2seal` chain.
3. **Modern → transcription.** Apply `SealVariants` to each Traditional candidate (all listed
   values); if absent, keep the candidate itself.
4. **Transcription → historical identity.** Look up the reversed `SealCharacters` map,
   including OpenCC’s `@reverse-prefer` promotions. Record whether the hit was direct or
   through a variant transcription.
5. **Resolve and flag.** Merge hits per cell, preserving source order; the first identity is
   primary. Status is assigned per token:
   - `missing` — no candidate yields any identity;
   - `context` — candidates disagree, the default is only partly attested, or the default is
     unattested while alternatives resolve (e.g. `后`, `干`, `干杯`, `了`);
   - `variant` — the default resolves only through a variant-only transcription (e.g. `萬` →
     `𥝅` → `U+3FB84`; `后面` → `後面` with `面` → `𡇢`);
   - `direct` — otherwise.
   A character is *variant-only* when a variant was applied, an identity exists, and the
   direct form does not already map to the same identity set (73 `SealVariants` keys double
   as direct referents and stay unflagged). Punctuation, whitespace and non-CJK text pass
   through untouched; newlines are a separate token kind.
6. **Glyph tier.** For each identity, in strict precedence: `lxgw` (165), `reviewed` (1,160
   Kaiyuan approved), `provisional` (9,658 Kaiyuan aligned/manual), `zdic` (151 unverified
   漢典 gap fills, applied only where no higher tier exists), or `none` (194). Provisional
   and unverified glyphs are visually distinct (`P` / `Z` badges) and can be hidden together
   by the user; hiding never changes the mapping.
7. **Alternatives / inspector.** For each cell, identities come from the primary candidate;
   other `STPhrases`/`STCharacters` candidates contribute per-cell alternative identities,
   deduplicated by code point. Reverse-lookup siblings (several identities for one
   transcription, ordered by `@reverse-prefer`) stay on the cell as co-identities. The primary
   candidate remains first; everything else is explicitly labelled.

All steps are pure lookups over committed JSON; no network calls at runtime.

## 6. Application

- **Stack:** Vite 8 + React 19 + TypeScript 7, static build (`base: "./"` for sub-path
  hosting), no backend. Pure lookup engine in `src/lib/engine.ts`, generated data in
  `src/data/`, derived WOFF2 font chunks in `public/fonts/` (reviewed and provisional tiers
  split into CSS `unicode-range` chunks with a deterministic starter chunk, `lxgw` and `zdic`
  single files; chunks are requested only when rendered glyphs need them, so the 漢典 subset
  is loaded only when a `zdic` glyph is shown). `scripts/build_assets.py` writes
  `src/data/font-chunks.json` and generated `src/font-faces.css` (imported by
  `src/styles.css`). The bulky JSON tables are an async Vite chunk (`src/lib/data.ts`
  imported dynamically from the `App` shell), so the interface chrome paints before the
  tables parse; a localized loading shell provides a reload action if the chunk fails.
- **Screen:** input textarea with three Traditional Chinese examples (`千字文 · 開篇`,
  `歧義與缺字`, `說文解字 · 序`) and input copy recommending Traditional while explaining
  that Simplified input is converted through OpenCC's phrase-aware candidates first; output
  strip of seal tiles with reading labels, status/tier summary chips, a reading line
  (newlines preserved), and a sticky inspector for the selected cell with resolution path,
  historical identities, witness grid, glyph provenance (LXGW, CCZ or 漢典) and alternative
  readings.
- **Missing/uncertain UI:** amber `context needed` hero and `!` badges, red/grey `missing`
  placeholders (`缺`), dashed provisional tiles with a `P` badge, dotted slate 漢典 tiles
  with a `Z` badge, a single “Show provisional & unverified” toggle, and explicit copy that
  mapping attestation is not a calligraphic quality guarantee and does not assert 正篆 status.
- **Other controls:** copy Seal text / copy reading / copy link, print/save-as-PDF, provisional
  & unverified toggle, responsive layout down to 390 px, five licence links, and a footer
  repeating the `U+3D06D` deviation.
- **Share, print and accessibility (added 2026-12-29):** the URL tracks `text`, `lang`,
  `prov` and `cell` through `history.replaceState`, omits default values, and safely ignores
  malformed parameters (`src/lib/urlState.ts`). Copy link copies the current URL with
  localized feedback; Print / save PDF calls `window.print()` and a print stylesheet hides
  interactive controls. A skip link targets the main workspace, global `:focus-visible`
  outlines and `aria-live` summary/status regions are present, and reduced-motion preferences
  are respected.
- **Webfont failure handling (added 2026-12-29; chunk-aware 2026-12-30):**
  `src/lib/fontStatus.ts` tracks per-chunk webfont state via the CSS Font Loading API using
  `src/data/font-chunks.json`, aggregating a per-tier status for the alert. A failed chunk
  replaces only glyphs in that chunk with tier-letter placeholders (`L`/`R`/`P`/`Z`) carrying
  localized aria/title/sr text, and a localized alert with a retry button names the failed
  tier(s); no system-font lookalike is substituted. Because a failed CSS-connected `FontFace`
  is terminal, Retry registers one fresh `FontFace` per failed chunk with a cache-busting
  `?retry=<timestamp>` URL and the chunk's `unicodeRange`, and only clears placeholders if
  loading genuinely succeeds. The default landing payload is guarded by
  `npm run payload:check` (see §8).
- **Bilingual UI (added 2026-12-26; native labels 2026-12-29):** the header carries a
  segmented language toggle that always shows the native labels `中文` / `English` (with
  `lang="zh-Hant"` / `lang="en"` on the buttons) in both UI languages; only the group label
  is localized. Traditional Chinese (`zh-Hant`, brand `小篆圖譜`) is the default; English
  switches the whole interface,
  document title/meta description, `<html lang>`, ARIA labels/tooltips, missing placeholder
  (`缺` ↔ `∅`), inspector explanations and provenance presentation (CCZ status/kind/side/juan,
  漢典 form/book and watermark note), while example/reading text stays Chinese and code
  points, font names and licence files are unchanged. The choice is stored in
  `localStorage` (`seal-script-atlas.lang`) with safe fallback to `zh` for invalid/blank
  values. English `ResolvedToken.reasons` stay byte-identical to the legacy strings; `zh`
  is rendered from structured `reasonDetails` in `src/lib/i18n.ts`, and a small `RichText`
  renderer supports only `<strong>`/`<code>` in internal copy.
- **Future hooks:** the resolution result carries the full candidate trace and per-cell
  alternative groups; glyph assets carry tier/edition/provenance fields, so oracle-bone or
  bronze assets, contextual rerankers and layout exporters can be added without changing the
  lookup contract.

## 7. Unresolved issues and risks

- **Post-Shuowen characters are absent.** Common modern characters such as `玻`, `璃`, `於`
  and `俯` have no entry in 說文 or the Seal block; the app says so rather than synthesising
  a form.
- **Merged-character ambiguity / no semantic parser.** Simplified input is supported and goes
  through OpenCC's phrase-aware `STPhrases`/`STCharacters` candidates first, but single
  characters (`后`, `云`, `里`, `发`, `干`, `只`, `系`, `了` …) merge several historical
  characters. Traditional input (now used by the bundled examples) resolves most of those up
  front, but shared characters such as `了`, `象` and `杯` still go through the same tables
  and stay `context` or `missing`. Phrase entries resolve common cases, but the OpenCC phrase
  list is lexical, not semantic: `干杯` hits the phrase candidate `乾杯` yet stays `context`
  because `杯` is unattested; `干` defaults to unattested `幹`. Phrase status is token-level,
  so a variant inside a phrase styles all of its cells (`秋收冬藏`, variant via `秋` → `秌`).
  Contextual disambiguation is future work.
- **Data gaps are reported, not patched.** `杯` and `瞭` have no identities; the dictionaries
  are used as published.
- **`kSEAL_MCJK` is provisional.** It is one chosen modern referent, not an exhaustive
  equivalence. `U+3D06D` (OpenCC `玉`, `kSEAL_MCJK` `王` colliding with `U+3D068`) is the
  known conflict; OpenCC’s mapping is used and the deviation is surfaced in the data, the
  inspector and the footer. `kSEAL_Rad` is likewise provisional; only the four
  `kSEAL_*Src` source properties are normative.
- **OpenCC pin is not a release tag.** `553a897` sits after 1.4.2 (the repo still reports
  1.4.2) and introduces the Unicode 18.0 Seal dictionaries; pin updates must be deliberate
  and follow the [OpenCC pin-update checklist](development.md#opencc-pin-update-checklist)
  (update fetch/build pins, rebuild, review semantic diff and worked examples, re-run
  verify/tests/E2E, update docs/licence).
- **正篆 / 重文 classification is not in Unicode data.** The UI calls the first identity
  “preferred for this transcription” and avoids asserting 正篆 status. The Apache-2.0
  `shuowenjiezi/shuowen` dataset was evaluated at commit
  `6553a350763ce4feca2c5d1cc2cad7e594dc2975` on 2026-12-29: all 9,833 entries have
  explanations, but `seal_character` is not a Unicode Seal code point (0/9,833 match; further
  probing on 2026-12-30 found it is a synthetic CJK sequence with 11,086 entry/variant rows,
  11,082 unique values, 4 duplicate values, 35 gaps and order divergence from Unicode
  identities) and `wordhead`/`indexes` matching covers only 8,652 / 9,775 of 11,328 identities
  (head / head-or-index), with 13 multi-identity referents matching multiple entries and 11
  matching none. Integration is deferred until an authoritative deterministic identity
  mapping and variant mapping exist; see `docs/shuowen-glosses-evaluation.md`.
- **Glyph review is incomplete.** Only 1,197 Kaiyuan traces are manually approved at the
  pinned commit (1,160 in the reviewed tier after LXGW precedence; 37 LXGW code points also
  have approved CCZ traces). 9,658 identities rely on provisional Kaiyuan traces, 151 on
  unverified 漢典 gap fills (68 sharing image bytes with another 漢典 row; asset-level
  provenance only), and 194 have no glyph asset; LXGW covers 165 code points. Glyph shape is
  editorial/scholarly work, not settled by this app.
- **One visual witness per identity.** The four editions are textual attestations in
  `SealSources.txt`; scans/vectors from THX, QJZ and DYC are not bundled. Some identities
  lack CCZ or other editions, which is shown in the witness table. The 漢典 tier adds a
  different source for 151 gaps but no edition-level witness.
- **Font licensing needs ongoing care.** LXGW’s Reserved Font Names and web-only subset
  permission, Kaiyuan’s pre-release status and non-official upstream `OFL.txt`, the mirror’s
  mixed-licence root (the 漢典 seal layer is CC0, the repository root is not), and 漢典’s
  terms must be rechecked when pins change. The Kaiyuan scripts’ own licence and Reserved
  Font Name are still TBD upstream, so only glyph sources and metadata are used and the
  official OFL 1.1 text is shipped with an addendum. Filing an upstream licence issue remains
  an optional follow-up and has not been done.
- **Browser coverage and payload.** Unicode 18.0 Seal characters are not in system fonts;
  the app relies on bundled webfonts. Lookup tables are split into an async data chunk
  (≈826 KB gzip) loaded after the shell paints, and the reviewed/provisional tiers are split
  into `unicode-range` chunks (starter + 128-glyph remainders) so only needed chunks load:
  the default landing view makes 8 font requests / 884,428 B encoded bodies instead of the
  pre-chunking 3 files / 10,407,496 B, and total first-load transfer falls from 15,138,209 B
  to 5,679,945 B (local uncompressed server). The full font set is still 10.94 MB on disk and
  the data chunk remains the largest cost; `npm run payload:check` enforces the default
  budget in CI. In browsers supporting the CSS Font Loading API and `FontFace`, failed chunk
  downloads are detected with explicit placeholders and manual per-chunk retry; environments
  without those APIs are treated as loaded and rely on normal CSS font loading.

## 8. As built (reconciled 2026-12-24; updated 2026-12-25, 2026-12-26, 2026-12-29 and 2026-12-30)

- **Scripts:** `scripts/fetch_sources.mjs` (pinned downloads via `fetch` + `tar`, `--force`,
  `--only=` incl. `zdic`, `SEAL_RESEARCH_DIR`), `scripts/build_assets.py` (data + font
  chunking/unicode-range manifest + generated CSS + licences; `--data-only`; parallel SVG
  conversion; Brotli quality 9 via `SEAL_BROTLI_QUALITY`; 漢典 loader/font builder and
  `compose_kaiyuan_ofl()`), `scripts/verify_data.mjs` (artifact invariants + chunk
  manifest/CSS/font checks + optional upstream cross-checks incl. the 漢典 cache),
  `scripts/check_payload.mjs` (default first-load budget check), `scripts/zdic-fills.json`
  (pinned 151 fills + metadata hashes), `scripts/templates/` (`OFL-1.1.txt`,
  `Kaiyuan-OFL-note.txt`, `Zdic-CC0.txt`).
- **Generated artifacts:** `src/data/seal-data.json` (2.66 MB: `meta`, 11,328 `identities`,
  `sealVariants`, `stChars`, `stPhrases`, `prefer`, `compat`),
  `src/data/glyphs.json` (1.92 MB: tiers, CCZ provenance, `zdic` provenance, 8 Commons titles),
  `src/data/font-chunks.json` (27,260 B manifest) and `src/font-faces.css` (38,649 B generated
  `@font-face` range rules imported by `src/styles.css`). `public/fonts/` contains 88 WOFF2
  files totalling 10,937,020 B: `lxgw-seal-web.woff2` (43,728 B, 1 chunk),
  `seal-atlas-reviewed.woff2` + 9 parts (10 chunks, 1,107,652 B; starter 131 glyphs/109,908 B),
  `seal-atlas-provisional.woff2` + 75 parts (76 chunks, 9,684,620 B; starter 150
  glyphs/115,436 B) and `seal-atlas-zdic.woff2` (101,020 B, 1 chunk); five licence texts in
  `public/licenses/` (incl. remediated `Kaiyuan-OFL.txt`, 6,500 B, and `Zdic-CC0.txt`,
  2,818 B).
- **Engine and UI:** `engine.ts` (`createSealIndex`, `resolveText`, `resolveIdentity`,
  `defaultCellKey`, `findCell`, code-point labels; five-tier counts; structured
  `reasonDetails` alongside the legacy English `reasons`), `i18n.ts` (zh/en metadata, copy,
  reason rendering, data-origin localization, `LANG_STORAGE_KEY` / `loadStoredLang` /
  `storeLang`), `RichText`, `SealGlyph`, `GlyphStrip`, `DetailPanel` (incl.
  `ZdicProvenanceBox` localized), `App` (language state, header segmented toggle, `<html
  lang>`/title/meta updates), `presets.ts` (three Traditional Chinese examples; UI copy
  recommends Traditional while Simplified continues through OpenCC's phrase-aware
  candidates; preset names stay Chinese in both languages); warm paper/cinnabar styling with
  slate 漢典 styling; four bundled `@font-face` aliases.
- **Checks run (2026-12-26, after the bilingual UI):** `npm run data:verify` — 132/132 with
  the pinned cache and 92/92 without. `npm test` — 32/32 Vitest tests (25 engine/data + 7
  i18n). `npx tsc -b --pretty false` — clean. `npm run build` — `dist/index.html` 0.81 KB
  (gzip 0.56 KB), CSS 32.71 KB (gzip 7.16 KB), JS 4,684.65 KB (gzip 913.66 KB). Playwright
  (Edge headless) — 352/352 bilingual assertions across desktop (1440 px), mobile (390 px),
  persistence/reload, invalid/blank storage fallback, live language switching and `/atlas/`
  sub-path hosting, with 0 console errors, page errors, failed requests or HTTP ≥400
  responses.
- **E2E, loading, font failure and polish (2026-12-29):** the Playwright suite moved into
  `e2e/` with portable helpers (`e2e/e2e-lib.mjs`: auto static server for `dist/`, `E2E_URL`
  override, local Edge/Chrome fallback, `e2e/artifacts/` output) and a new `e2e-extras.mjs`
  suite; CI gained an `e2e` job with Chromium installation and artifact upload. `App.tsx`
  now lazy-imports `src/lib/data.ts` (async `data-*.js` chunk) behind a localized loading
  shell; `commonsUrl` moved to `src/lib/links.ts`. New modules `src/lib/fontStatus.ts`
  (per-tier webfont state, error placeholders, forced-retry `FontFace`) and
  `src/lib/urlState.ts` (share URL parse/build) back the font-failure alert/placeholders and
  shareable URL state; copy-link, print/save-PDF and print stylesheet, skip link, focus
  styles and live regions were added. The language toggle labels are now always native
  `中文` / `English` in both UI languages, with `lang` attributes. Shuowen gloss/label
  integration was evaluated and deferred (`docs/shuowen-glosses-evaluation.md`); no upstream
  Shuowen data is bundled.
- **Checks run (2026-12-29, after E2E/CI and polish):** `npm test` — 37/37 Vitest tests (25
  engine/data + 7 i18n + 5 polish); `npm run build` — `dist/index.html` 0.81 KB (gzip
  0.56 KB), CSS 35.07 KB (gzip 7.65 KB), main JS 291.78 KB (gzip 91.44 KB), async data chunk
  4,401.17 KB (gzip 825.68 KB); `npm run test:e2e` — 363/363 assertions, with 0 console
  errors, page errors, failed requests or HTTP ≥400 responses, including both UI languages,
  mobile/sub-path, share URL/reload/malformed fallback, copy-link/print, accessibility, and
  simulated webfont failure/retry/recovery. CI runs the verify/test/build job plus the
  Playwright E2E job on pushes and pull requests; the earlier 132/132 (with cache) and
  92/92 (without) `data:verify` results are unchanged.
- **Unicode-range font chunking and payload budget (2026-12-30):** `build_assets.py` now
  partitions reviewed/provisional glyphs deterministically into starter chunks (all glyphs
  whose modern referent appears in the bundled presets + top 128 modern referents by the
  OpenCC-derived deterministic score) and 128-glyph remainder chunks, removes stale chunk
  files, writes `font-chunks.json` and generated `font-faces.css`, and leaves LXGW/漢典
  single-file. `fontStatus.ts` became chunk-aware (per-chunk state/epoch, aggregate tier
  status, fresh cache-busting `FontFace` retry with matching `unicodeRange`), `SealGlyph`
  uses per-glyph state, and `App`/`DetailPanel` request only chunks covering rendered glyphs.
  `verify_data.mjs` grew to 155 checks with cache (115 without) covering manifest/chunk/CSS
  invariants. New `scripts/check_payload.mjs` (`npm run payload:check`) guards default
  first-load totals (≤ 6.5 MiB), font transfer (≤ 1.5 MiB), font requests (≤ 16), largest
  chunk (≤ 256 KiB), no default `zdic` fetch and lazy data-chunk loading; CI's E2E job runs it
  after build. Measured default first load fell to 5,679,945 B total transfer / 5,676,345 B
  encoded bodies with 8 font requests (884,428 B encoded bodies), down from 15,138,209 B and
  10,407,496 B of fonts. Shuowen `seal_character` probing was extended with synthesis/order/
  duplicate/gap evidence; integration remains deferred. Checks after the change: `data:verify`
  155/155 with cache (115/115 without), `npm test` 39/39, `npm run build` (CSS 68.75 KB /
  gzip 16.19 KB; main JS 321.40 KB / gzip 101.67 KB; lazy data 4,401.17 KB / gzip 825.68 KB),
  `npm run payload:check` pass, `npm run test:e2e` 363/363.
- **Resolved during implementation:** compatibility normalisation is an explicit `compat`
  layer; the reverse index is built from `identities[].modern`; phrase candidates inherit
  token-level status; candidate code lines include code points to separate visually
  identical variant transcriptions; `kSEAL_MCJK` is not used as the modern referent. On
  2026-12-25 the approved 漢典 gap-fill tier and Kaiyuan OFL remediation were added (see
  `docs/audit-hanzi-glyphs.md` §10). On 2026-12-26 the bundled examples moved to Traditional
  input and the UI began recommending Traditional; Simplified input still goes through the
  same OpenCC candidate chain. Later on 2026-12-26 the bilingual Chinese-default / English
  toggle was added (`zh-Hant` default, English persisted across reloads, localized
  inspector and provenance presentation, example texts kept Chinese). On 2026-12-29 the
  toggle was changed to native `中文` / `English` labels in both modes, E2E was added to the
  repo and CI, the JSON tables were split into an async chunk, webfont failures became
  explicit with retry, share/print/a11y polish landed, and Shuowen glosses/正篆/重文 were
  evaluated and deferred pending an authoritative identity mapping.

## 9. Primary references

- Unicode 18.0 UCD: https://www.unicode.org/Public/18.0.0/ucd/ (especially `SealSources.txt`)
- UAX #60: https://www.unicode.org/reports/tr60/tr60-3.html
- Unicode 18.0 summary: https://www.unicode.org/versions/Unicode18.0.0/
- Seal block chart: https://www.unicode.org/charts/PDF/U3D000.pdf
- OpenCC: https://github.com/BYVoid/OpenCC
- Kaiyuan Small Seal Font: https://github.com/frankslin/kaiyuan-small-seal-font
- LXGW Seal: https://github.com/lxgw/LxgwSeal
- 漢典 (zdic.net): https://www.zdic.net/ (terms: https://www.zdic.net/terms/)
- 漢典 小篆 mirror: https://github.com/changweihua/hanzi-glyphs-svg
- Official SIL OFL 1.1: https://openfontlicense.org/documents/OFL.txt
- Shuowen text data (evaluated 2026-12-29, deferred): https://github.com/shuowenjiezi/shuowen — see `docs/shuowen-glosses-evaluation.md`
- Unicode licence: https://www.unicode.org/license.txt
