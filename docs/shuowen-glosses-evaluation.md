# Shuowen glosses and 正篆 / 重文 labels — evaluation (2026-12-29)

Status: **evaluated and deferred**. No data from `shuowenjiezi/shuowen` is fetched, committed
or displayed by the app at this time. This document records what was examined, the licence
position, the coverage/ambiguity measurements, and the checks required before integrating
glosses or 正篆/重文 labels.

## Decision

Do not integrate Shuowen explanations or 正篆/重文 labels yet. The upstream dataset is
permissively licensed and its text is complete enough to be useful, but there is no
authoritative deterministic mapping from our Unicode Seal identities (`U+3D000`–`U+3FC3F`) to
its entries. Joining by modern `wordhead` / `indexes` is both incomplete and ambiguous, and a
wrong join would attach a real Shuowen definition to the wrong historical identity — the same
class of error the atlas is designed to avoid. The current UI therefore continues to avoid
asserting 正篆 status; the 漢典 `form` field is reported only as the mirror's own 部次 / 古文
label.

## Candidate examined

| Item | Value |
| --- | --- |
| Repository | <https://github.com/shuowenjiezi/shuowen> (data behind shuowen.org) |
| Commit examined | `6553a350763ce4feca2c5d1cc2cad7e594dc2975` (master, 2025-09-05) |
| Licence | Apache License 2.0 (root `LICENSE`; no separate `NOTICE` file at this commit) |
| Data format | 9,833 JSON files under `data/`; documentation in `doc/FORMAT.md` |
| Bundled here? | **No.** Examined in a temporary shallow clone only. |

Apache-2.0 is compatible with this project's licence policy: the data could be redistributed
with attribution, the Apache-2.0 licence text and a statement of any modifications, while the
project's own code remains MIT. That is a necessary condition, not sufficient for correct
alignment.

## Dataset shape at that commit

- **9,833 entries**, each with `id`, `wordhead`, `explanation`, `volume`, `radical`,
  `pronunciation`, `pinyin`, `seal_character`, optional `indexes`, `components`, notes and
  `variants`.
- **9,815 unique `wordhead` values**, **12,888 unique `indexes` values**, **1,253 variant
  rows** across entries.
- **All 9,833 entries have an `explanation`** (non-empty), so gloss coverage within the
  dataset itself is not the blocker.
- `variants` carry their own `wordhead`, `explanation` and `seal_character`, but are not
  joined to Unicode Seal code points by any field.

## Why it is not integrated yet

### 1. `seal_character` is not a Unicode Seal code point

The `seal_character` field is a single CJK unified ideograph used by the upstream site, not a
character in Unicode's Seal block (`U+3D000`–`U+3FC3F`). **0 of the 9,833 main entries** have
a `seal_character` inside our set of 11,328 Seal identities. Examples:

| Entry id | `wordhead` | `seal_character` | Its code point |
| --- | --- | --- | --- |
| 1 | 一 | 一 | U+4E00 |
| 10 | 示 | 丐 | U+4E10 |
| 100 | 瑛 | 乽 | U+4E7D |
| 1000 | 䞪 | 剕 | U+5255 |
| 1001 | 𧾝 | 剖 | U+5256 |

A follow-up probe on 2026-12-30 (all main entries plus their variants) shows the field is a
synthetic CJK sequence roughly in entry/variant order, not Unicode Seal:

- **11,086 `seal_character` rows** (9,833 main entries + 1,253 variants) with **11,082 unique
  values**. Four values occur twice: `U+51CA` (entries 873 右 and 1896 右), `U+51F3`
  (entry 912 吁, entry 3055 𠮱), `U+550E` (entry 1616 誤, entry 1658 誤) and `U+550F`
  (entry 1617 詿, entry 1657 詿).
- **35 gaps in the code-point sequence** (for example `U+5AC0`, `U+75FB` and the consecutive
  `U+795D`–`U+7962`), so it is not even a dense 0-based index.
- A naive offset mapping `U+3D000 + (seal_character - U+4E00)` runs into identities whose
  modern referent diverges almost immediately: at offset 6 the shifted identity is `丄` while
  the row is `丄,上` with an intervening variant; at offset 8 the shifted identity is `上`
  while the row is entry 7 `帝`. Only **6 of 11,086 rows** coincide with their identity's
  modern referent under that offset, and the ordering differs from Unicode's identities
  because of variant/selection differences.
- The variant rows carry their own `seal_character`; they are not a separate Unicode key and
  would need an independent identity-level crosswalk.

These values cannot be treated as Unicode Seal characters, and mapping them by visual shape
or code order would be guesswork. The encoding would need to be understood from upstream or a
separate authoritative crosswalk before it could be used as a join key.

### 2. Modern `wordhead` / `indexes` matching is incomplete

