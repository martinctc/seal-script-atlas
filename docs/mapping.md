# How mapping works

Seal Script Atlas separates modern text resolution, historical character identity and glyph drawing. The lookup engine in `src/lib/engine.ts` is deterministic and runs entirely over the committed JSON tables.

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
