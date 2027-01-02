# Glyph tiers, data, fonts and licences

This guide documents where each glyph and lookup table comes from, how the tiers and licences constrain one another, how the runtime loads chunks, and where to find the primary sources.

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
[the 漢典 layer audit](audit-hanzi-glyphs.md); the Shuowen gloss/label evaluation and
deferral are in [the Shuowen gloss evaluation](shuowen-glosses-evaluation.md).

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

See [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md) for file-level detail, modification
notes and copyright lines.

## Runtime loading and payload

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
- Shuowen text data (evaluated 2026-12-29, deferred): <https://github.com/shuowenjiezi/shuowen> · notes in [the Shuowen gloss evaluation](shuowen-glosses-evaluation.md)