Our committed dataset has **11,328 identities** and **11,231 distinct `modern` referents**.
Matching those modern referents against the Shuowen data gives:

| Match method | Modern referents matched | Identities covered |
| --- | --- | --- |
| Exact `wordhead` | 8,582 / 11,231 (76.4%) | 8,652 / 11,328 (76.4%) |
| `wordhead` **or** any `indexes` value | 9,690 / 11,231 (86.3%) | 9,775 / 11,328 (86.3%) |
| No match either way | 1,541 referents | 1,553 identities (13.7%) |

Index-only matching adds 1,123 identities (modern referents found only through `indexes`),
but it also widens the ambiguity described below. Coverage is not complete enough to present
glosses as if every identity had a Shuowen entry.

### 3. Matching a wordhead does not identify which seal identity is meant

Some modern referents map to several Unicode Seal identities (93 modern referents have 2–3
identities; these are deliberately shown as alternative identities today). Matching by
`wordhead` or `indexes` cannot say which of those identities corresponds to the main entry
(正篆) and which to a variant (重文) or a separate wordhead:

- Of the 93 multi-identity modern referents, only **67** match an entry by `wordhead` and
  **82** match by `wordhead` or `indexes`; **11** still match nothing.
- Among the 82 matched, **13** point at more than one distinct candidate entry when indexes
  are included (2 by `wordhead` alone), so there is no single entry to attach.
- Even where exactly one entry matches, assigning that entry to every identity for the same
  modern character would be an unsupported claim: the matching key is the modern referent,
  not the historical identity. Doing so would risk labelling a 重文 as 正篆, or attaching one
  entry's explanation to sibling identities.

### 4. Variants need the same identity-level mapping

The 1,253 variant rows have no identity key either. They could supply 重文 labels only after
the main entry is mapped and after each variant is independently aligned to the corresponding
Unicode identity (or explicitly recorded as unmapped). No such reviewed mapping exists here
yet.

## What this means for the app today

- No Shuowen text, entry IDs, `wordhead` labels or 正篆/重文 claims are bundled or shown.
- The README and interface continue to state that the first identity is “preferred for this
  transcription” rather than 正篆, and that glyph attestation is not a calligraphic or
  edition certification.
- The 漢典 `form` value stays asset-level metadata copied from the mirror (`部次` / `古文`),
  not an independently confirmed Shuowen classification.

## Checklist before integrating (future work)

1. **Decode `seal_character`.** Ask upstream (or inspect shuowen.org's rendering) how the
   field is encoded and whether a code-point-level mapping exists. Do not join by glyph shape
   similarity or assumed code-point order.
2. **Build an authoritative identity crosswalk.** Prefer keys anchored in Unicode Seal
   identities and Shuowen structure (entry position / 卷·部 / 篆文 sequence, plus the Unicode
   `SealSources.txt` source IDs THX/CCZ/QJZ/DYC), with a reviewed table committed to the
   repository. Record the authority and edition for each row.
3. **Review cardinality and ambiguity.** Store explicit one-to-one, one-to-many and
   unmapped/ambiguous states. Never auto-assign an entry when a modern referent matches
   several identities or several entries. Leave unmatched identities without a gloss rather
   than borrowing one.
4. **Map variant rows separately** before showing 重文 labels; keep the label distinct from
   glyph tier and edition witness.
5. **Pin and license-check the source.** Add the commit pin to the fetch/build scripts, keep
   the Apache-2.0 licence text and any upstream NOTICE in `public/licenses/` and
   `THIRD_PARTY_NOTICES.md`, state modifications, and ensure the generated artifacts carry
   the pin and provenance.
6. **Extend generated data and invariants.** Add `data:verify` checks for pin, row counts,
   mapping completeness/ambiguity, stable entry IDs and licence files; keep deterministic
   output byte-for-byte reproducible.
7. **Localize both UI languages.** Add gloss/label copy to both `zh` and `en` maps, show the
   Shuowen entry id / edition source on the identity card, and keep any unattested mapping
   visibly flagged as unaligned.
8. **Re-run the full verification stack.** `npm test`, `npm run build`, `npm run test:e2e`
   (including both UI languages, the inspector, mobile and sub-path suites), update README and
   `docs/TECHNICAL_PLAN.md`, and add a dated record of the integration.

## Reproducing the measurements

The figures above were produced on 2026-12-29 against the bundled
`src/data/seal-data.json` (11,328 identities) and a shallow clone of upstream at
`6553a350763ce4feca2c5d1cc2cad7e594dc2975`, indexing each entry by `wordhead` and by every
value in `indexes`, then comparing with `identities[].modern`. The `seal_character` sequence
probe (row counts, duplicate values, gaps and offset comparison) was run against the same
upstream commit and bundled identities on 2026-12-30. No upstream data was copied or
committed into this repository.
