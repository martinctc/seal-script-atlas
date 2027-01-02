# Development guide

Commands below assume the repository root and Node 22.12 or newer. The short version is also in the [README](../README.md#quick-start).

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
remainder chunks; see [Runtime loading and payload](glyphs-and-data.md#runtime-loading-and-payload)).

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
upstream `OFL.txt` (see [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md) §4 and
[the 漢典/Kaiyuan audit](audit-hanzi-glyphs.md)).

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
│  ├─ images/                    # README screenshots (WebP)
│  ├─ usage.md                   # interface guide, share URLs, failure handling
│  ├─ mapping.md                 # deterministic mapping chain, statuses, worked examples
│  ├─ glyphs-and-data.md         # tiers, provenance, datasets, licences, payload, references
│  ├─ development.md             # build, tests, data regeneration, project structure (this guide)
│  ├─ limitations.md             # known limitations and unresolved issues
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
└─ README.md                     # project overview, screenshots and documentation index
```
