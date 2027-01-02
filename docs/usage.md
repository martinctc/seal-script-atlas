# Using Seal Script Atlas

This guide covers what the app does, how to read the result strip and inspector, and how copying, sharing, printing, language selection and webfont failures work.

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
  (see [the Shuowen gloss evaluation](shuowen-glosses-evaluation.md)).
- Provide visual witnesses for THX, QJZ or DYC (they are textual witnesses only here), or a
  custom layout/PNG exporter. Print/save-as-PDF prints the current page through the browser
  using the print stylesheet rather than exporting a designed layout.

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
