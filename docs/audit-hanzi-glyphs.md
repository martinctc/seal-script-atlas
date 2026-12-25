# Audit: multi-script hanzi-glyph candidates for 小篆 coverage

**Audited:** 2026-12-25 · **Scope:** 小篆 only · **Status:** audit complete; the recommended package was approved and **applied on 2026-12-25** — A's 151 漢典 gap fills are now the lowest `zdic` tier (CC0, unverified) and the Kaiyuan licence remediation is shipped. Sections 1–5 and the appendices are the pre-decision audit record; §6.2–§6.3 and §7–§8 note what changed, and §10 is the implementation record.

This report evaluates two external multi-script SVG packages as sources of additional 小篆 glyphs for Seal Atlas:

- **A** — [`changweihua/hanzi-glyphs-svg`](https://github.com/changweihua/hanzi-glyphs-svg) at `0760adbb5ec94dca127dcffbdafcc94321e026dd` (last push 2026-10-25; `1` star, `3` forks).
- **B** — [`zhouyongh/hanzi-glyphs`](https://github.com/zhouyongh/hanzi-glyphs) at `4c8dd2fe9ecb23bc6bd0c67a7cd55002e78bc836` (`0.1.0-beta`; last push 2026-11-29; `1` star, `1` fork).

Only their **seal layers** were assessed. Every other script layer (oracle bone, bronze, clerical, Chu, Qin, modern scripts) is outside this audit because the product stays on 小篆 for now.

## Verdict

| Question | Finding |
| --- | --- |
| Which candidate is needed? | **A is the canonical candidate.** A's seal layer is a cleaned copy of 漢典 (zdic.net) 小篆 SVGs released under CC0 1.0. |
| What does A add? | A fills **151 of our 296 `primary-none` identities**, raising any-glyph coverage from **10,983 / 11,328 (96.95%)** to **11,134 / 11,328 (98.29%)**. It fills no `secondary-none` identities. 194 identities remain without a glyph (145 primary + 49 secondary). |
| Is B needed separately? | **No.** All 10,591 of B's zdic seal SVGs are byte-for-byte identical to A's. B adds only 19 automatically traced 小學堂 (`xxt`) SVGs; they fill **0 primary-none** identities and only 5 secondary gaps. |
| Can A replace the existing fonts? | **No.** A is a lower-quality, lower-tier witness: CC0 but unverified, shallow provenance, and 68 of the 151 fills share exact bytes with another A row. It should only be a **new lowest glyph tier** for gaps, never replace LXGW or Kaiyuan. |
| Is A's licence clean? | **Yes, with the usual upstream caveats.** zdic's live terms explicitly dedicate 漢典書法 works under CC0 1.0; A's 10,591 provenance rows are CC0-1.0. zdic's dedication excludes rights it does not hold. |
| What is the licence problem found? | **Separate from A/B:** the upstream Kaiyuan `OFL.txt` we used to redistribute is a rewritten, non-official text. Our `THIRD_PARTY_NOTICES.md` called it the full SIL OFL 1.1 text; that claim was wrong. **Remediated 2026-12-25:** it is no longer shipped; `Kaiyuan-OFL.txt` is now composed from the official OFL 1.1 text, the upstream copyright line and an addendum (§6.3, §10). |
| Direction | **Approved and applied 2026-12-25:** A's 151 漢典 fills were adopted as the new lowest `zdic` tier (all 151, shared-image rows flagged, clearly labelled unverified), B and all other script layers were excluded, and the Kaiyuan notice/licence remediation was shipped. |

![Sample comparison: our current fonts vs A/B zdic vs B xxt](./audit-hanzi-glyphs-zoom.png)

*Sample render only (not a palaeographic review). Rows: 玉, 王, 皮, 折, 皇, 第, 圖, 萅; columns: our current web font, A/B zdic SVG, B xxt SVG. 皇, 第 and 圖 are gap fills. A wider sheet including zdic originals with watermarks is in [audit-hanzi-glyphs-sheet.png](./audit-hanzi-glyphs-sheet.png).*

## 1. Baseline and method

Baseline is the current committed application data:

- `src/data/seal-data.json`: **11,328** identities, **11,231** modern referents, 93 referents with 2–3 identities.
- `src/data/glyphs.json` tiers: `lxgw` 165, `reviewed` 1,160, `provisional` 9,658, `none` 345.
  (At audit time, i.e. before adopting A; after the adoption recorded in §10 these are
  `lxgw` 165, `reviewed` 1,160, `provisional` 9,658, `zdic` 151, `none` 194.)
- Primary identity is chosen exactly as `src/lib/engine.ts` does: identities are ordered by code point and then the four OpenCC `@reverse-prefer` promotions are applied to the front. This matters for the primary/secondary split; applying it changes one boundary case from the raw code-point order.
- A and B rows were joined to our data by **5-hex Unicode Seal code point**, not by modern character. A's `index.csv` and provenance rows cover 10,591 code points; `external.csv` covers all 11,328 Seal code points. B's `glyphs.csv`/`quality.csv` contain 183,714 rows across all layers; the 10,610 `layer == seal` rows were used.
- Cross-checks included A's index, provenance and external registry; B's manifest SHA-256 values; Git tree blob IDs; downloaded sample files; live zdic and 小學堂 licence pages; and three live zdic originals. Details are in §7.

## 2. Dataset facts

| | A: `changweihua/hanzi-glyphs-svg` | B: `zhouyongh/hanzi-glyphs` |
| --- | --- | --- |
| Pinned commit | `0760adbb5ec94dca127dcffbdafcc94321e026dd` | `4c8dd2fe9ecb23bc6bd0c67a7cd55002e78bc836` |
| Repo shape | Multi-script SVGs: oracle bone, bronze, seal, clerical, six modern font layers | Multi-script SVGs: 13 layers including oracle bone, bronze, seal, clerical, Chu, guwen, Qin, and six modern font layers |
| Root licence signal | GitHub detects `CC-BY-4.0` because the root `LICENSE` covers the JGW oracle batch; the seal layer is separately CC0 1.0 | No root licence detected; licences are per row in `glyphs.csv` + `LICENSES.md` |
| Seal files | **10,591** `glyphs/seal/*.svg` (plus `index.csv`, `external.csv`, `external.meta.json`, `README.md`); 49.5 MiB | **10,610** `glyphs/seal/*.svg`: the same 10,591 zdic files + 19 xxt files; 49.6 MiB |
| Seal sources | 100% `zdic` 小篆 (`source_id`, `source_url` per row) | 10,591 `zdic-zhuanshu` + 19 `xxt-xiaozhuan` |
| Seal licence | CC0-1.0 (docs + every `provenance/seal.jsonl` row) | CC0-1.0 for all 10,610 seal rows in `glyphs.csv` |
| Seal quality mark | No per-file quality grade; files are watermark-cleaned SVGs, with removal recorded per row | `zdic-zhuanshu` 10,591 rows: all `unverified`; `xxt-xiaozhuan` 19 rows: all `metric-passed` |
| Evidence | `glyphs/seal/index.csv` (10,591 rows), `glyphs/provenance/seal.jsonl` (10,591 rows), `glyphs/seal/external.csv` (11,328 rows) | `glyphs.csv` (183,714 rows), `quality.csv` (183,714 rows), `manifest.json` |
| Self-description | Complete multi-script SVG library with per-layer provenance | `0.1.0-beta` research package; README reports `76.23%` of the whole package lacks qualified evidence |

B's package-wide quality distribution is `unverified` 140,050 / `metric-passed` 18,384 / `byte-verified` 13,006 / `watermark-stripped` 12,274. Its seal zdic rows carry only `unverified`, even though B's documentation describes watermark stripping for many other rows.

## 3. Overlap with our 11,328 identities

Every one of A's 10,591 rows matches one of our identities; A has **zero rows outside our set** and **zero rows on a non-primary identity**. B's zdic rows are the same set, and its 19 xxt rows also map to identities in our set.

| Our current tier | Our identities | A covers | B zdic covers | B xxt adds | B total covers |
| --- | ---: | ---: | ---: | ---: | ---: |
| `lxgw` | 165 | 157 | 157 | +1 (白 `3E657`) | 158 |
| `reviewed` | 1,160 | 1,133 | 1,133 | +1 (折 `3D2CF`) | 1,134 |
| `provisional` | 9,658 | 9,150 | 9,150 | +12 | 9,162 |
| `none` | 345 | 151 | 151 | +5 | 156 |
| **Total** | **11,328** | **10,591** | **10,591** | **+19** | **10,610** |

### 3.1 The 345 current `none` identities

Applying the engine's primary rules:

| | Current | After A's 151 fills | After A + B's 19 xxt |
| --- | ---: | ---: | ---: |
| `primary-none` identities | 296 | 145 | 145 |
| `secondary-none` identities | 49 | 49 | 44 |
| **All `none` identities** | **345** | **194** | **189** |
| Distinct modern referents with at least one `none` identity | 344 | 193 | — |

- **A fills 151 / 296 `primary-none`** and **0 / 49 `secondary-none`**. All 151 are current primary identities for 151 distinct modern referents.
- **After A:** 194 identities remain without a glyph: 145 primary-none + 49 secondary-none. These 194 are precisely the identities for which A has neither a local glyph nor an upstream Kaiyuan pointer in `external.csv`.
- **B adds no primary-none fills beyond A.** Its xxt rows fill only five secondary-none identities: 邁 `U+3D4D5`, 謀 `U+3D6AD`, 皮 `U+3D901`, 豆 `U+3DE16`, 䘓 `U+3DE79`. After B, 189 identities remain (145 primary + 44 secondary).

### 3.2 Projected tier counts if A's 151 are adopted

| Tier | Current | Projected with A |
| --- | ---: | ---: |
| `lxgw` (LXGW Seal) | 165 | 165 |
| `reviewed` (Kaiyuan approved) | 1,160 | 1,160 |
| `provisional` (Kaiyuan auto/manual) | 9,658 | 9,658 |
| new `zdic` tier (CC0, unverified) | 0 | **151** |
| `none` | 345 | **194** |
| With any glyph | 10,983 (**96.95%**) | **11,134 (98.29%)** |

Examples of the 151 fills include 皇 `U+3D06C`, 第 `U+3DDA5`, 圖 `U+3E1D1`, 寓 `U+3E4EA`, 境 `U+3F8FC`, 揚 `U+3F39C`, 揭 `U+3F3A0`, 搖 `U+3F394`, 掉 `U+3F393`, 披 `U+3F390`, 愚 `U+3EEB0`, 怕 `U+3EE93`, 綜 `U+3F623`, 緯 `U+3F625`, 療 `U+3E5AD`, 云 `U+3F1EE`, 炳 `U+3ED3A`, 巍 `U+3EA59`, 焚 `U+3ED25`, 郴 `U+3E2A5`, 丽 `U+3EC4C`, 濟 `U+3EFD3`, 申 `U+3FBE1`, 閣 `U+3F2BB`, 虧 `U+3DDF2`, 罍 `U+3E0F2`, 禋 `U+3D02C`, 齔 `U+3D5B4`, 囮 `U+3E1E5`, 欂 `U+3E096`, 鼏 `U+3E3CD`, 豲 `U+3EB6D`, 駵 `U+3EBB1`, 鱧 `U+3F21D`, 瓴 `U+3F5CD`, 彆 `U+3F5FC`, 阠 `U+3FB65`, 阡 `U+3FB66`, 亖 `U+3FB72`. The full list is in [Appendix A.1](#appendix-a-151-primary-none-fills).

Still missing after A are common characters such as 由, 免, 亮, 池, 拯, 妥, 欄, 袞, 袀, 痼, 爿, 犫, 餒, 餳, 頎, 狒, 酓, 个, 吚, 曱 alongside many rare characters. The full remaining lists are in [Appendix B](#appendix-b-remaining-none-after-a).

### 3.3 A's 737 gaps and B's extra 19

A has no file for **737** of our identities: 543 are identities we already draw from Kaiyuan (508 `provisional`, 27 `reviewed`, 8 `lxgw`), and 194 are the residual `none` identities above. A's `external.csv` has `upstream_path` pointers for 10,980 Seal code points (10,437 of A's own files plus the 543 Kaiyuan-only gaps); the 151 gap fills are 漢典-only and have no Kaiyuan pointer.

B has no seal file for 718 of our identities. Its 19 B-only files are the xxt rows: 14 already have a drawn identity in our current data, and 5 are secondary-none. None fills a primary gap. See [Appendix C](#appendix-c-b-xxt-rows).

## 4. Candidate A: licence, provenance, quality

### 4.1 Licence: CC0 1.0, verified live

- A's seal layer is documented as **CC0 1.0** in its `README.md`, `THIRD_PARTY_NOTICES.md`, `LICENSE-DOCS`, and all 10,591 rows of `glyphs/provenance/seal.jsonl` (`license: "CC0-1.0"`).
- Live zdic terms checked on 2026-12-25 (`https://www.zdic.net/terms/`) state:

  > 漢典依《CC0 1.0 Public Domain Dedication》，將主站字詞典（www.zdic.net）、漢典古籍（gj.zdic.net）、漢典詩詞（sc.zdic.net）、漢典書法（sf.zdic.net）諸部作品，無償貢獻於公共領域，並放棄作品所享之著作權，及一切相關與鄰接之法律權利。上述聲明所指，為漢典依法享有或有權處分相關權利之作品及資料，不及第三方依法享有之權利。

  This explicitly covers 漢典書法 (`sf.zdic.net`) works. The last sentence is the normal caveat that zdic cannot dedicate third-party rights; it does not impose an attribution or share-alike condition on what zdic does own.
- **Do not treat A's repository as a whole as CC0.** GitHub's root detector reports `CC-BY-4.0` because the root `LICENSE` covers the JGW oracle batch. A's own docs/indices say CC0; the seal layer has its own CC0 provenance. Only the seal layer and its metadata would be used here, under the layer's CC0 terms.
- `external.csv` contains columns derived from Unicode `SealSources.txt`; A's own compilation of that table is CC0, but the underlying Unicode-derived columns would carry Unicode License v3 if copied. This is not needed: our registry already comes from pinned Unicode data.
- No ND, NC, AGPL or other restricted licence appears in the seal layer. The sample glyphs are ordinary outline SVGs, not generated or model-drawn.

### 4.2 Provenance: useful but shallow, and over-described upstream

Each A row points to the zdic image URL, an associated zdic page URL, an upstream `source_id`, pre-cleaning `source_sha256`, post-cleaning `sha256`, and a 2026-10-22 capture time. That is better than a bare URL, but it is **asset-level provenance**, not edition-level scholarship:

| Field | What is actually in A's 10,591 rows | Consequence |
| --- | --- | --- |
| `period`, `source_number` | Empty for all 10,591 rows | Cannot date a form from A's metadata |
| `variant` / `source_book` | 10,584 = `說文‧X部` only (540 radicals); 6 = `說文古文`; 1 = `說文籀文` (亣 `U+3EDFF`); **0 = `或體`** | A does not actually store a four-way `正篆/古文/籀文/或體` classification, despite its README saying so |
| `seal_candidates` | Always the row's own code point | No independent candidate list |
| `seal_note` | Empty 10,504; `opencc-deviation` 1 (`U+3D06D`); `multi:2` 82; `multi:3` 4 | Notes only 86 moderns with multiple identities; 7 multi-identity moderns have no A glyph |
| Witness/edition | No scan page, edition, juan, or page-level locator | Can say "漢典小篆 SVG, source_id X, captured 2026-10-22"; cannot cite "CCZ page N" or a specific 《說文》 edition |

For the 151 gap fills specifically: **149 have only `部次`** and **2 are explicitly `古文`** — 𠄞 `U+3D007` and 𠄟 `U+3D010`. A's notices overstate the classification in two places: its README says the layer records 正篆 / 古文 / 籀文 / 或體, and its `THIRD_PARTY_NOTICES.md` says every row's source note is `說文‧X部`, which is contradicted by the six `古文` and one `籀文` rows. We should copy only the raw data and always display our own accurate labels ("漢典小篆 · CC0 · unverified"), not repeat A's `正篆` claim for the 149.

### 4.3 Duplicate and reused glyph bytes

| Check | Result |
| --- | ---: |
| Distinct `sha256` among 10,591 files | **9,434** |
| Duplicate groups | 986 (840 × 2, 121 × 3, 25 × 4) |
| Files whose zdic `source_id` numeric part differs from their own modern Unicode | 4,509 |
| Files sharing a `source_id` with another row | 2,139 |
| Shared `source_id` groups spanning more than one modern character | 984 |
| Gap fills (of 151) sharing exact bytes with another A row | **68** |
| Gap fills with unique bytes | **83** |

zdic often uses one 小篆 image for a headword and its related forms, which is why source IDs repeat: `弌` uses the image for 一 (`27_4E00`), `丽` uses the image for 麗 (`27_9E97`), `春`/`萅` share `27_6625`, `皇`/`𦤃` share `27_7687`, `第`/`弟` share `27_5F1F`. Among the 151 gap fills, examples of exact sharing are:

- 皇 `U+3D06C` with 𦤃 `U+3D06B` (`27_7687`);
- 丽 `U+3EC4C` with 麗 `U+3EC4A`, 𠀙 `U+3EC4B`, 𠧥 `U+3EC4D` (`27_9E97`);
- 禋 `U+3D02C` with 𥛿 `U+3D02A` (`27_798B`);
- 第 `U+3DDA5` with 弟 `U+3DF9B` (`27_5F1F`).

This does not make the files unusable — CC0 is clean and the mapping may reflect a legitimate 重文/异体 form — but it means **68 "fills" are not independent glyph witnesses for that identity**. If shown, they should carry a "shared image" note (or be treated as reuse of another identity's drawing) and never be promoted to a reviewed tier.

### 4.4 Visual and technical quality

The inspected SVGs — the sampled gap fills and the 12 files downloaded for hash verification — are simple outline files:

- `viewBox="0 0 400 400"`, 1–4 `<path>` elements in inspected samples, dark fill around `#0101xx`; no `<image>` or bitmap wrapper in the samples.
- File sizes: min 519 B, median 4,902 B, max 10,625 B across A's 10,591 seal files; total 49.5 MiB.
- 12/12 sampled A files matched their recorded `sha256` in A's index.
- Three live zdic originals fetched with their required `Referer: https://www.zdic.net/` header (`27_7687`, `27_5716`, `27_6625`) matched A's recorded `source_sha256` and contained near-white watermark elements; A's cleaned files remove 1, 2 or 8 near-white watermark elements (10,591 removal records).
- In the rendered sample, zdic outlines are clean and legible. They are not uniform in weight or style, as expected from a web collection, and this was not a palaeographic quality review.

![Wider sample sheet including zdic originals](./audit-hanzi-glyphs-sheet.png)

**What A cannot support:** a claim that every glyph is an independently verified 正篆, that a specific 《說文》 edition/page is the witness, or that a zdic image unique to one modern character is necessarily a distinct historical form for that character. A is suitable only as a lowest "unverified cc0" tier with per-row caveats.

## 5. Candidate B: same data plus 19 xxt traces

### 5.1 B's zdic files are A's files

Git tree blob IDs for all common paths under `glyphs/seal/` are identical: **10,591 / 10,591** common SVGs have the same Git blob SHA-1 and size; B has exactly **19** extra files and A has none that B lacks. The 12 downloaded sample files matched both A's index `sha256` and B's file bytes. B's `glyphs.csv` and `quality.csv` SHA-256 values match its `manifest.json` (183,714 rows each), so B's packaging is internally consistent, but its zdic seal content adds nothing over A.

### 5.2 The 19 xxt rows

B's 19 extras are `xxt-xiaozhuan`, all CC0-1.0 per B's row licence and `metric-passed`. They are **auto-traced** from 小學堂 PNG images rendered with fonts named `北師大說文小篆` / `北師大說文重文`; they are not byte-verified and not manually reviewed.

| Effect on our identities | Count | Details |
| --- | ---: | --- |
| Fill a `primary-none` identity | **0** | None |
| Fill a `secondary-none` identity | **5** | 邁 `3D4D5`, 謀 `3D6AD`, 皮 `3D901`, 豆 `3DE16`, 䘓 `3DE79` |
| Another witness for an already-drawn identity | 14 | 12 more on `provisional`, 1 on `reviewed` (折 `3D2CF`), 1 on `lxgw` (白 `3E657`); includes 健 `3E6A6`, B's only primary-role xxt row and already provisional in our data |

So B's incremental coverage is at most **five secondary-none identities**, not a coverage lever for any modern referent whose preferred identity is missing. If we ever want those five, they should be reviewed individually; there is no reason to ingest B as a package.

### 5.3 xxt licence caveat

The live 小學堂 licence page (`https://xiaoxue.iis.sinica.edu.tw/License/License`, saved 530-byte HTML) says:

> 使用者操作本網站查詢介面所得之各解析度「字形圖片」及字形屬性資訊，權利人特於此明示主張以 CC0 1.0 通用方式，在法律許可的範圍內，拋棄該字形圖片及字形屬性資訊依著作權法可得享有之權利，使用者當可安心再行利用該查詢字形圖片及字形屬性資訊。

That is a clear CC0 statement for xxt query-result images. B's SVGs are traced derivatives of PNGs rendered from the 北師大 fonts, however, and the xxt statement does not expressly discuss rights in that underlying font software. This is an extra residual caveat that A's direct zdic SVG layer does not have. Together with the lack of primary coverage, B's xxt layer is not recommended.

## 6. Separate licence finding: upstream Kaiyuan `OFL.txt` is not official OFL 1.1

This is an **existing-app issue discovered during the audit**, independent of whether A or B is adopted.

### 6.1 What upstream actually ships

- Upstream `frankslin/kaiyuan-small-seal-font` @ `97433695858330ec9fdb7de9c4604da2f635eba6` has **no root `LICENSE`**; its only licence-named file is `OFL.txt` (5,422 bytes, 110 lines).
- That file is **not the official SIL OFL 1.1 text** (official text is 4,599 bytes). Its preamble is rewritten; conditions 1–2 match official OFL, but conditions 3–10 are custom/mixed, and official protections such as the Reserved Font Name definition/clause, the "distribute only under this licence" clause, `TERMINATION` and parts of the warranty disclaimer are missing or different. GitHub reports the repository's licence as `NOASSERTION`.
- Upstream prose nevertheless repeatedly states an OFL 1.1 intent for the fonts: `README.md` says the fonts are released under SIL OFL 1.1; `AGENTS.md` says "Output fonts are released under the SIL Open Font License 1.1", while saying the pipeline scripts' licence is still to be decided and that no `LICENSE` file should be added for them. `README.md` also says the glyphs are traced from public-domain woodblock scans and "可依 OFL 自由修改、再發行". `glyphs/**` itself has no directory-level licence mark.
- A's own audit reached the same conclusion and refused to vendor Kaiyuan SVGs, keeping only pointer rows until upstream supplies a proper licence file (A `glyphs/seal/README.md`, "上游许可状态").

### 6.2 What our repository did before remediation (pre-decision state)

| Location | State before 2026-12-25 |
| --- | --- |
| `public/licenses/Kaiyuan-OFL.txt` | Byte copy of upstream's 5,422-byte non-official `OFL.txt` |
| `scripts/build_assets.py` (`copy_licenses()`) | Copied `CACHE/kaiyuan/OFL.txt` straight into `public/licenses/` |
| `THIRD_PARTY_NOTICES.md` §4 | Called `public/licenses/Kaiyuan-OFL.txt` "the full SIL OFL 1.1 text" and said the fonts are under OFL 1.1 |
| `README.md` licence table and constraints | Repeated the `SIL OFL 1.1` claim and shipped the same file |
| Derived assets | `seal-atlas-reviewed.woff2` (1,160 glyphs, ~1.07 MB) and `seal-atlas-provisional.woff2` (9,658 glyphs, ~9.29 MB), generated from Kaiyuan SVGs with new family names; their name tables carry the upstream copyright line and "Licensed under the SIL Open Font License, Version 1.1" |

### 6.3 Assessment and remediation (applied 2026-12-25)

Upstream's repeated written OFL 1.1 intent for output fonts and the explicit statement that
the glyphs may be modified and redistributed under OFL is a credible basis for our derived
fonts, especially since we use new family names and add our own modification notice. But
**our documents used to misrepresent the copied upstream file as the official OFL text**, and
upstream's lack of a directory-level licence mark on `glyphs/**` is a residual ambiguity that
only upstream can fully remove. The repository no longer describes the copied file as official
OFL 1.1 text.

Remediation applied on 2026-12-25:

1. `public/licenses/Kaiyuan-OFL.txt` is replaced by the **official SIL OFL 1.1 text** (from
   <https://openfontlicense.org/documents/OFL.txt>, 4,599 bytes, pinned as
   `scripts/templates/OFL-1.1.txt`, sha256
   `1d361a8f8e8ce6e68457dcd93fb56e162e6baa3bbb7e7573a290d44399f6b57e`) prefixed with the
   upstream copyright line, plus the `scripts/templates/Kaiyuan-OFL-note.txt` addendum. No
   Reserved Font Name is claimed; we use new family names. The upstream copyright line stays
   in the generated fonts' name tables.
2. `scripts/build_assets.py` no longer copies upstream's defective `OFL.txt`;
   `compose_kaiyuan_ofl()` emits the official text from the pinned local template, verifies
   the template SHA-256, extracts the upstream copyright line, and substitutes the template
   hash into the addendum. The result is 6,500 bytes, LF-only.
3. `THIRD_PARTY_NOTICES.md` §4 and the `README.md` licence table/constraints state plainly
   that upstream's own `OFL.txt` is non-official, quote the upstream README/AGENTS OFL 1.1
   statements and glyph-modification permission relied on, list our modifications
   (SVG → quadratic outlines → renamed WOFF2), and record the residual ambiguity.
4. Filing an upstream issue/PR asking for a proper `LICENSE` file and per-directory licence
   marking for `glyphs/**` and the scripts remains optional and has **not** been done; it is
   the only way to remove the residual uncertainty.
5. Kaiyuan was kept rather than dropped: dropping it would collapse coverage to LXGW alone
   (165 identities, 1.46%), or to LXGW plus A's zdic layer at best 10,599 identities
   (93.57%), and would lose the reviewed CCZ tier.

## 7. Decision and recommendation history

**Recommended package (A only, new lowest tier) — approved and applied 2026-12-25:**

1. **Adopt A's 151 gap fills as a new lowest tier** (`zdic` / label “漢典小篆 · unverified”),
   below `provisional` and above `none`. It applies only to the 151 current primary-none
   identities; higher tiers are never overwritten.
   - Default sub-option chosen: **all 151 fills**, with the 68 shared-byte rows marked
     “shared image” and the two explicit 古文 rows labelled 古文. Coverage: 11,134 / 11,328 =
     **98.29%**.
   - The stricter sub-option (only the 83 unique-byte fills) was not taken; the layer is
     explicitly unverified/CC0 and the shared-image flag preserves the distinction.
2. **Do not adopt B's xxt layer and do not add B as a separate dataset.** It adds 0 primary
   fills and only 5 secondary fills, with an extra font-provenance caveat. Not adopted.
3. **Do not replace Kaiyuan or LXGW with A.** A's 10,440 other existing glyphs are at most an
   optional future second-witness layer, not part of this adoption. Not replaced.
4. **Kaiyuan licence-file/documentation remediation in §6.3** approved as a separate package
   and shipped.
5. **Stay on 小篆.** No other script layer was fetched or added. The next coverage lever
   remains the reviewed modern-character → Shuowen headword/重文 alias layer (e.g. 春 → 萅),
   not another script family.

**Questions that were put to the user (answered 2026-12-25):**

- Adopt A's 151 as a new lowest CC0 `zdic` tier — **all 151 with shared-image flags**, only
  the 83 unique-byte fills, or hold? → all 151 with shared-image flags.
- Apply the Kaiyuan licence/notice remediation now, or defer? → apply now.
- Confirm B/xxt exclusion and no other script layers. → confirmed.

## 8. Integration touchpoints (as implemented)

| Area | What was done |
| --- | --- |
| Pin/fetch | A pinned at `0760adbb5ec94dca127dcffbdafcc94321e026dd`. `scripts/fetch_sources.mjs --only=zdic` fetches the seal-layer index/provenance/docs and the 151 fill SVGs; `scripts/zdic-fills.json` pins the 6 metadata files (bytes + SHA-256) and the 151 fills (cp + SHA-256). B and all non-seal layers are excluded. |
| Build | `scripts/build_assets.py`: `load_zdic()` verifies metadata and SVGs against the manifest and cross-checks `index.csv` with `provenance/seal.jsonl`; `build_data()` adds the `zdic` tier only where the tier is `none`, asserts the selected set equals the manifest; `glyph_from_zdic_svg()` / `build_zdic_font()` emit `public/fonts/seal-atlas-zdic.woff2` (family `Seal Atlas Zdic`, `licenseInfoURL` CC0) with transform `(2.5, 0, 0, -2.5, 0, 880)`; `compose_kaiyuan_ofl()` and `copy_licenses()` emit the remediated licences and `Zdic-CC0.txt`. `make_font()` gained `license_info_url` and uses `BUILD_DATE` in the unique ID. |
| Data | `src/data/glyphs.json`: `zdic` tier and `glyph.zdic` provenance (`sourceId`, `pageUrl`, `sourceUrl`, `sourceImageId`, `sha256`, `sourceSha256`, `capturedAt`, `modification`, `form`, `book`, optional `sharedWith`) for the 151 fills only; no CCZ record on `zdic` rows. `src/data/seal-data.json` `meta` gains `zdicRows` 10,591, `zdicFills` 151, `zdicShared` 68, `zdicGuwen` 2, `pinned.hanzi_glyphs_svg`; no identities changed. `src/lib/types.ts` adds `zdic` to `GlyphTier` plus `ZdicForm` and `ZdicProvenance`. |
| Engine/UI | `src/lib/engine.ts` initialises the `zdic` tier count; `src/lib/labels.ts` adds `TIER_INFO.zdic` (“漢典小篆 · unverified”); `src/App.tsx` adds the tier to `TIER_ORDER`, a fifth licence link (`Zdic-CC0.txt`), the renamed toggle “Show provisional & unverified”, legend and about text; `GlyphStrip.tsx`, `SealGlyph.tsx`, `DetailPanel.tsx` and `styles.css` add the `Z` badge, slate/dotted styling, hidden `Z` placeholders and the 漢典 provenance box (form, source ID, licence, capture/watermark note, shared-image list with tiers and links, both hashes, links to the 漢典 page/image and mirror SVG). No higher tier is overridden. |
| Notices/docs | `THIRD_PARTY_NOTICES.md` (zdic row + §5, revised §4, font/licence lists), `README.md` (intro, tiers, presets, licences, verification, limitations), this report, `docs/TECHNICAL_PLAN.md`; `public/licenses/Kaiyuan-OFL.txt` replaced and `public/licenses/Zdic-CC0.txt` added. |
| Tests/verification | `tests/engine.test.ts` (tier counts, 漢典 provenance, gap-fill/no-override checks, updated preset tiers); `scripts/verify_data.mjs` (five tiers, zdic shape and provenance checks, meta counts/pin, spot checks for 皇 `U+3D06C`, `U+3D007`, `U+3D010`, `U+3D355`, Kaiyuan OFL composition, `Zdic-CC0.txt`, and cached-cache cross-checks). See §10 for results. |

## 9. Reproduction notes and sources

### Pins and raw metadata

- A commit: `https://github.com/changweihua/hanzi-glyphs-svg/commit/0760adbb5ec94dca127dcffbdafcc94321e026dd`
  - `https://raw.githubusercontent.com/changweihua/hanzi-glyphs-svg/0760adbb5ec94dca127dcffbdafcc94321e026dd/glyphs/seal/index.csv` (2,291,623 B)
  - `.../glyphs/seal/external.csv` (1,413,677 B)
  - `.../glyphs/provenance/seal.jsonl` (10,518,473 B)
  - `.../glyphs/seal/README.md` (10,440 B)
  - SVGs: `.../glyphs/seal/<5-hex cp>.svg`
- B commit: `https://github.com/zhouyongh/hanzi-glyphs/commit/4c8dd2fe9ecb23bc6bd0c67a7cd55002e78bc836`
  - `.../glyphs.csv` (31,324,414 B), `.../quality.csv` (5,884,373 B), `.../manifest.json` (695 B), `.../LICENSES.md`
  - SVGs: `.../glyphs/seal/<5-hex cp>.svg`
- A seal blob identities and B seal blob identities were compared with Git tree objects (`git ls-tree -r <sha> glyphs/seal`); the recursive GitHub trees API was truncated for both repos and was navigated manually. Equivalent local commands:

  ```sh
  git clone --filter=blob:none --no-checkout https://github.com/changweihua/hanzi-glyphs-svg A
  git -C A fetch origin 0760adbb5ec94dca127dcffbdafcc94321e026dd
  git -C A checkout FETCH_HEAD -- glyphs/seal glyphs/provenance/seal.jsonl
  git clone --filter=blob:none --no-checkout https://github.com/zhouyongh/hanzi-glyphs B
  git -C B fetch origin 4c8dd2fe9ecb23bc6bd0c67a7cd55002e78bc836
  git -C B checkout FETCH_HEAD -- glyphs/seal
  git -C A ls-tree -r 0760adbb5ec94dca127dcffbdafcc94321e026dd glyphs/seal
  git -C B ls-tree -r 4c8dd2fe9ecb23bc6bd0c67a7cd55002e78bc836 glyphs/seal
  ```

### Checks to rerun

- **Overlap/primary rule:** load `src/data/seal-data.json` and `src/data/glyphs.json`; order each modern's identities by code point, apply the four `@reverse-prefer` promotions as `src/lib/engine.ts` does, take the first as primary, count tiers, then join A's `index.csv` by `int(codepoint, 16)` (or B's `glyphs.csv` seal rows by `int(path[:-4], 16)`).
- **Hashes:** `sha256sum` each downloaded A SVG against A's index; `git ls-tree` blob IDs for A/B; `sha256sum` B's `glyphs.csv` and `quality.csv` against `manifest.json`; compare any zdic original to A's `source_sha256` after fetching with `Referer: https://www.zdic.net/` (without it, `img.zdic.net` returns 403).
- **Licences live-checked 2026-12-25:**
  - zdic terms: <https://www.zdic.net/terms/> (CC0 statement quoted in §4.1; it applies to 漢典書法 `sf.zdic.net`).
  - 小學堂 licence: <https://xiaoxue.iis.sinica.edu.tw/License/License> (CC0 statement quoted in §5.3; saved page was 530 B).
  - Official OFL 1.1: <https://openfontlicense.org/documents/OFL.txt> (4,599 B); upstream non-official file: <https://github.com/frankslin/kaiyuan-small-seal-font/blob/97433695858330ec9fdb7de9c4604da2f635eba6/OFL.txt> (5,422 B).
- **zdic page probes:** `https://www.zdic.net/hans/<char>/xiaozhuan` returns the same image ID for characters sharing a form, e.g. 第/弟 → `27_5F1F`, 春/萅 → `27_6625`, 皇/𦤃 → `27_7687`; 由/免/亮/池 returned no 小篆 image, matching their remaining-missing status.
- **Visual samples:** rendered with headless Edge from `audit-hanzi-glyphs-zoom.png` / `audit-hanzi-glyphs-sheet.png`; sample SVGs and fonts are not redistributed in this repo, only the two PNGs in `docs/`.

## Appendix A: 151 primary-none fills

<details>
<summary>Open Appendix A.1 — full table of 151 filled identities (modern char, Seal cp, A form, zdic source_id, shared-image rows)</summary>

### A.1  151 `primary-none` identities filled by A

`form` is what A's `source_book`/`variant` actually records (`部次` = only `說文‧X部`, not an independently confirmed 正篆 label). `shared image` lists other A rows with the same `sha256`.

| # | Modern | Seal cp | A form | A zdic source_id | Shared image with |
|---:|---|---|---|---|---|
| 1 | 𠄞 | U+3D007 | 古文 | `27_F3F2` | U+3D006 丄, U+3D008 上 |
| 2 | 𠄟 | U+3D010 | 古文 | `27_F407` | U+3D00F 丅, U+3D011 下 |
| 3 | 禋 | U+3D02C | 部次 | `27_798B` | U+3D02A 𥛿 |
| 4 | 皇 | U+3D06C | 部次 | `27_7687` | U+3D06B 𦤃 |
| 5 | 𣥂 | U+3D4B8 | 部次 | `27_F553` | — |
| 6 | 拪 | U+3D509 | 部次 | `27_9077` | U+3D507 𨙞, U+3D508 𢰕 |
| 7 | 齔 | U+3D5B4 | 部次 | `27_9F54` | — |
| 8 | 𠀬 | U+3D66B | 部次 | `27_F47D` | U+3D66A 㐁 |
| 9 | 譪 | U+3D6CF | 部次 | `27_85F9` | U+3D6CE 藹 |
| 10 | 謵 | U+3D766 | 部次 | `27_8B35` | — |
| 11 | 𧫢 | U+3D784 | 部次 | `27_E224` | U+3D783 𧭅 |
| 12 | 詎 | U+3D7A8 | 部次 | `27_8A4E` | — |
| 13 | 謏 | U+3D7A9 | 部次 | `27_8B0F` | — |
| 14 | 𠃋 | U+3D88A | 部次 | `27_F600` | U+3D889 厷, U+3D88B 肱 |
| 15 | 𩁳 | U+3DADF | 部次 | `27_F09A` | U+3DADA 𪇠, U+3DADC 𩁣, U+3DAE0 𩀙 |
| 16 | 鷊 | U+3DB0E | 部次 | `27_9D82` | U+3DB0D 鶃, U+3DB0F 𪁌 |
| 17 | 𣨐 | U+3DB8A | 部次 | `27_6B82` | U+3DB88 殂, U+3DB89 𡲡 |
| 18 | 㱻 | U+3DB9E | 部次 | `27_E37E` | — |
| 19 | 𧤼 | U+3DCE1 | 部次 | `27_E3D9` | — |
| 20 | 𧤽 | U+3DD2A | 部次 | `27_E3F2` | U+3DD29 籆 |
| 21 | 第 | U+3DDA5 | 部次 | `27_5F1F` | U+3DF9B 弟 |
| 22 | 虧 | U+3DDF2 | 部次 | `27_8667` | U+3DDF3 𧇾 |
| 23 | 𧇾 | U+3DDF3 | 部次 | `27_8667` | U+3DDF2 虧 |
| 24 | 㰻 | U+3DDFC | 部次 | `27_E73C` | — |
| 25 | 欂 | U+3E096 | 部次 | `27_6991` | U+3E083 榑 |
| 26 | 罍 | U+3E0F2 | 部次 | `27_6AD1` | U+3E0F1 櫑, U+3E0F3 𥃇, U+3E0F4 𦉩 |
| 27 | 𦉩 | U+3E0F4 | 部次 | `27_6AD1` | U+3E0F1 櫑, U+3E0F2 罍, U+3E0F3 𥃇 |
| 28 | 圖 | U+3E1D1 | 部次 | `27_5716` | — |
| 29 | 𣏔 | U+3E1E3 | 部次 | `27_56F0` | U+3E1E2 困 |
| 30 | 囮 | U+3E1E5 | 部次 | `27_56EE` | U+3E1E6 㘥 |
| 31 | 㘥 | U+3E1E6 | 部次 | `27_56EE` | U+3E1E5 囮 |
| 32 | 𡧋 | U+3E21F | 部次 | `27_8CA7` | U+3E21E 貧 |
| 33 | 𨝠 | U+3E25E | 部次 | `27_E561` | — |
| 34 | 鄖 | U+3E298 | 部次 | `27_9116` | — |
| 35 | 郴 | U+3E2A5 | 部次 | `27_90F4` | — |
| 36 | 𣋴 | U+3E332 | 部次 | `27_66B4` | U+3E331 㬥 |
| 37 | 暬 | U+3E33B | 部次 | `27_E5A2` | — |
| 38 | 𠻖 | U+3E377 | 部次 | `27_E5AD` | U+3E376 曐, U+3E378 星 |
| 39 | 鼏 | U+3E3CD | 部次 | `27_9F0F` | — |
| 40 | 寓 | U+3E4EA | 部次 | `27_5BD3` | U+3E4EB 庽 |
| 41 | 㝌 | U+3E4ED | 部次 | `27_E628` | — |
| 42 | 𡬑 | U+3E53F | 部次 | `27_5BE4` | U+3E53E 寤 |
| 43 | 㾈 | U+3E56E | 部次 | `27_E651` | — |
| 44 | 療 | U+3E5AD | 部次 | `27_E663` | U+3E5AC 𤻲 |
| 45 | 𢄢 | U+3E605 | 部次 | `27_E67B` | — |
| 46 | 儦 | U+3E69B | 部次 | `27_5126` | — |
| 47 | 𠏮 | U+3E76D | 部次 | `27_E6CC` | — |
| 48 | 褋 | U+3E7D0 | 部次 | `27_890B` | U+3E7CF 𧝵 |
| 49 | 𦨉 | U+3E888 | 部次 | `27_EEAE` | — |
| 50 | 覝 | U+3E8BB | 部次 | `27_899D` | — |
| 51 | 𩠪 | U+3E93F | 部次 | `27_984F` | U+3E93D 顏, U+3E93E 𩕝 |
| 52 | 𩠣 | U+3E952 | 部次 | `27_9830` | U+3E950 頰, U+3E951 𩔯 |
| 53 | 鬋 | U+3E9DB | 部次 | `27_9B0B` | U+3E9DA 𩮣 |
| 54 | 𩲡 | U+3EA36 | 部次 | `27_9B3C` | U+3EA34 鬼, U+3EA35 𩲚 |
| 55 | 䰡 | U+3EA3A | 部次 | `27_E7BB` | — |
| 56 | 魖 | U+3EA3B | 部次 | `27_9B56` | — |
| 57 | 巍 | U+3EA59 | 部次 | `27_5DCD` | — |
| 58 | 𡷨 | U+3EA8A | 部次 | `27_E7D1` | — |
| 59 | 硜 | U+3EB30 | 部次 | `27_78EC` | U+3EB2D 磬, U+3EB2E 殸, U+3EB2F 𥓕 |
| 60 | 豲 | U+3EB6D | 部次 | `27_8C72` | — |
| 61 | 駵 | U+3EBB1 | 部次 | `27_9A2E` | U+3EBB0 驑 |
| 62 | 𩢾 | U+3EBF8 | 部次 | `27_E831` | — |
| 63 | 丽 | U+3EC4C | 部次 | `27_9E97` | U+3EC4A 麗, U+3EC4B 𠀙, U+3EC4D 𠧥 |
| 64 | 焚 | U+3ED25 | 部次 | `27_711A` | U+3ED24 燓 |
| 65 | 炳 | U+3ED3A | 部次 | `27_70B3` | — |
| 66 | 焯 | U+3ED3B | 部次 | `27_712F` | — |
| 67 | 䵮 | U+3ED77 | 部次 | `27_E8A0` | — |
| 68 | 𣅳 | U+3EDCB | 部次 | `27_6603` | U+3E315 𣅛 |
| 69 | 怕 | U+3EE93 | 部次 | `27_6015` | — |
| 70 | 惄 | U+3EE98 | 部次 | `27_60C4` | — |
| 71 | 愞 | U+3EEA6 | 部次 | `27_61E6` | U+3EEA5 懦 |
| 72 | 懱 | U+3EEAF | 部次 | `27_61F1` | — |
| 73 | 愚 | U+3EEB0 | 部次 | `27_611A` | — |
| 74 | 㥒 | U+3EEB2 | 部次 | `27_E903` | — |
| 75 | 懝 | U+3EEB4 | 部次 | `27_E904` | — |
| 76 | 忮 | U+3EEB5 | 部次 | `27_5FEE` | — |
| 77 | 諐 | U+3EEDB | 部次 | `27_6106` | U+3EED8 愆, U+3EEDA 𠏘 |
| 78 | 𢤒 | U+3EF2C | 部次 | `27_60A3` | U+3EF2A 患 |
| 79 | 沭 | U+3EFC5 | 部次 | `27_6CAD` | — |
| 80 | 濟 | U+3EFD3 | 部次 | `27_6FDF` | — |
| 81 | 洺 | U+3F15C | 部次 | `27_6D3A` | — |
| 82 | 湲 | U+3F15E | 部次 | `27_6E72` | — |
| 83 | 𣿑 | U+3F161 | 部次 | `27_6E2F` | — |
| 84 | 瀦 | U+3F162 | 部次 | `27_7026` | — |
| 85 | 𤅤 | U+3F163 | 部次 | `27_E970` | — |
| 86 | 云 | U+3F1EE | 部次 | `27_96F2` | U+3F1ED 雲 |
| 87 | 鮍 | U+3F214 | 部次 | `27_E9AC` | — |
| 88 | 䱂 | U+3F215 | 部次 | `27_E9AD` | — |
| 89 | 鮒 | U+3F216 | 部次 | `27_9B92` | — |
| 90 | 𩷏 | U+3F217 | 部次 | `27_E9AE` | — |
| 91 | 鱧 | U+3F21D | 部次 | `27_9C67` | — |
| 92 | 𦤴 | U+3F27E | 部次 | `27_81F3` | U+3F27D 至 |
| 93 | 臸 | U+3F283 | 部次 | `27_81F8` | — |
| 94 | 閜 | U+3F2B8 | 部次 | `27_959C` | — |
| 95 | 閣 | U+3F2BB | 部次 | `27_95A3` | — |
| 96 | 𨳿 | U+3F2BE | 部次 | `27_9592` | U+3F2BC 閒 |
| 97 | 𢫶 | U+3F31E | 部次 | `27_E9F9` | U+3F31C 𢷎, U+3F31D 拜, U+3F31F 𣬓 |
| 98 | 𢱀 | U+3F38D | 部次 | `27_63EB` | U+3DF98 揫 |
| 99 | 摟 | U+3F38E | 部次 | `27_645F` | — |
| 100 | 抎 | U+3F38F | 部次 | `27_628E` | — |
| 101 | 披 | U+3F390 | 部次 | `27_62AB` | — |
| 102 | 𤸪 | U+3F391 | 部次 | `27_EA10` | — |
| 103 | 㧘 | U+3F392 | 部次 | `27_EA11` | — |
| 104 | 掉 | U+3F393 | 部次 | `27_6389` | — |
| 105 | 搖 | U+3F394 | 部次 | `27_6416` | — |
| 106 | 搈 | U+3F395 | 部次 | `27_EA12` | — |
| 107 | 𢴧 | U+3F396 | 部次 | `27_EA13` | — |
| 108 | 揂 | U+3F397 | 部次 | `27_63C2` | — |
| 109 | 掔 | U+3F398 | 部次 | `27_6394` | — |
| 110 | 捀 | U+3F399 | 部次 | `27_6340` | — |
| 111 | 𢹏 | U+3F39A | 部次 | `27_EA14` | — |
| 112 | 揚 | U+3F39C | 部次 | `27_63DA` | — |
| 113 | 擧 | U+3F39E | 部次 | `27_8209` | — |
| 114 | 掀 | U+3F39F | 部次 | `27_6380` | — |
| 115 | 揭 | U+3F3A0 | 部次 | `27_63ED` | — |
| 116 | 抍 | U+3F3A1 | 部次 | `27_EA16` | U+3F3A3 撜 |
| 117 | 撜 | U+3F3A3 | 部次 | `27_EA16` | U+3F3A1 抍 |
| 118 | 擣 | U+3F3CD | 部次 | `27_64E3` | U+3F3CC 𢶈 |
| 119 | 挼 | U+3F3D4 | 部次 | `27_637C` | U+3F3D3 捼 |
| 120 | 揅 | U+3F3DB | 部次 | `27_7814` | U+3EB39 硏 |
| 121 | 摻 | U+3F432 | 部次 | `27_E5AF` | U+3E379 曑, U+3E37A 𠻝, U+3FB6D 厽 |
| 122 | 嬎 | U+3F462 | 部次 | `27_5B14` | U+3F461 𡢎 |
| 123 | 𡢓 | U+3F482 | 部次 | `27_5AA7` | U+3F481 媧 |
| 124 | 妎 | U+3F4F1 | 部次 | `27_598E` | — |
| 125 | 妬 | U+3F4F3 | 部次 | `27_5992` | U+3F4F2 妒 |
| 126 | 孈 | U+3F510 | 部次 | `27_5B48` | — |
| 127 | 戩 | U+3F576 | 部次 | `27_6229` | — |
| 128 | 匛 | U+3F5AF | 部次 | `27_67E9` | U+3F5B0 柩, U+3F5B1 𠥬 |
| 129 | 𠥬 | U+3F5B1 | 部次 | `27_67E9` | U+3F5AF 匛, U+3F5B0 柩 |
| 130 | 瓴 | U+3F5CD | 部次 | `27_74F4` | — |
| 131 | 𢐋 | U+3F5F1 | 部次 | `27_5F1B` | U+3F5F0 弛 |
| 132 | 彆 | U+3F5FC | 部次 | `27_5225` | U+3DBAC 𠛰 |
| 133 | 𥃎 | U+3F603 | 部次 | `27_76ED` | — |
| 134 | 𢆯 | U+3F60E | 部次 | `27_7CF8` | U+3F60D 糸 |
| 135 | 䋕 | U+3F622 | 部次 | `27_7D1D` | U+3F621 紝 |
| 136 | 綜 | U+3F623 | 部次 | `27_7D9C` | — |
| 137 | 緯 | U+3F625 | 部次 | `27_7DEF` | — |
| 138 | 蜺 | U+3F79D | 部次 | `27_873A` | — |
| 139 | 𧍺 | U+3F7E4 | 部次 | `27_8679` | U+3F7E2 虹, U+3F7E3 𧌫 |
| 140 | 蜢 | U+3F7EC | 部次 | `27_8722` | — |
| 141 | 𧓹 | U+3F807 | 部次 | `27_EB30` | U+3F806 蟁, U+3F809 蚊 |
| 142 | 境 | U+3F8FC | 部次 | `27_5883` | — |
| 143 | 𡔊 | U+3F8FD | 部次 | `27_587E` | — |
| 144 | 堇 | U+3F90B | 部次 | `27_5807` | U+3F908 𡏳, U+3F909 𦻍, U+3F90A 䒺 |
| 145 | 矝 | U+3FA8A | 部次 | `27_77DC` | U+3FA89 矜 |
| 146 | 𨎌 | U+3FADD | 部次 | `27_EBEC` | — |
| 147 | 阠 | U+3FB65 | 部次 | `27_9620` | — |
| 148 | 阡 | U+3FB66 | 部次 | `27_9621` | — |
| 149 | 亖 | U+3FB72 | 部次 | `27_56DB` | U+3FB70 四, U+3FB71 𠃢 |
| 150 | 𠄊 | U+3FB93 | 部次 | `27_4E7E` | U+3FB91 乾 |
| 151 | 申 | U+3FBE1 | 部次 | `27_7533` | U+3FBDF 𦥔, U+3FBE2 𢑚 |

Count: **151**. Shared with another A row: **68**; unique bytes: **83**; explicit 古文: **2**.

</details>

## Appendix B: remaining none after A

<details>
<summary>Open Appendix B.1 — 145 remaining primary-none identities after A</summary>

### B.1  145 `primary-none` identities still without a glyph after A

| # | Modern | Seal cp |
|---:|---|---|
| 1 | 𥚞 | U+3D025 |
| 2 | 𮪇 | U+3D055 |
| 3 | 𥛜 | U+3D062 |
| 4 | 玊 | U+3D087 |
| 5 | 𤫀 | U+3D08B |
| 6 | 㻫 | U+3D0A8 |
| 7 | 𥲮 | U+3D122 |
| 8 | 藒 | U+3D169 |
| 9 | 𦯔 | U+3D182 |
| 10 | 𧀷 | U+3D198 |
| 11 | 䓷 | U+3D21C |
| 12 | 蘫 | U+3D2A6 |
| 13 | 犫 | U+3D355 |
| 14 | 𬛆 | U+3D37A |
| 15 | 吚 | U+3D40D |
| 16 | 𧾩 | U+3D46B |
| 17 | 𧼳 | U+3D4A0 |
| 18 | 䢡 | U+3D54F |
| 19 | 蹳 | U+3D5F7 |
| 20 | 𨁉 | U+3D632 |
| 21 | 𧩯 | U+3D775 |
| 22 | 𤍛 | U+3D893 |
| 23 | 𣪩 | U+3D8EF |
| 24 | 𠮁 | U+3D8F3 |
| 25 | 𢽹 | U+3D951 |
| 26 | 𣅍 | U+3D981 |
| 27 | 𥉉 | U+3D9B9 |
| 28 | 𡐑 | U+3D9C4 |
| 29 | 𤓴 | U+3DB6D |
| 30 | 殙 | U+3DB80 |
| 31 | 𦚺 | U+3DC3F |
| 32 | 䑁 | U+3DC49 |
| 33 | 𠞫 | U+3DC90 |
| 34 | 㔲 | U+3DD51 |
| 35 | 篧 | U+3DD63 |
| 36 | 个 | U+3DD65 |
| 37 | 𥬇 | U+3DDA4 |
| 38 | 𤯍 | U+3DDCE |
| 39 | 𣍈 | U+3DE20 |
| 40 | 餳 | U+3DEA6 |
| 41 | 𩛉 | U+3DEB1 |
| 42 | 餒 | U+3DEE5 |
| 43 | 𥏻 | U+3DF24 |
| 44 | 𪉣 | U+3DF44 |
| 45 | 𡕡 | U+3DF72 |
| 46 | 欄 | U+3E02A |
| 47 | 𠥧 | U+3E0E7 |
| 48 | 𡴍 | U+3E197 |
| 49 | 𦥘 | U+3E1BC |
| 50 | 𡈸 | U+3E1E7 |
| 51 | 𨟈 | U+3E261 |
| 52 | 𨞾 | U+3E2E7 |
| 53 | 𣋓 | U+3E310 |
| 54 | 𣎺 | U+3E3B1 |
| 55 | 𩎩 | U+3E3B3 |
| 56 | 爿 | U+3E3C7 |
| 57 | 𪏸 | U+3E445 |
| 58 | 粊 | U+3E452 |
| 59 | 𨤈 | U+3E462 |
| 60 | 𥥹 | U+3E51F |
| 61 | 𡬍 | U+3E542 |
| 62 | 𤻹 | U+3E57F |
| 63 | 㾓 | U+3E5A1 |
| 64 | 痼 | U+3E5AF |
| 65 | 㒻 | U+3E5C7 |
| 66 | 㡪 | U+3E640 |
| 67 | 㒍 | U+3E6EC |
| 68 | 袞 | U+3E7B8 |
| 69 | 袀 | U+3E7BB |
| 70 | 𧿃 | U+3E85A |
| 71 | 𦥂 | U+3E871 |
| 72 | 𦩍 | U+3E890 |
| 73 | 亮 | U+3E89E |
| 74 | 𧠠 | U+3E8D0 |
| 75 | 𩠑 | U+3E948 |
| 76 | 頎 | U+3E968 |
| 77 | 𩒱 | U+3E98D |
| 78 | 䰫 | U+3EA49 |
| 79 | 𣊽 | U+3EA64 |
| 80 | 𠪄 | U+3EAEE |
| 81 | 𠪿 | U+3EAF0 |
| 82 | 碫 | U+3EB15 |
| 83 | 𥓀 | U+3EB1F |
| 84 | 𥓊 | U+3EB33 |
| 85 | 𥒔 | U+3EB35 |
| 86 | 𮙩 | U+3EB9C |
| 87 | 䮆 | U+3EBBD |
| 88 | 𩦡 | U+3EBEA |
| 89 | 驇 | U+3EC07 |
| 90 | 𩥇 | U+3EC0C |
| 91 | 免 | U+3EC5D |
| 92 | 𤣐 | U+3EC9A |
| 93 | 𤠥 | U+3ECA7 |
| 94 | 𤇇 | U+3ECFA |
| 95 | 𤈑 | U+3ED37 |
| 96 | 𤌜 | U+3ED68 |
| 97 | 𬉹 | U+3ED9D |
| 98 | 𡘣 | U+3EDBB |
| 99 | 𢛕 | U+3EE47 |
| 100 | 𢙖 | U+3EE51 |
| 101 | 忕 | U+3EE89 |
| 102 | 𢞶 | U+3EEF5 |
| 103 | 𣴮 | U+3EF6A |
| 104 | 𣽢 | U+3EFAE |
| 105 | 涃 | U+3EFEE |
| 106 | 浲 | U+3EFFD |
| 107 | 𣷤 | U+3F068 |
| 108 | 池 | U+3F07F |
| 109 | 濂 | U+3F0D5 |
| 110 | 𤂳 | U+3F122 |
| 111 | 頮 | U+3F12B |
| 112 | 𠗢 | U+3F1AE |
| 113 | 𪚕 | U+3F26B |
| 114 | 𨷸 | U+3F2C2 |
| 115 | 𦕼 | U+3F2EA |
| 116 | 𦗐 | U+3F2FB |
| 117 | 揈 | U+3F366 |
| 118 | 攑 | U+3F39B |
| 119 | 𢾙 | U+3F39D |
| 120 | 拯 | U+3F3A2 |
| 121 | 㨎 | U+3F3AB |
| 122 | 𡠦 | U+3F4D8 |
| 123 | 𡪚 | U+3F4ED |
| 124 | 𡡼 | U+3F525 |
| 125 | 妥 | U+3F543 |
| 126 | 𠥪 | U+3F5B7 |
| 127 | 𢎛 | U+3F5F9 |
| 128 | 𢆽 | U+3F604 |
| 129 | 𢇋 | U+3F605 |
| 130 | 由 | U+3F60C |
| 131 | 㡭 | U+3F632 |
| 132 | 𣓡 | U+3F6BB |
| 133 | 𢇆 | U+3F711 |
| 134 | 𦆕 | U+3F73B |
| 135 | 𧎢 | U+3F759 |
| 136 | 𧕈 | U+3F817 |
| 137 | 䧈 | U+3F8CA |
| 138 | 𨰮 | U+3FA19 |
| 139 | 䥍 | U+3FA30 |
| 140 | 𠀃 | U+3FA5E |
| 141 | 𨎪 | U+3FAF7 |
| 142 | 狒 | U+3FB88 |
| 143 | 曱 | U+3FB8E |
| 144 | 䣵 | U+3FBFA |
| 145 | 酓 | U+3FBFF |

Count: **145**.

</details>

<details>
<summary>Open Appendix B.2 — 49 remaining secondary-none identities after A</summary>

### B.2  49 `secondary-none` identities still without a glyph after A

Each is an additional identity for a modern referent whose preferred identity is already drawn.

| # | Modern | Missing secondary cp | Preferred identity (tier) |
|---:|---|---|---|
| 1 | 芐 | U+3D1DB | U+3D1DA (reviewed) |
| 2 | 噬 | U+3D399 | U+3D398 (reviewed) |
| 3 | 嗞 | U+3D414 | U+3D413 (provisional) |
| 4 | 邁 | U+3D4D5 | U+3D4D3 (reviewed) |
| 5 | 謀 | U+3D6AD | U+3D6AB (provisional) |
| 6 | 𢍁 | U+3D7D0 | U+3D7CF (provisional) |
| 7 | 𢑩 | U+3D8BF | U+3D8BD (provisional) |
| 8 | 皮 | U+3D901 | U+3D8FF (provisional) |
| 9 | 𣀤 | U+3D959 | U+3F8D6 (provisional) |
| 10 | 𥏼 | U+3DA15 | U+3DA13 (lxgw) |
| 11 | 𪇠 | U+3DADD | U+3DADA (provisional) |
| 12 | 𪈫 | U+3DAEA | U+3DAE9 (provisional) |
| 13 | 鷀 | U+3DB03 | U+3DB02 (provisional) |
| 14 | 㱚 | U+3DBA2 | U+3DBA1 (provisional) |
| 15 | 豆 | U+3DE16 | U+3DE14 (provisional) |
| 16 | 䘓 | U+3DE79 | U+3DE77 (provisional) |
| 17 | 梴 | U+3E073 | U+3E072 (provisional) |
| 18 | 柙 | U+3E171 | U+3E16F (provisional) |
| 19 | 晢 | U+3E2FD | U+3E2FC (provisional) |
| 20 | 朒 | U+3E386 | U+3E385 (provisional) |
| 21 | 𧖽 | U+3E394 | U+3E393 (provisional) |
| 22 | 鎡 | U+3E3CB | U+3E3CA (provisional) |
| 23 | 襑 | U+3E7ED | U+3E7EC (provisional) |
| 24 | 𡿋 | U+3EA7E | U+3EA7D (provisional) |
| 25 | 𢑢 | U+3EB77 | U+3EB76 (provisional) |
| 26 | 熾 | U+3ED4F | U+3ED4D (provisional) |
| 27 | 𤐬 | U+3ED9F | U+3ED9E (provisional) |
| 28 | 慈 | U+3EE59 | U+3EE58 (provisional) |
| 29 | 𦘉 | U+3EED4 | U+3EED3 (provisional) |
| 30 | 浙 | U+3EF68 | U+3EF67 (provisional) |
| 31 | 潯 | U+3F050 | U+3F04F (provisional) |
| 32 | 滋 | U+3F066 | U+3F065 (provisional) |
| 33 | 𤃭 | U+3F10D | U+3F10C (provisional) |
| 34 | 挾 | U+3F33D | U+3F33C (provisional) |
| 35 | 𨑭 | U+3F377 | U+3D503 (provisional) |
| 36 | 㛍 | U+3F529 | U+3F528 (provisional) |
| 37 | 民 | U+3F54F | U+3F54D (provisional) |
| 38 | 𢇊 | U+3F638 | U+3F637 (provisional) |
| 39 | 𦁰 | U+3F68A | U+3F689 (provisional) |
| 40 | 蠡 | U+3F80E | U+3F80D (provisional) |
| 41 | 䫻 | U+3F82D | U+3F82C (provisional) |
| 42 | 鼂 | U+3F84C | U+3F84A (provisional) |
| 43 | 恆 | U+3F855 | U+3F853 (provisional) |
| 44 | 䧈 | U+3F8CB | U+3F8CA (none) |
| 45 | 𤲸 | U+3F930 | U+3F92F (provisional) |
| 46 | 勞 | U+3F95D | U+3F95B (provisional) |
| 47 | 轛 | U+3FAA3 | U+3FAA2 (provisional) |
| 48 | 孳 | U+3FBBE | U+3FBBD (provisional) |
| 49 | 䤔 | U+3FC32 | U+3FC31 (provisional) |

Count: **49**.

</details>

## Appendix C: B xxt rows

<details>
<summary>Open Appendix C.1 — B-only xxt rows beyond A, mapped to our identities</summary>

### C.1  B's 19 `xxt-xiaozhuan` rows mapped onto our identities

None is `primary-none`; five are `secondary-none`. `source_ref` is B's column, not a xxt page ID.

| # | Modern | Seal cp | Role | Current tier | B `source_ref` |
|---:|---|---|---|---|---|
| 1 | 折 | U+3D2CF | secondary | reviewed | `27_6298` |
| 2 | 邁 | U+3D4D5 | secondary | none | `27_E15A` |
| 3 | 謀 | U+3D6AD | secondary | none | `27_E1EA` |
| 4 | 殺 | U+3D8F0 | secondary | provisional | `27_E2AB` |
| 5 | 皮 | U+3D901 | secondary | none | `27_E2AF` |
| 6 | 彠 | U+3DA80 | secondary | provisional | `27_E32E` |
| 7 | 烏 | U+3DB44 | secondary | provisional | `27_65BC` |
| 8 | 觴 | U+3DCF7 | secondary | provisional | `27_E3E0` |
| 9 | 巽 | U+3DDBA | secondary | provisional | `27_5DFD` |
| 10 | 鞈 | U+3DE0E | secondary | provisional | `28_9788` |
| 11 | 豆 | U+3DE16 | secondary | none | `27_E437` |
| 12 | 䘓 | U+3DE79 | secondary | none | `27_E45E` |
| 13 | 倉 | U+3DEFB | secondary | provisional | `27_E48F` |
| 14 | 弟 | U+3DF9C | secondary | provisional | `27_F2E2` |
| 15 | 㫃 | U+3E358 | secondary | provisional | `28_F47B` |
| 16 | 白 | U+3E657 | secondary | lxgw | `27_E69D` |
| 17 | 健 | U+3E6A6 | primary | provisional | `27_5065` |
| 18 | 觀 | U+3E8BE | secondary | provisional | `27_E719` |
| 19 | 剸 | U+3E9B1 | secondary | provisional | `27_5278` |

Count: **19** (`metric-passed`, CC0-1.0 per B).

</details>

---

## 10. Post-approval implementation record (2026-12-25)

The sections above are the pre-decision audit; this section records what was actually
implemented after the user approved the recommended package.

- **Tier counts after applying A:** `lxgw` 165, `reviewed` 1,160, `provisional` 9,658,
  `zdic` 151, `none` 194 (145 primary + 49 secondary). Any-glyph coverage 11,134 / 11,328 =
  98.29%. Precedence: `lxgw` > `reviewed` > `provisional` > `zdic` > `none`.
- **Selected fills:** exactly the 151 primary-none rows of Appendix A, pinned by code point
  and SHA-256 in `scripts/zdic-fills.json`; the build exits with an error if the generated
  `zdic` tier differs from that manifest. 149 are 部次 (`說文‧X部`), 2 are 古文 (`U+3D007`,
  `U+3D010`); 68 share image bytes with another 漢典 row (metadata `zdicShared`), 83 have
  unique bytes. No row of B and no other script layer is fetched, stored or built.
- **No overwrite:** the 10,440 identities that A also draws but that already had an LXGW,
  reviewed or provisional glyph keep their higher tier and carry no `zdic` provenance.
  `scripts/verify_data.mjs` asserts that no `zdic` fill has a Kaiyuan SVG and that no
  non-`zdic` entry carries a `zdic` record.
- **Provenance:** `glyph.zdic` holds `sourceId`, `pageUrl`, `sourceUrl`, `sourceImageId`,
  `sha256` (cleaned mirrored SVG), `sourceSha256` (original 漢典 image), `capturedAt`,
  `modification` (the mirror's watermark-removal record), `form` (`buci` / `guwen` /
  `zhouwen`), `book`, and `sharedWith` when applicable. The UI label is
  “漢典小篆 · unverified”; the mirror's `說文‧X部` rows are displayed as 部次, not as a
  confirmed 正篆 label. Example (`U+3D06C` 皇): image `27_7687`, page
  `https://www.zdic.net/hans/%E7%9A%87/xiaozhuan`, source
  `https://img.zdic.net/zy/xiaozhuan/27_7687.svg`, captured `2026-10-22T17:15:13Z`,
  “removed 1 near-white 汉典 watermark element(s)”, shared with `U+3D06B` 𦤃.
- **Font:** `public/fonts/seal-atlas-zdic.woff2`, 101,020 bytes, 151 glyphs, family
  `Seal Atlas Zdic`, PostScript name `SealAtlasZdic-Regular`, `licenseInfoURL`
  `https://creativecommons.org/publicdomain/zero/1.0/`. The 400×400 y-down SVG paths are
  mapped by `(2.5, 0, 0, -2.5, 0, 880)` onto the shared em box (e.g. `U+3D06C` bounds
  x 213..772, y −58..817). It is loaded only when a `zdic` glyph is actually shown.
- **UI:** one toggle, “Show provisional & unverified”, hides provisional Kaiyuan glyphs
  (`P` boxes, amber dashed) and 漢典 glyphs (slate `Z` boxes, dotted) together. Visible
  `zdic` tiles carry a `Z` badge and dotted slate styling; the inspector's 漢典 box shows
  source ID, form, licence, capture/watermark note, shared-image list with each other
  identity's tier, both hashes and three links (漢典 page, 漢典 image, mirror SVG at the pinned
  commit).
- **Kaiyuan licence remediation:** `public/licenses/Kaiyuan-OFL.txt` (6,500 bytes, LF,
  sha256 `0f0d0add4782a2a739a4ff4218dce791429a4fe268d0d9ea1fd78ccbe296ac59`) = upstream
  copyright line + official SIL OFL 1.1 body from the pinned 4,599-byte template
  (`scripts/templates/OFL-1.1.txt`, sha256
  `1d361a8f8e8ce6e68457dcd93fb56e162e6baa3bbb7e7573a290d44399f6b57e`) + Seal Atlas
  addendum (`scripts/templates/Kaiyuan-OFL-note.txt`, hash substituted). The upstream
  non-official `OFL.txt` is never copied; the build fails if the template hash differs. No
  upstream issue was filed.
- **New licence file:** `public/licenses/Zdic-CC0.txt` (2,818 bytes) from
  `scripts/templates/Zdic-CC0.txt`: 漢典 terms quote, mirror pin, scope (seal layer, 151
  fills only), modifications and the CC0 1.0 dedication. The site's licence links now number
  five.
- **Verification results:** `npm run data:verify` passed 132/132 with the source cache and
  92/92 without; `npm test` passed 24/24; `npm run build` succeeded; the Playwright/Edge
  browser run passed all 89 assertions with no console errors, page errors, failed
  requests or HTTP ≥400 responses.
- **Not done:** no upstream issue/PR for the Kaiyuan licence; no review of the 151 漢典
  outlines or the 9,658 provisional Kaiyuan traces; no other script layer; no commit or push
  (the workspace is not a git repository).

---

*Pre-decision audit record ends here. At audit time no application code, lookup data, fonts,
or licence files had been changed by this audit; the only additions were this report and the
two referenced PNGs under `docs/`. The post-approval changes are listed in §10.*
