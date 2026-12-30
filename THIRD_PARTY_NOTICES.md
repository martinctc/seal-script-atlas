# Third-party notices

小篆 Atlas (Seal Atlas) application code is licensed under the MIT License (see `LICENSE`).
The generated lookup data and bundled webfonts in this repository derive from the sources
below and remain under their respective licences. Full licence texts are shipped with the
built site under `public/licenses/` (copied to `dist/licenses/`).

| Component | Pinned version | Licence | Local licence text |
| --- | --- | --- | --- |
| Unicode Character Database, `SealSources.txt` | Unicode 18.0.0 (2026-06-03) | Unicode License v3 | `public/licenses/Unicode-LICENSE-v3.txt` |
| OpenCC Seal and ST dictionaries | commit `553a89715de7a5dabcd5706b8987179e7fe82eec` | Apache License 2.0 | `public/licenses/OpenCC-LICENSE.txt` |
| LXGW Seal (霞鹜篆书) | commit `2b1d01195168110b9a8f3a8abaff844ff22fa716` | SIL Open Font License 1.1 (+ Reserved Font Names and web-subset permission) | `public/licenses/LXGWSeal-OFL.txt` |
| Kaiyuan Small Seal Font | commit `97433695858330ec9fdb7de9c4604da2f635eba6` | SIL Open Font License 1.1 (see §4) | `public/licenses/Kaiyuan-OFL.txt` |
| 漢典 (zdic.net) 小篆 gap fills via `changweihua/hanzi-glyphs-svg` | commit `0760adbb5ec94dca127dcffbdafcc94321e026dd` | CC0 1.0 Public Domain Dedication (see §5) | `public/licenses/Zdic-CC0.txt` |

No third-party code is vendored into `src/` or `scripts/`; the runtime dependencies
(`react`, `react-dom`, `vite`, `typescript`, `vitest`, etc.) are installed through npm under
their own licences (MIT, ISC, Apache-2.0, BSD) and are not redistributed in source form here.

## 1. Unicode Character Database — Unicode License v3

- Source: <https://www.unicode.org/Public/18.0.0/ucd/SealSources.txt> (Unicode 18.0.0).
- Copyright © 1991–2023 Unicode, Inc. Full text: `public/licenses/Unicode-LICENSE-v3.txt`.
- Used in: `src/data/seal-data.json` (`identities[].cp`, `.rad`, `.sources`, `.note`;
  `meta.counts.attestations`, `meta.deviations`) and `src/data/glyphs.json` (presence of
  identities, used to decide which code points need glyph assets and to compute tier counts).
- What was done: the tab-separated `SealSources.txt` property file was parsed into JSON.
  Code points, `kSEAL_THXSrc`, `kSEAL_CCZSrc`, `kSEAL_QJZSrc`, `kSEAL_DYCSrc` and
  `kSEAL_Rad` values are copied verbatim; only the first token of `kSEAL_Rad` is kept.
  The *modern referent* (`identities[].modern`) comes from OpenCC's `SealCharacters.txt`,
  not from `kSEAL_MCJK`. The one documented deviation at `U+3D06D` (OpenCC `玉` vs
  `kSEAL_MCJK` `王`, code point `738B`) is recorded in `meta.deviations` and shown in the UI.
- UAX #60 (<https://www.unicode.org/reports/tr60/tr60-3.html>) and the Unicode 18.0 code
  charts were consulted as documentation only; no code-chart font data is redistributed.

## 2. OpenCC dictionaries — Apache License 2.0

- Source: <https://github.com/BYVoid/OpenCC> at commit
  `553a89715de7a5dabcd5706b8987179e7fe82eec`.
- Files used:
  - `data/dictionary/STPhrases.txt`
  - `data/dictionary/STCharacters.txt`
  - `data/dictionary/SealVariants.txt`
  - `data/dictionary/SealCharacters.txt` (including its `# @reverse-prefer` comments)
  - `data/dictionary/CJK_Compatibility_Ideographs.txt`
- Licence: Apache License, Version 2.0. Full text: `public/licenses/OpenCC-LICENSE.txt`
  (copied verbatim from the upstream `LICENSE` file).
- What was done (data transformation only; no OpenCC source code is included):
  - Tab-separated dictionaries were converted to compact JSON objects mapping each key to a
    space-separated candidate list (`stPhrases`, `stChars`, `sealVariants`).
  - `SealCharacters.txt` was folded into the reverse lookup as `identities[].modern`
    (first candidate per Seal code point); its `# @reverse-prefer` lines were lifted into the
    `prefer` table (4 entries).
  - `CJK_Compatibility_Ideographs.txt` was reduced to a single target per key (`compat`,
    1,002 entries).
  - The dictionaries are redistributed as part of `src/data/seal-data.json` under Apache-2.0;
    the JSON as a whole also contains Unicode-derived material under the Unicode License v3
    and is covered by both notices.
