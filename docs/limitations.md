# Known limitations and unresolved issues

The atlas reports what its sources support instead of filling gaps with guesses. These are the main boundaries and open editorial or licensing questions.

- **Post-Shuowen characters are absent.** Common characters such as `玻`, `璃`, `於` and `俯`
  have no entry in the bundled data; the app reports them as missing rather than synthesising
  a form. Coverage stops at Unicode 18.0's 11,328 Seal identities.
- **Not a semantic parser.** Traditional input avoids most merged-character ambiguity up
  front, but both scripts pass through the same OpenCC candidate tables: Simplified
  characters with several historical equivalents (`后`, `发`, `干`, `了`, `余`, `里`, `只`,
  `云`, `系` …) and shared characters (`了`, `象`, `杯`) stay flagged unless a lexicalised
  phrase resolves them. `干杯` is found as a phrase candidate `乾杯` but is only partly
  attested, so it remains context-needed. Phrase status is token-level, so a variant inside a
  phrase marks all cells of that phrase visually (see
  [Phrase-level note](mapping.md#phrase-level-note)).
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
  [the Shuowen gloss evaluation](shuowen-glosses-evaluation.md).
- **Gaps in upstream data.** OpenCC's dictionaries cover what they cover: e.g. `杯` and `瞭`
  have no identities, and the `干` default (`幹`) is unattested. These are reported, not
  patched. `kSEAL_MCJK` and `kSEAL_Rad` are provisional Unicode properties; `U+3D06D` is the
  known conflict and is documented. The OpenCC pin is a development commit after 1.4.2
  rather than a tagged release, so the pin must be updated deliberately using the
  [OpenCC pin-update checklist](development.md#opencc-pin-update-checklist).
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