- Pin note: this commit sits after the 1.4.2 release and adds the Unicode 18.0 Seal
  dictionaries (the repository's `package.json` still reports 1.4.2). The application refers
  to it as "OpenCC Seal dictionaries at commit `553a897`" rather than by a release number.
- Known upstream data issue: `SealCharacters.txt` maps `U+3D06D` to `玉` while `kSEAL_MCJK`
  says `王` (which collides with `U+3D068`). This app follows OpenCC and surfaces the
  deviation rather than silently correcting either source.

## 3. LXGW Seal (霞鹜篆书) — SIL Open Font License 1.1

- Source: <https://github.com/lxgw/LxgwSeal> at commit
  `2b1d01195168110b9a8f3a8abaff844ff22fa716` (`TTF/LXGWSeal-Regular.ttf`, `OFL.txt`).
- Derived asset: `public/fonts/lxgw-seal-web.woff2` (≈44 KB, 165 glyphs).
- Copyright and licence header, as shipped in `public/licenses/LXGWSeal-OFL.txt`:

  > Copyright 2026 LXGW (https://github.com/lxgw/LxgwSeal), with Reserved Font Name '霞鹜',
  > '霞鶩', '落霞孤鹜', '落霞孤鶩' and 'LXGW'. [ADDITIONAL PERMISSION] The Reserved Font Names
  > '霞鹜', '霞鶩', '落霞孤鹜', '落霞孤鶩' and 'LXGW' may continue to be used in Modified
  > Versions recompiled from the Original Version, without modifications to the font source
  > code; or in Modified Versions subsetted or converted to other formats (e.g., WOFF/WOFF2)
  > solely for web font delivery, provided such Modified Versions are not made available as
  > installable desktop fonts (e.g., on mainstream platforms like Google Fonts, or third-party
  > non-commercial platforms recognized by the author @lxgw; other web font platforms please
  > contact the author @lxgw for confirmation).
  >
  > Copyright 2020 The Klee Project Authors (https://github.com/fontworks-fonts/Klee)
  >
  > Copyright 2024 The Batang and Gungsuh Project Authors (https://github.com/googlefonts/batang)

- What was done: the TTF was subsetted to the 165 code points in the Unicode 18.0 Seal block
  (`U+3D000..U+3FC3F`) with fontTools and converted to WOFF2. The upstream licence text and
  name-table licence records are retained. The web page refers to the family through the CSS
  alias `Seal Atlas LXGW`. The WOFF2 file is provided only as a web-font asset for this site
  and is not offered as an installable desktop font, per the additional permission above.
  The full SIL OFL 1.1 text is in `public/licenses/LXGWSeal-OFL.txt`.

## 4. Kaiyuan Small Seal Font — SIL Open Font License 1.1

- Source: <https://github.com/frankslin/kaiyuan-small-seal-font> at commit
  `97433695858330ec9fdb7de9c4604da2f635eba6` (`glyphs/*.svg`, `data/approved.csv`,
  `data/provenance/glyphs.csv`, `OFL.txt`).
- Derived assets (each tier split into CSS `unicode-range` chunks; see
  `src/data/font-chunks.json`):
  - `public/fonts/seal-atlas-reviewed.woff2` (starter chunk, 131 glyphs, 109,908 B) plus
    `public/fonts/seal-atlas-reviewed.part-001.woff2` … `part-009.woff2` (9 remainder chunks)
    — 10 chunks totaling 1,107,652 B for the 1,160 glyphs whose CCZ provenance status is
    `approved`.
  - `public/fonts/seal-atlas-provisional.woff2` (starter chunk, 150 glyphs, 115,436 B) plus
    `public/fonts/seal-atlas-provisional.part-001.woff2` … `part-075.woff2` (75 remainder
    chunks) — 76 chunks totaling 9,684,620 B for the 9,658 glyphs whose status is `aligned`
    (9,636) or `manual` (22), excluding code points already covered by LXGW Seal.
- Copyright and licence header, as shipped in `public/licenses/Kaiyuan-OFL.txt`:

  > Copyright (c) 2026 Kaiyuan Small Seal Font Contributors
  > (https://github.com/frankslin/kaiyuan-small-seal-font)
  >
  > This Font Software is licensed under the SIL Open Font License, Version 1.1.
  > This license is copied below, and is also available with a FAQ at:
  > https://openfontlicense.org

- **Upstream licence-file defect and our remediation.** At the pinned commit, upstream's
  `OFL.txt` (5,422 bytes, 110 lines) is a rewritten, non-official text: its preamble is
  rewritten; conditions 3–10 are custom; the Reserved Font Name definition and clause, the
  “distributed entirely under this license” condition, the `TERMINATION` section and parts of
  the warranty disclaimer are missing or altered. GitHub therefore reports the repository
  licence as `NOASSERTION`. That file is **not** shipped here.
  `public/licenses/Kaiyuan-OFL.txt` (6,500 bytes, LF) is instead composed at build time by
  `compose_kaiyuan_ofl()` in `scripts/build_assets.py` from three pinned inputs:
  1. the upstream copyright line above, extracted verbatim from the cached upstream
     `OFL.txt`;
  2. the official SIL OFL 1.1 text from
     <https://openfontlicense.org/documents/OFL.txt>, pinned as
     `scripts/templates/OFL-1.1.txt` (4,599 bytes, sha256
     `1d361a8f8e8ce6e68457dcd93fb56e162e6baa3bbb7e7573a290d44399f6b57e`), reproduced
     verbatim from the “This Font Software is licensed…” marker onward (only its placeholder
     copyright lines are replaced by the upstream copyright line); and
  3. `scripts/templates/Kaiyuan-OFL-note.txt`, an addendum recording the upstream defect, the
     template hash, the upstream statements relied on, our modifications and the residual
     ambiguity below.
  No Reserved Font Name is claimed; our derived fonts use new family names.
- **What we rely on upstream.** The upstream `README.md` states that the fonts are released
  under the SIL Open Font License 1.1 and that the glyphs, traced from public-domain
  woodblock scans, “可依 OFL 自由修改、再發行” (may be freely modified and redistributed
  under the OFL). `AGENTS.md` states “Output fonts are released under the SIL Open Font
  License 1.1”, while also saying the pipeline scripts' licence is still to be decided and
  that the Reserved Font Name is undecided.
- **Residual ambiguity.** Upstream has no root `LICENSE` file, `glyphs/**` carries no
  directory-level licence marker, and the pipeline scripts' licence is undecided. Only the
  SVG glyph sources and provenance metadata are used, converted with this project's own
  script; Seal Atlas does not use upstream scripts. This ambiguity can only be fully removed
  upstream.
- What was done: SVG outlines were converted to TrueType quadratic curves (max error 0.8
  units), partitioned deterministically into starter + 128-glyph remainder chunks, assembled
  as two font families (`Seal Atlas Reviewed`, `Seal Atlas Provisional`) with renamed family
  aliases, and compressed to WOFF2. No upstream font binary is bundled. CCZ scan provenance
  (status, sequence, page, side, kind, score, similarity, juan, Wikimedia Commons title
  index) is carried into `src/data/glyphs.json`; the scans themselves are not redistributed.
  Traces marked `aligned` or `manual` are labelled **provisional** in the UI and data. The
  upstream copyright line is kept in the fonts' name tables. The generated
  `src/data/font-chunks.json` manifest and `src/font-faces.css` rules record each chunk's
  file, CSS `unicode-range` and glyph count.

## 5. 漢典 (zdic.net) 小篆 gap fills via `changweihua/hanzi-glyphs-svg` — CC0 1.0

- Source of the outlines: 漢典 (zdic.net) 書法 · 小篆 (`https://sf.zdic.net/`, images under
  `https://img.zdic.net/zy/xiaozhuan/`). 漢典's terms (<https://www.zdic.net/terms/>, checked
  2026-12-25) dedicate its 書法 works under CC0 1.0:

  > 漢典依《CC0 1.0 Public Domain Dedication》，將主站字詞典（www.zdic.net）、漢典古籍（gj.zdic.net）、漢典詩詞（sc.zdic.net）、漢典書法（sf.zdic.net）諸部作品，無償貢獻於公共領域，並放棄作品所享之著作權，及一切相關與鄰接之法律權利。上述聲明所指，為漢典依法享有或有權處分相關權利之作品及資料，不及第三方依法享有之權利。

  The final sentence is the normal caveat that 漢典 cannot dedicate third-party rights; it
  imposes no attribution or share-alike condition on what 漢典 does own.
- Mirror: the seal layer of <https://github.com/changweihua/hanzi-glyphs-svg> at commit
  `0760adbb5ec94dca127dcffbdafcc94321e026dd`. Upstream's docs and all 10,591 rows of
  `glyphs/provenance/seal.jsonl` record `license: "CC0-1.0"`. **The mirror repository as a
  whole is not CC0**: its root `LICENSE` covers a separate JGW oracle-bone batch (GitHub
  detects `CC-BY-4.0`) and is not used here. Only the seal layer's index, provenance and the
  151 pinned SVGs are fetched.
- What is used: only the **151** `glyphs/seal/<cp>.svg` files pinned in
  `scripts/zdic-fills.json` — the Seal identities that had no LXGW Seal or Kaiyuan glyph
  when this lowest tier was added. The 10,591-row `index.csv` and `seal.jsonl` are used only
  to verify hashes, metadata and the shared-image map; no other SVG and no other script layer
  is fetched or redistributed. The `zhouyongh/hanzi-glyphs` package is not used.
- Per-row provenance (copied into `src/data/glyphs.json` under `glyph.zdic` for `zdic`-tier
  code points only): mirror `sourceId`, 漢典 page URL, image URL, `sourceImageId`, sha256 of
  the cleaned mirrored SVG, `sourceSha256` of the original 漢典 image, `capturedAt`
  (2026-10-22), the mirror's watermark-removal record, the `form` recorded by the mirror
  (`buci` = `說文‧X部` regular form, 149 rows; `guwen` = `說文古文`, 2 rows: `U+3D007`,
  `U+3D010`; `zhouwen` = `說文籀文`, none in the 151), `book`, and `sharedWith` for the 68
  rows whose image bytes are identical to another 漢典 row.
- Derived asset: `public/fonts/seal-atlas-zdic.woff2` (≈99 KB, 151 glyphs, CSS family
  `Seal Atlas Zdic`). The name table records CC0 1.0 with
  `licenseInfoURL = https://creativecommons.org/publicdomain/zero/1.0/`.
- What was done: each SVG path (400×400 y-down viewBox) was converted to TrueType quadratic
  curves (max error 0.8 units) and mapped onto the shared seal em box by
  `(2.5, 0, 0, -2.5, 0, 880)`. The 漢典 font is built only from the 151 pinned fills; nothing is
  taken from the mirror's other 10,440 seal files.
- Status: these glyphs are **unverified gap fills**, the lowest glyph tier (`zdic`), shown
  only where no LXGW or Kaiyuan glyph exists, never used to overwrite a higher tier, and
  never described as reviewed or as an edition-level witness. 68 of the 151 share exact
  image bytes with another 漢典 row, so they are not independent witnesses for that
  identity. See `docs/audit-hanzi-glyphs.md`.
- Licence text: `public/licenses/Zdic-CC0.txt` (2,818 bytes, from
  `scripts/templates/Zdic-CC0.txt`) gives the 漢典 terms, mirror pin, modifications and the
  CC0 1.0 dedication.

## 6. Other sources consulted but not redistributed

- UAX #60, Unicode 18.0 code charts and core specification — reference only.
- Wikimedia Commons scans of the Chen Changzhi (陳昌治) woodblock edition of 說文解字 — the
  public-domain page images from which Kaiyuan's traces were made; only their titles and
  locators are stored, as links back to Wikimedia Commons.
- `shuowenjiezi/shuowen` and other fonts listed in `docs/TECHNICAL_PLAN.md` — evaluated but
  not bundled.
- Multi-script packages evaluated in `docs/audit-hanzi-glyphs.md`: `zhouyongh/hanzi-glyphs` @
  `4c8dd2fe9ecb23bc6bd0c67a7cd55002e78bc836` (seal layer = the same 10,591 漢典 files plus 19
  auto-traced 小學堂 `xxt` SVGs; no primary gap fills, so not used), and every non-seal script
  layer of either multi-script package (not used; this app stays on 小篆).

## 7. Fonts embedded in the web build

The built site embeds only the 88 derived WOFF2 chunks listed above (under `dist/fonts/`),
covering four font families:

- `lxgw-seal-web.woff2` (1 chunk, 165 glyphs, 43,728 B) — from LXGW Seal;
- `seal-atlas-reviewed.woff2` + `seal-atlas-reviewed.part-001.woff2` …
  `part-009.woff2` (10 chunks, 1,160 glyphs, 1,107,652 B total) — from approved Kaiyuan
  traces;
- `seal-atlas-provisional.woff2` + `seal-atlas-provisional.part-001.woff2` …
  `part-075.woff2` (76 chunks, 9,658 glyphs, 9,684,620 B total) — from provisional Kaiyuan
  traces;
- `seal-atlas-zdic.woff2` (1 chunk, 151 glyphs, 101,020 B) — unverified 漢典 gap fills.

UI and body text use system font stacks; no other font files are distributed. Do not extract
the WOFF2 subsets for use as desktop fonts.

Licence texts shipped in `public/licenses/` (copied to `dist/licenses/`):
`Unicode-LICENSE-v3.txt`, `OpenCC-LICENSE.txt`, `LXGWSeal-OFL.txt`, `Kaiyuan-OFL.txt`
(official OFL 1.1 body + upstream copyright line + Seal Atlas addendum, §4) and
`Zdic-CC0.txt` (漢典 CC0 dedication and mirror notice, §5).
