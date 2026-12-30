#!/usr/bin/env node
/**
 * Verify the generated data, fonts and licence files for 小篆 Atlas.
 *
 * Usage:
 *   npm run data:verify
 *
 * The checks are split in two groups:
 *   1. Artifact invariants — always run against src/data, public/fonts, public/licenses.
 *   2. Upstream cross-checks — run when the pinned source cache is available
 *      ($SEAL_RESEARCH_DIR or .cache/seal-research); skipped otherwise.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = path.resolve(process.env.SEAL_RESEARCH_DIR ?? path.join(ROOT, ".cache", "seal-research"));

const SEAL_MIN = 0x3d000;
const SEAL_MAX = 0x3fc3f;
const HAN = /^\p{Script=Han}$/u;
const TIERS = new Set(["lxgw", "reviewed", "provisional", "zdic", "none"]);
const SOURCE_KEYS = new Set(["thx", "ccz", "qjz", "dyc"]);
const ZDIC_SOURCE = "changweihua/hanzi-glyphs-svg";
const ZDIC_COMMIT = "0760adbb5ec94dca127dcffbdafcc94321e026dd";
const ZDIC_FORMS = new Set(["buci", "guwen", "zhouwen"]);
const ZDIC_ZERO_URL = "https://creativecommons.org/publicdomain/zero/1.0/";
const HEX64 = /^[0-9a-f]{64}$/;
const OFL_TEMPLATE_SHA256 = "1d361a8f8e8ce6e68457dcd93fb56e162e6baa3bbb7e7573a290d44399f6b57e";
const OFL_MARKER = "This Font Software is licensed under the SIL Open Font License, Version 1.1.";
const KAIYUAN_COPYRIGHT =
  "Copyright (c) 2026 Kaiyuan Small Seal Font Contributors\n(https://github.com/frankslin/kaiyuan-small-seal-font)";

let checks = 0;
const failures = [];

function check(condition, message) {
  checks += 1;
  if (!condition) failures.push(message);
  return Boolean(condition);
}

function group(title) {
  console.log(`\n${title}`);
}

function readJson(relative) {
  return JSON.parse(readFileSync(path.join(ROOT, relative), "utf8"));
}

const charLength = (text) => Array.from(text).length;
const hexOf = (text) => (text.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(5, "0");
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

/** Minimal RFC 4180 CSV parser (quoted fields, commas and newlines inside quotes). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field.endsWith("\r") ? field.slice(0, -1) : field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.endsWith("\r") ? field.slice(0, -1) : field);
    rows.push(row);
  }
  return rows;
}

function readOpenCCDict(file) {
  const out = new Map();
  for (const line of readFileSync(file, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    if (!line || line.startsWith("#") || !line.includes("\t")) continue;
    const [key, value] = line.split("\t");
    out.set(key, value.split(" "));
  }
  return out;
}

// ---------------------------------------------------------------------------
// 1. Artifact invariants
// ---------------------------------------------------------------------------

group("Seal data (src/data/seal-data.json)");
const seal = readJson("src/data/seal-data.json");
const glyphs = readJson("src/data/glyphs.json");
const meta = seal.meta;

check(
  ["meta", "identities", "sealVariants", "stChars", "stPhrases", "prefer", "compat"].every((key) => key in seal),
  "seal-data.json is missing a top-level field",
);
check(meta.sealUnicodeVersion === "18.0.0", "meta.sealUnicodeVersion must be 18.0.0");

const { identities, sealVariants, stChars, stPhrases, prefer, compat } = seal;
check(Array.isArray(identities) && identities.length === 11328, `expected 11,328 identities, got ${identities.length}`);
check(meta.counts.identities === identities.length, "meta.counts.identities does not match identities.length");

const cpToIdentity = new Map();
const modernToCps = new Map();
let badIdentity = 0;
let sorted = true;
const sourceCounts = { thx: 0, ccz: 0, qjz: 0, dyc: 0 };

for (let i = 0; i < identities.length; i += 1) {
  const identity = identities[i];
  if (i > 0 && identities[i - 1].cp >= identity.cp) sorted = false;
  const inBlock = Number.isInteger(identity.cp) && identity.cp >= SEAL_MIN && identity.cp <= SEAL_MAX;
  const modern = typeof identity.modern === "string" && charLength(identity.modern) === 1 && HAN.test(identity.modern);
  const rad = typeof identity.rad === "string" && /^\d+\.[0-9A-F]{5}$/.test(identity.rad);
  const sourceKeys = Object.keys(identity.sources ?? {});
  const sourcesOk =
    sourceKeys.length > 0 &&
    sourceKeys.every((key) => SOURCE_KEYS.has(key) && typeof identity.sources[key] === "string" && identity.sources[key].length > 0);
  const extraKeys = Object.keys(identity).filter((key) => !["cp", "modern", "rad", "sources", "note"].includes(key));
  if (!inBlock || !modern || !rad || !sourcesOk || extraKeys.length > 0) {
    badIdentity += 1;
    continue;
  }
  cpToIdentity.set(identity.cp, identity);
  if (!modernToCps.has(identity.modern)) modernToCps.set(identity.modern, []);
  modernToCps.get(identity.modern).push(identity.cp);
  for (const key of sourceKeys) sourceCounts[key] += 1;
}

check(badIdentity === 0, `${badIdentity} identities have a malformed cp/modern/rad/sources field`);
check(sorted, "identities are not sorted by code point");
check(cpToIdentity.size === identities.length, "duplicate Seal code points");
check(meta.counts.modernEquivalents === modernToCps.size, "meta.counts.modernEquivalents mismatch");
for (const key of Object.keys(sourceCounts)) {
  check(
    meta.counts.attestations[key] === sourceCounts[key],
    `attestation count for ${key}: meta ${meta.counts.attestations[key]} vs data ${sourceCounts[key]}`,
  );
}
check(sourceCounts.thx === identities.length, "every identity should carry a THX source");

const yu = cpToIdentity.get(0x3d06d);
check(Boolean(yu && yu.modern === "玉" && typeof yu.note === "string" && yu.note.includes("U+3D06D")), "U+3D06D deviation note missing");
check(cpToIdentity.get(0x3d068)?.modern === "王", "U+3D068 should be 王");
check(meta.deviations?.["3D06D"]?.mcjk === "738B" && meta.deviations?.["3D06D"]?.opencc === "7389", "meta.deviations[3D06D] mismatch");

// Dictionaries
check(Object.keys(stChars).length === meta.counts.stCharacters, "stChars count mismatch");
check(Object.keys(stPhrases).length === meta.counts.stPhrases, "stPhrases count mismatch");
check(Object.keys(sealVariants).length === meta.counts.sealVariants, "sealVariants count mismatch");
check(Object.keys(prefer).length === meta.counts.reversePreferences, "prefer count mismatch");
check(Object.keys(compat).length === meta.counts.compatIdeographs, "compat count mismatch");

let badStChars = 0;
for (const [key, value] of Object.entries(stChars)) {
  const candidates = value.split(" ");
  if (charLength(key) !== 1 || !HAN.test(key) || candidates.some((c) => charLength(c) !== 1 || !HAN.test(c))) badStChars += 1;
}
check(badStChars === 0, `${badStChars} stChars entries are not single-Han-character mappings`);

let badStPhrases = 0;
let maxPhrase = 0;
for (const [key, value] of Object.entries(stPhrases)) {
  const len = charLength(key);
  maxPhrase = Math.max(maxPhrase, len);
  const candidates = value.split(" ");
  if (len < 2 || [...key].some((ch) => !HAN.test(ch)) || candidates.some((c) => charLength(c) !== len)) badStPhrases += 1;
}
check(badStPhrases === 0, `${badStPhrases} stPhrases entries are not position-preserving Han phrase mappings`);
check(maxPhrase === meta.maxPhraseLen, `meta.maxPhraseLen ${meta.maxPhraseLen} vs actual ${maxPhrase}`);

let badVariants = 0;
for (const [key, value] of Object.entries(sealVariants)) {
  if (charLength(key) !== 1 || charLength(value) !== 1 || !HAN.test(key) || !HAN.test(value)) badVariants += 1;
  if (!modernToCps.has(value)) badVariants += 1;
}
check(badVariants === 0, `${badVariants} sealVariants entries are malformed or point outside the reverse index`);

let badPrefer = 0;
for (const [modern, hex] of Object.entries(prefer)) {
  const cps = modernToCps.get(modern);
  const target = Number.parseInt(hex, 16);
  if (!cps || !/^[0-9A-F]{5}$/.test(hex) || !cps.includes(target)) badPrefer += 1;
}
check(badPrefer === 0, `${badPrefer} prefer entries do not target an identity of their modern form`);

let badCompat = 0;
for (const [key, value] of Object.entries(compat)) {
  const cp = key.codePointAt(0) ?? 0;
  const inCompatBlock = (cp >= 0xf900 && cp <= 0xfaff) || (cp >= 0x2f800 && cp <= 0x2fa1f);
  if (charLength(key) !== 1 || charLength(value) !== 1 || !HAN.test(value)) badCompat += 1;
  if (!inCompatBlock) badCompat += 1;
}
check(badCompat === 0, `${badCompat} compat entries are not CJK Compatibility Ideograph → single Han character mappings`);

// ---------------------------------------------------------------------------
// Glyph data
// ---------------------------------------------------------------------------
group("Glyph provenance (src/data/glyphs.json)");
const glyphKeys = Object.keys(glyphs.glyphs);
check(glyphKeys.length === identities.length, `glyph entries ${glyphKeys.length} vs identities ${identities.length}`);
check(Array.isArray(glyphs.titles) && glyphs.titles.length > 0, "glyphs.titles is empty");
check(new Set(glyphs.titles).size === glyphs.titles.length, "duplicate CCZ Commons titles");

const tierCounts = { lxgw: 0, reviewed: 0, provisional: 0, zdic: 0, none: 0 };
let glyphErrors = 0;
let cczRows = 0;
let approvedCczRows = 0;
let lxgwApprovedCcz = 0;
let zdicRows = 0;
let zdicSharedRows = 0;
let zdicGuwenRows = 0;
let zdicFormErrors = 0;
let zdicNonPrimary = 0;

// Primary identities: first reverse SealCharacters hit after @reverse-prefer.
const primaryCps = new Set();
for (const [modern, cps] of modernToCps) {
  const ordered = [...cps];
  const preferred = prefer[modern];
  if (preferred) {
    const at = ordered.indexOf(Number.parseInt(preferred, 16));
    if (at > 0) {
      ordered.splice(at, 1);
      ordered.unshift(Number.parseInt(preferred, 16));
    }
  }
  primaryCps.add(ordered[0]);
}

for (const identity of identities) {
  const entry = glyphs.glyphs[hexOf(String.fromCodePoint(identity.cp))];
  if (!entry || !TIERS.has(entry.tier)) {
    glyphErrors += 1;
    continue;
  }
  if (!Object.keys(entry).every((key) => ["tier", "ccz", "zdic"].includes(key))) glyphErrors += 1;
  tierCounts[entry.tier] += 1;
  const { ccz, zdic } = entry;

  // Unverified 漢典 (zdic) gap-fill tier: carries zdic provenance, never a CCZ
  // trace, and is only used for primary identities.
  if (entry.tier === "zdic") {
    if (!zdic || ccz) {
      glyphErrors += 1;
      continue;
    }
    zdicRows += 1;
    if (!primaryCps.has(identity.cp)) zdicNonPrimary += 1;
    const sharedOk =
      zdic.sharedWith === undefined ||
      (Array.isArray(zdic.sharedWith) &&
        zdic.sharedWith.length > 0 &&
        zdic.sharedWith.every(
          (cp) => Number.isInteger(cp) && cp !== identity.cp && cp >= SEAL_MIN && cp <= SEAL_MAX,
        ) &&
        new Set(zdic.sharedWith).size === zdic.sharedWith.length);
    const formOk =
      ZDIC_FORMS.has(zdic.form) &&
      (zdic.form === "guwen"
        ? zdic.book === "說文古文"
        : zdic.form === "zhouwen"
          ? zdic.book === "說文籀文"
          : typeof zdic.book === "string" && zdic.book.startsWith("說文‧"));
    const zdicOk =
      zdic.sourceId === ZDIC_SOURCE &&
      typeof zdic.pageUrl === "string" &&
      zdic.pageUrl.startsWith("https://www.zdic.net/hans/") &&
      typeof zdic.sourceUrl === "string" &&
      typeof zdic.sourceImageId === "string" &&
      zdic.sourceImageId.length > 0 &&
      zdic.sourceUrl === `https://img.zdic.net/zy/xiaozhuan/${zdic.sourceImageId}.svg` &&
      HEX64.test(zdic.sha256) &&
      HEX64.test(zdic.sourceSha256) &&
      typeof zdic.capturedAt === "string" &&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(zdic.capturedAt) &&
      typeof zdic.modification === "string" &&
      zdic.modification.startsWith("removed ") &&
      sharedOk;
    if (!zdicOk) glyphErrors += 1;
    if (!formOk) zdicFormErrors += 1;
    if (zdic.sharedWith) zdicSharedRows += 1;
    if (zdic.form === "guwen") zdicGuwenRows += 1;
    continue;
  }

  // A zdic provenance record must never appear on any other tier.
  if (zdic) glyphErrors += 1;
  if (!ccz) {
    if (entry.tier !== "none" && entry.tier !== "lxgw") glyphErrors += 1;
    continue;
  }
  cczRows += 1;
  if (ccz.status === "approved") {
    approvedCczRows += 1;
    if (entry.tier === "lxgw") lxgwApprovedCcz += 1;
  }
  const shapeOk =
    typeof ccz.seq === "string" &&
    Number.isInteger(ccz.page) &&
    ccz.page > 0 &&
    ["left", "right"].includes(ccz.side) &&
    typeof ccz.kind === "string" &&
    Number.isFinite(ccz.score) &&
    Number.isFinite(ccz.sim) &&
    typeof ccz.juan === "string" &&
    Number.isInteger(ccz.t) &&
    ccz.t >= 0 &&
    ccz.t < glyphs.titles.length;
  if (!shapeOk) glyphErrors += 1;
  // Tier must agree with the provenance status:
  //   reviewed    = approved CCZ trace and no preferred LXGW glyph
  //   provisional = aligned/manual CCZ trace and no preferred LXGW glyph
  //   none        = no usable CCZ trace, no preferred LXGW glyph and no 漢典 fill
  if (entry.tier === "reviewed" && ccz.status !== "approved") glyphErrors += 1;
  if (entry.tier === "provisional" && !["aligned", "manual"].includes(ccz.status)) glyphErrors += 1;
}
check(glyphErrors === 0, `${glyphErrors} glyph entries are malformed or disagree with their tier`);
check(zdicFormErrors === 0, `${zdicFormErrors} zdic entries have a form/book mismatch`);
check(zdicNonPrimary === 0, `${zdicNonPrimary} zdic gap fills are not primary identities`);
check(new Set(glyphKeys).size === glyphKeys.length, "duplicate glyph keys");
for (const tier of Object.keys(tierCounts)) {
  check(meta.counts.tiers[tier] === tierCounts[tier], `tier count for ${tier}: meta ${meta.counts.tiers[tier]} vs data ${tierCounts[tier]}`);
}
check(
  tierCounts.lxgw + tierCounts.reviewed + tierCounts.provisional + tierCounts.zdic + tierCounts.none === identities.length,
  "tier counts do not sum to identities",
);
check(
  tierCounts.lxgw === 165 && tierCounts.reviewed === 1160 && tierCounts.provisional === 9658 && tierCounts.zdic === 151 && tierCounts.none === 194,
  `unexpected tier counts ${JSON.stringify(tierCounts)}`,
);
check(meta.counts.lxgwReviewed === tierCounts.lxgw, "meta.counts.lxgwReviewed mismatch");
check(cczRows === meta.counts.kaiyuanRows, `CCZ rows ${cczRows} vs meta ${meta.counts.kaiyuanRows}`);
check(approvedCczRows === meta.counts.kaiyuanApproved, `approved CCZ rows ${approvedCczRows} vs meta ${meta.counts.kaiyuanApproved}`);
check(
  tierCounts.reviewed + lxgwApprovedCcz === meta.counts.kaiyuanApproved,
  "reviewed tier plus LXGW-overridden approved rows should equal the approved Kaiyuan rows",
);
check(
  tierCounts.lxgw > 0 && tierCounts.reviewed > 0 && tierCounts.provisional > 0 && tierCounts.zdic > 0 && tierCounts.none > 0,
  "expected all five glyph tiers to be populated",
);
check(meta.counts.zdicRows === 10591, `meta.counts.zdicRows ${meta.counts.zdicRows} vs pinned 10,591`);
check(
  meta.counts.zdicFills === zdicRows && zdicRows === tierCounts.zdic,
  `zdic fill count mismatch: meta ${meta.counts.zdicFills} / entries ${zdicRows} / tier ${tierCounts.zdic}`,
);
check(meta.counts.zdicShared === zdicSharedRows, `zdic shared count mismatch: meta ${meta.counts.zdicShared} vs entries ${zdicSharedRows}`);
check(meta.counts.zdicGuwen === zdicGuwenRows, `zdic guwen count mismatch: meta ${meta.counts.zdicGuwen} vs entries ${zdicGuwenRows}`);
check(zdicSharedRows === 68 && zdicGuwenRows === 2, `expected 68 shared-image rows and 2 古文 rows, got ${zdicSharedRows} / ${zdicGuwenRows}`);
check(/^\d{4}-\d{2}-\d{2}$/.test(meta.generatedAt), `meta.generatedAt is not YYYY-MM-DD: ${meta.generatedAt}`);
check(meta.pinned.hanzi_glyphs_svg === ZDIC_COMMIT, "meta.pinned.hanzi_glyphs_svg mismatch");

// Spot checks that the engine's documented examples have the expected tiers.
check(glyphs.glyphs["3D003"]?.tier === "lxgw", "U+3D003 should be an LXGW glyph");
check(glyphs.glyphs["3D001"]?.tier === "reviewed", "U+3D001 should be a reviewed glyph");
check(glyphs.glyphs["3D121"]?.tier === "provisional", "U+3D121 should be a provisional glyph");
check(glyphs.glyphs["3D355"]?.tier === "none", "U+3D355 should have no glyph asset");

const huang = glyphs.glyphs["3D06C"]?.tier === "zdic" ? glyphs.glyphs["3D06C"].zdic : null;
check(
  huang?.sourceImageId === "27_7687" && huang?.book === "說文‧王部" && huang?.form === "buci",
  "U+3D06C should be a 部次 zdic gap fill from image 27_7687 (說文‧王部)",
);
check(
  huang?.capturedAt === "2026-10-22T17:15:13Z" && huang?.modification === "removed 1 near-white 汉典 watermark element(s)",
  "U+3D06C capture/modification provenance mismatch",
);
check(huang?.sha256 === "1a93608f66ff915c22c0bc8280e0a03ddb46b685794966504bb6ed6694105663", "U+3D06C zdic SVG sha256 mismatch");
check(
  huang?.sourceSha256 === "e1a01cbdb8ea6dcdccfef79b545095fc8fd42515c6ccfd73215fe2ea5cb8cccf",
  "U+3D06C original image sha256 mismatch",
);
check(
  huang?.pageUrl === "https://www.zdic.net/hans/%E7%9A%87/xiaozhuan" &&
    huang?.sourceUrl === "https://img.zdic.net/zy/xiaozhuan/27_7687.svg",
  "U+3D06C zdic URLs mismatch",
);
check(JSON.stringify(huang?.sharedWith) === JSON.stringify([0x3d06b]), "U+3D06C should share its image with U+3D06B only");

const guwen = ["3D007", "3D010"].map((hex) => glyphs.glyphs[hex]);
check(
  guwen.every((entry) => entry?.tier === "zdic" && entry.zdic?.form === "guwen" && entry.zdic?.book === "說文古文"),
  "U+3D007 and U+3D010 should be zdic 古文 rows",
);
check(
  JSON.stringify(glyphs.glyphs["3D010"]?.zdic?.sharedWith) === JSON.stringify([0x3d00f, 0x3d011]),
  "U+3D010 should share its image with U+3D00F and U+3D011",
);

// ---------------------------------------------------------------------------
// Fonts and licences
// ---------------------------------------------------------------------------
group("Fonts (public/fonts)");
const fontManifest = readJson("src/data/font-chunks.json");
check(fontManifest.version === 1 && fontManifest.chunkSize === 128, "font-chunks.json version/chunkSize mismatch");
const FONT_FAMILIES = {
  lxgw: "Seal Atlas LXGW",
  reviewed: "Seal Atlas Reviewed",
  provisional: "Seal Atlas Provisional",
  zdic: "Seal Atlas Zdic",
};
const fontTierCps = {
  lxgw: new Set(),
  reviewed: new Set(),
  provisional: new Set(),
  zdic: new Set(),
};
for (const [hex, entry] of Object.entries(glyphs.glyphs)) {
  if (entry.tier in fontTierCps) fontTierCps[entry.tier].add(hex);
}
function parseUnicodeRange(text) {
  const ranges = [];
  for (const part of String(text).split(",")) {
    const match = /^U\+([0-9A-F]{4,6})(?:-([0-9A-F]{4,6}))?$/i.exec(part.trim());
    if (!match) return null;
    const start = Number.parseInt(match[1], 16);
    const end = match[2] ? Number.parseInt(match[2], 16) : start;
    if (end < start) return null;
    ranges.push([start, end]);
  }
  return ranges.length > 0 ? ranges : null;
}
const hexFromCodePoint = (cp) => cp.toString(16).toUpperCase().padStart(5, "0");
const manifestFiles = [];
const chunkCpsByTier = { lxgw: [], reviewed: [], provisional: [], zdic: [] };
const chunkFilesSeen = new Set();
let rangeErrors = 0;
let coverageErrors = 0;
let layoutErrors = 0;
let fontFileErrors = 0;
for (const tier of ["lxgw", "reviewed", "provisional", "zdic"]) {
  const tierManifest = fontManifest.tiers?.[tier];
  check(Boolean(tierManifest) && tierManifest.family === FONT_FAMILIES[tier], `font manifest metadata mismatch for ${tier}`);
  const chunks = tierManifest?.chunks;
  if (!Array.isArray(chunks) || chunks.length === 0) {
    check(false, `font manifest has no chunks for ${tier}`);
    continue;
  }
  if (tier === "lxgw" || tier === "zdic") {
    check(chunks.length === 1, `${tier} should remain a single font file`);
  } else {
    check(chunks.length >= 2, `${tier} should be split into multiple chunks`);
  }
  const seen = new Set();
  for (let index = 0; index < chunks.length; index += 1) {
    const chunk = chunks[index];
    const expectedFile =
      tier === "lxgw"
        ? "lxgw-seal-web.woff2"
        : tier === "zdic"
          ? "seal-atlas-zdic.woff2"
          : index === 0
            ? `seal-atlas-${tier}.woff2`
            : `seal-atlas-${tier}.part-${String(index).padStart(3, "0")}.woff2`;
    if (chunk.file !== expectedFile) {
      layoutErrors += 1;
      check(false, `unexpected font chunk filename ${chunk.file} (expected ${expectedFile})`);
    }
    if (chunkFilesSeen.has(chunk.file)) {
      fontFileErrors += 1;
      check(false, `duplicate font chunk reference ${chunk.file}`);
    }
    chunkFilesSeen.add(chunk.file);
    manifestFiles.push(chunk.file);
    const full = path.join(ROOT, "public", "fonts", chunk.file);
    if (!existsSync(full)) {
      fontFileErrors += 1;
      check(false, `missing font ${chunk.file}`);
    } else {
      const bytes = readFileSync(full);
      if (!(bytes.length > 1024 && bytes.subarray(0, 4).toString("latin1") === "wOF2")) {
        fontFileErrors += 1;
        check(false, `${chunk.file} is not a non-empty WOFF2 file`);
      }
    }
    const ranges = parseUnicodeRange(chunk.unicodeRange);
    if (!ranges) {
      rangeErrors += 1;
      check(false, `${chunk.file} has an invalid CSS unicode-range`);
      chunkCpsByTier[tier].push(new Set());
      continue;
    }
    const cps = new Set();
    let count = 0;
    for (const [start, end] of ranges) {
      for (let cp = start; cp <= end; cp += 1) {
        const hex = hexFromCodePoint(cp);
        count += 1;
        if (!fontTierCps[tier].has(hex)) coverageErrors += 1;
        if (seen.has(hex)) coverageErrors += 1;
        seen.add(hex);
        cps.add(hex);
      }
    }
    chunkCpsByTier[tier].push(cps);
    if (count !== chunk.glyphCount) rangeErrors += 1;
    if (tier === "reviewed" || tier === "provisional") {
      if (index > 0 && (chunk.glyphCount > 128 || (index < chunks.length - 1 && chunk.glyphCount !== 128))) {
        layoutErrors += 1;
      }
    }
  }
  check(seen.size === fontTierCps[tier].size, `${tier} manifest covers ${seen.size}/${fontTierCps[tier].size} glyph code points`);
  check([...fontTierCps[tier]].every((hex) => seen.has(hex)), `${tier} manifest does not cover every ${tier} glyph`);
}
check(rangeErrors === 0, `${rangeErrors} font chunk unicode-range/glyphCount errors`);
check(coverageErrors === 0, `${coverageErrors} font chunk code points are uncovered, extra, or duplicated`);
check(layoutErrors === 0, `${layoutErrors} font chunk layout/naming errors`);
check(fontFileErrors === 0, `${fontFileErrors} font chunk file errors`);
const actualFontFiles = readdirSync(path.join(ROOT, "public", "fonts"))
  .filter((file) => file.endsWith(".woff2"))
  .sort();
check(
  JSON.stringify(actualFontFiles) === JSON.stringify([...manifestFiles].sort()),
  `public/fonts WOFF2 files do not match the manifest (${actualFontFiles.length} files vs ${manifestFiles.length} manifest entries)`,
);

const presetSource = readFileSync(path.join(ROOT, "src", "lib", "presets.ts"), "utf8");
const presetChars = new Set();
for (const match of presetSource.matchAll(/text:\s*("(?:[^"\\]|\\.)*")/g)) {
  for (const ch of JSON.parse(match[1])) presetChars.add(ch);
}
let presetStarterErrors = 0;
for (const tier of ["reviewed", "provisional"]) {
  const starter = chunkCpsByTier[tier][0] ?? new Set();
  for (const identity of identities) {
    if (!presetChars.has(identity.modern)) continue;
    const hex = hexOf(String.fromCodePoint(identity.cp));
    if (glyphs.glyphs[hex]?.tier !== tier) continue;
    if (!starter.has(hex)) presetStarterErrors += 1;
  }
}
check(presetStarterErrors === 0, `${presetStarterErrors} bundled-preset glyphs are missing from their tier starter chunk`);

const fontFacesPath = path.join(ROOT, "src", "font-faces.css");
check(existsSync(fontFacesPath), "missing generated src/font-faces.css");
if (existsSync(fontFacesPath)) {
  const fontFaces = readFileSync(fontFacesPath, "utf8");
  check(
    (fontFaces.match(/@font-face\s*\{/g) ?? []).length === manifestFiles.length,
    "src/font-faces.css @font-face count does not match the manifest",
  );
  let cssMismatch = 0;
  for (const tier of ["lxgw", "reviewed", "provisional", "zdic"]) {
    for (const chunk of fontManifest.tiers[tier].chunks) {
      if (!fontFaces.includes(`/fonts/${chunk.file}`) || !fontFaces.includes(chunk.unicodeRange)) cssMismatch += 1;
    }
  }
  check(cssMismatch === 0, `${cssMismatch} generated @font-face rules disagree with the manifest`);
}
const stylesSource = readFileSync(path.join(ROOT, "src", "styles.css"), "utf8");
check(
  stylesSource.includes('@import "./font-faces.css";') && !stylesSource.includes("@font-face"),
  "src/styles.css must import the generated font-faces.css instead of hard-coding @font-face rules",
);

group("Licences (public/licenses)");
const licences = [
  ["LXGWSeal-OFL.txt", /SIL Open Font License, Version 1\.1/i],
  ["Kaiyuan-OFL.txt", /SIL Open Font License, Version 1\.1/i],
  ["Zdic-CC0.txt", /CC0 1\.0 Universal/],
  ["OpenCC-LICENSE.txt", /Apache License[\s\S]*Version 2\.0/],
  ["Unicode-LICENSE-v3.txt", /UNICODE LICENSE V3/i],
];
for (const [file, pattern] of licences) {
  const full = path.join(ROOT, "public", "licenses", file);
  if (!existsSync(full)) {
    check(false, `missing licence ${file}`);
    continue;
  }
  const text = readFileSync(full, "utf8");
  check(pattern.test(text), `${file} does not contain its expected licence text`);
}

// Kaiyuan: the shipped text must contain the official SIL OFL 1.1 body (the
// upstream OFL.txt is a non-official rewrite and must not be copied), preceded
// by the upstream copyright line and followed by the Seal Atlas addendum.
const oflTemplate = readFileSync(path.join(ROOT, "scripts", "templates", "OFL-1.1.txt"));
const oflTemplateText = oflTemplate.toString("utf8");
check(oflTemplate.length === 4599 && sha256(oflTemplate) === OFL_TEMPLATE_SHA256, "scripts/templates/OFL-1.1.txt is not the official 4,599-byte OFL 1.1 text");
check(oflTemplateText.split(OFL_MARKER).length === 2, "official OFL template should contain the licence marker exactly once");
const oflBody = oflTemplateText.slice(oflTemplateText.indexOf(OFL_MARKER));
const kaiyuanFile = path.join(ROOT, "public", "licenses", "Kaiyuan-OFL.txt");
if (existsSync(kaiyuanFile)) {
  const kaiyuan = readFileSync(kaiyuanFile, "utf8").replace(/\r\n/g, "\n");
  check(kaiyuan.startsWith(`${KAIYUAN_COPYRIGHT}\n\n${OFL_MARKER}`), "Kaiyuan-OFL.txt does not start with the upstream copyright line and the official licence grant");
  check(kaiyuan.includes(oflBody), "Kaiyuan-OFL.txt does not reproduce the official SIL OFL 1.1 body verbatim");
  for (const section of ["SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007", "PERMISSION & CONDITIONS", "TERMINATION", "Reserved Font Name"]) {
    check(kaiyuan.includes(section), `Kaiyuan-OFL.txt is missing the "${section}" section`);
  }
  check(
    kaiyuan.includes("Addendum — Seal Atlas") && kaiyuan.includes(`sha256 ${OFL_TEMPLATE_SHA256}`),
    "Kaiyuan-OFL.txt is missing the Seal Atlas addendum or the official template hash",
  );
  check(!kaiyuan.includes("{sha256}"), "Kaiyuan-OFL.txt still contains an unformatted template placeholder");
  const upstreamOfl = path.join(CACHE, "kaiyuan", "OFL.txt");
  if (existsSync(upstreamOfl)) {
    const upstream = readFileSync(upstreamOfl, "utf8").replace(/\r\n/g, "\n");
    check(!kaiyuan.includes(upstream) && kaiyuan !== upstream, "Kaiyuan-OFL.txt must not reproduce the upstream non-official OFL.txt");
  }
}

const zdicLicenseFile = path.join(ROOT, "public", "licenses", "Zdic-CC0.txt");
if (existsSync(zdicLicenseFile)) {
  const text = readFileSync(zdicLicenseFile, "utf8");
  for (const needle of [
    "CC0 1.0 Universal",
    "Public Domain Dedication",
    ZDIC_ZERO_URL,
    ZDIC_SOURCE,
    ZDIC_COMMIT,
    "zdic.net",
    "only the 151 glyphs/seal/<cp>.svg files listed in",
    "seal-atlas-zdic.woff2",
  ]) {
    check(text.includes(needle), `Zdic-CC0.txt is missing "${needle}"`);
  }
}

// ---------------------------------------------------------------------------
// 2. Optional upstream cross-checks
// ---------------------------------------------------------------------------
group("Upstream cross-checks");
const sealSourcesFile = path.join(CACHE, "SealSources.txt");
const openccDir = path.join(CACHE, "OpenCC", "data", "dictionary");
if (!existsSync(sealSourcesFile) || !existsSync(openccDir)) {
  console.log(`- skipped: pinned source cache not found at ${CACHE}`);
  console.log("  (set SEAL_RESEARCH_DIR or run `npm run data:fetch` to enable these checks)");
} else {
  console.log(`- cache: ${CACHE}`);

  // SealSources.txt
  const props = new Map();
  for (const line of readFileSync(sealSourcesFile, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const [cp, prop, value] = line.split("\t");
    if (!cp?.startsWith("U+")) continue;
    if (!props.has(cp)) props.set(cp, new Map());
    props.get(cp).set(prop, value);
  }
  check(props.size === identities.length, `SealSources.txt has ${props.size} code points, identities has ${identities.length}`);
  const propKeys = { thx: "kSEAL_THXSrc", ccz: "kSEAL_CCZSrc", qjz: "kSEAL_QJZSrc", dyc: "kSEAL_DYCSrc" };
  let sourceMismatches = 0;
  let radMismatches = 0;
  for (const identity of identities) {
    const p = props.get(`U+${hexOf(String.fromCodePoint(identity.cp))}`);
    if (!p) {
      sourceMismatches += 1;
      continue;
    }
    for (const [short, prop] of Object.entries(propKeys)) {
      if ((p.get(prop) ?? undefined) !== identity.sources[short]) sourceMismatches += 1;
    }
    if ((p.get("kSEAL_Rad") ?? "").split(" ")[0] !== identity.rad) radMismatches += 1;
  }
  check(sourceMismatches === 0, `${sourceMismatches} identities differ from SealSources.txt source properties`);
  check(radMismatches === 0, `${radMismatches} identities differ from SealSources.txt kSEAL_Rad`);

  // OpenCC dictionaries, compared verbatim after joining candidates with spaces.
  const compareDict = (name, jsonShape) => {
    const upstream = readOpenCCDict(path.join(openccDir, name));
    const local = new Map(Object.entries(jsonShape).map(([key, value]) => [key, value.split(" ")]));
    let mismatches = 0;
    for (const [key, candidates] of upstream) {
      if (local.get(key)?.join(" ") !== candidates.join(" ")) mismatches += 1;
    }
    for (const key of local.keys()) if (!upstream.has(key)) mismatches += 1;
    check(mismatches === 0, `${name}: ${mismatches} entries differ from upstream`);
    check(upstream.size === local.size, `${name}: upstream ${upstream.size} entries vs local ${local.size}`);
    return upstream;
  };
  const upstreamSealChars = compareDict("SealCharacters.txt", Object.fromEntries(identities.map((i) => [String.fromCodePoint(i.cp), i.modern])));
  compareDict("SealVariants.txt", sealVariants);
  compareDict("STCharacters.txt", stChars);
  compareDict("STPhrases.txt", stPhrases);
  compareDict("CJK_Compatibility_Ideographs.txt", compat);

  // U+3D06D is the single documented deviation from kSEAL_MCJK.
  const sealProps = props.get("U+3D06D");
  check(sealProps?.get("kSEAL_MCJK") === "738B", "upstream kSEAL_MCJK for U+3D06D is expected to be 738B (王)");
  check(upstreamSealChars.get(String.fromCodePoint(0x3d06d))?.join(" ") === "玉", "upstream SealCharacters entry for U+3D06D is expected to be 玉");

  // @reverse-prefer comments in SealCharacters.txt
  const upstreamPrefer = {};
  for (const line of readFileSync(path.join(openccDir, "SealCharacters.txt"), "utf8").split(/\r?\n/)) {
    const match = /^# @reverse-prefer:\s*(\S+)\s+(\S+)/.exec(line);
    if (match) upstreamPrefer[match[1]] = hexOf(match[2]);
  }
  check(
    JSON.stringify(upstreamPrefer) === JSON.stringify(prefer),
    `prefer map differs from OpenCC @reverse-prefer comments (${JSON.stringify(upstreamPrefer)})`,
  );

  // 漢典 (zdic) gap-fill layer: manifest, mirror index, provenance and fill SVGs.
  const zdicDir = path.join(CACHE, "zdic");
  const zdicIndexFile = path.join(zdicDir, "glyphs", "seal", "index.csv");
  if (!existsSync(zdicIndexFile)) {
    console.log("- zdic cache not found; skipping 漢典 cross-checks (`npm run data:fetch -- --only=zdic`)");
  } else {
    const zdicManifest = JSON.parse(readFileSync(path.join(ROOT, "scripts", "zdic-fills.json"), "utf8"));
    check(
      zdicManifest.source === ZDIC_SOURCE && zdicManifest.commit === ZDIC_COMMIT && zdicManifest.license === "CC0-1.0",
      "scripts/zdic-fills.json pin/licence mismatch",
    );
    for (const [rel, pinnedFile] of Object.entries(zdicManifest.files)) {
      const full = path.join(zdicDir, rel);
      if (!existsSync(full)) {
        check(false, `missing pinned zdic metadata file ${rel}`);
        continue;
      }
      const bytes = readFileSync(full);
      check(
        bytes.length === pinnedFile.bytes && sha256(bytes) === pinnedFile.sha256,
        `zdic metadata file ${rel} does not match scripts/zdic-fills.json`,
      );
    }

    const csvTable = parseCsv(readFileSync(zdicIndexFile, "utf8").replace(/^\uFEFF/, ""));
    const header = csvTable.shift() ?? [];
    const expectedColumns = [
      "codepoint", "modern_char", "unicode", "period", "variant", "source_book", "source_number",
      "source_id", "source_path", "source_url", "file", "sha256", "seal_candidates", "seal_note",
    ];
    check(JSON.stringify(header) === JSON.stringify(expectedColumns), `zdic index.csv header mismatch: ${JSON.stringify(header)}`);
    const zdicIndex = new Map();
    let malformedRows = 0;
    for (const cols of csvTable) {
      if (cols.length !== expectedColumns.length) {
        malformedRows += 1;
        continue;
      }
      const row = Object.fromEntries(expectedColumns.map((name, i) => [name, cols[i]]));
      if (!/^[0-9A-F]{5}$/.test(row.codepoint) || zdicIndex.has(row.codepoint)) {
        malformedRows += 1;
        continue;
      }
      zdicIndex.set(row.codepoint, row);
    }
    check(malformedRows === 0, `${malformedRows} malformed rows in zdic index.csv`);
    check(zdicIndex.size === 10591, `zdic index.csv has ${zdicIndex.size} rows, expected 10,591`);
    check(zdicIndex.size === meta.counts.zdicRows, `zdic index.csv rows ${zdicIndex.size} vs meta.counts.zdicRows ${meta.counts.zdicRows}`);

    let badIndexRow = 0;
    const zdicBySha = new Map();
    for (const row of zdicIndex.values()) {
      const ok =
        row.file === `${row.codepoint}.svg` &&
        HEX64.test(row.sha256) &&
        row.source_id.length > 0 &&
        row.source_url === `https://img.zdic.net/zy/xiaozhuan/${row.source_id}.svg` &&
        row.source_path === `zy/xiaozhuan/${row.source_id}.svg` &&
        row.source_book.length > 0;
      if (!ok) badIndexRow += 1;
      if (!zdicBySha.has(row.sha256)) zdicBySha.set(row.sha256, []);
      zdicBySha.get(row.sha256).push(Number.parseInt(row.codepoint, 16));
    }
    for (const list of zdicBySha.values()) list.sort((a, b) => a - b);
    check(badIndexRow === 0, `${badIndexRow} zdic index.csv rows have malformed file/source fields`);

    const zdicProvRows = new Map();
    let badProvRow = 0;
    for (const line of readFileSync(path.join(zdicDir, "glyphs", "provenance", "seal.jsonl"), "utf8").split(/\r?\n/)) {
      if (!line.trim()) continue;
      const entry = JSON.parse(line);
      if (entry.license !== "CC0-1.0" || entry.license_url !== ZDIC_ZERO_URL || entry.script !== "seal") badProvRow += 1;
      if (
        !HEX64.test(String(entry.source_sha256 ?? "")) ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(String(entry.retrieved_at ?? "")) ||
        !String(entry.modifications ?? "").startsWith("removed ")
      ) {
        badProvRow += 1;
      }
      if (zdicProvRows.has(entry.codepoint)) badProvRow += 1;
      zdicProvRows.set(entry.codepoint, entry);
    }
    check(badProvRow === 0, `${badProvRow} malformed rows or duplicate code points in zdic provenance/seal.jsonl`);
    check(zdicProvRows.size === zdicIndex.size, `zdic provenance rows ${zdicProvRows.size} vs index rows ${zdicIndex.size}`);
    let provMismatch = 0;
    for (const [cp, row] of zdicIndex) {
      const entry = zdicProvRows.get(cp);
      if (!entry) {
        provMismatch += 1;
        continue;
      }
      for (const key of ["source_id", "source_url", "sha256", "source_book", "source_path", "seal_candidates"]) {
        if (String(entry[key] ?? "") !== row[key]) provMismatch += 1;
      }
      if (entry.path !== `glyphs/seal/${cp}.svg` || !String(entry.source_page_url ?? "").startsWith("https://www.zdic.net/hans/")) {
        provMismatch += 1;
      }
    }
    check(provMismatch === 0, `${provMismatch} index/provenance disagreements in the zdic cache`);

    // Manifest fills vs generated tier, index, provenance, SVG files and shared map.
    const manifestFills = new Map(zdicManifest.fills.map((fill) => [fill.cp, fill.sha256]));
    check(
      manifestFills.size === zdicManifest.fills.length && manifestFills.size === 151,
      `scripts/zdic-fills.json should pin 151 unique fills, got ${manifestFills.size}`,
    );
    const tierZdic = Object.entries(glyphs.glyphs).filter(([, entry]) => entry.tier === "zdic");
    check(tierZdic.length === manifestFills.size, `${tierZdic.length} zdic-tier entries vs ${manifestFills.size} manifest fills`);
    let fillMismatch = 0;
    let sharedMismatch = 0;
    let kaiyuanOverlap = 0;
    for (const [hex, entry] of tierZdic) {
      const zdic = entry.zdic;
      const row = zdicIndex.get(hex);
      const provRow = zdicProvRows.get(hex);
      if (!manifestFills.has(hex) || manifestFills.get(hex) !== zdic?.sha256 || !row || !provRow) {
        fillMismatch += 1;
        continue;
      }
      const svgFile = path.join(zdicDir, "glyphs", "seal", `${hex}.svg`);
      if (!existsSync(svgFile) || sha256(readFileSync(svgFile)) !== manifestFills.get(hex)) fillMismatch += 1;
      if (row.sha256 !== zdic.sha256 || provRow.sha256 !== zdic.sha256) fillMismatch += 1;
      if (
        zdic.pageUrl !== provRow.source_page_url ||
        zdic.sourceUrl !== provRow.source_url ||
        zdic.sourceImageId !== provRow.source_id ||
        zdic.sourceSha256 !== provRow.source_sha256 ||
        zdic.capturedAt !== provRow.retrieved_at ||
        zdic.modification !== provRow.modifications ||
        zdic.book !== row.source_book
      ) {
        fillMismatch += 1;
      }
      const expectedForm = row.source_book === "說文古文" ? "guwen" : row.source_book === "說文籀文" ? "zhouwen" : "buci";
      if (zdic.form !== expectedForm) fillMismatch += 1;
      const expectedShared = (zdicBySha.get(row.sha256) ?? []).filter((cp) => cp !== Number.parseInt(hex, 16));
      if (JSON.stringify(zdic.sharedWith ?? []) !== JSON.stringify(expectedShared)) sharedMismatch += 1;
      // The highest Kaiyuan tier must never be shadowed by a 漢典 fill.
      if (existsSync(path.join(CACHE, "kaiyuan", "glyphs", `u${hex}.svg`))) kaiyuanOverlap += 1;
    }
    check(fillMismatch === 0, `${fillMismatch} zdic-tier entries disagree with the pinned manifest/index/provenance/SVG cache`);
    check(sharedMismatch === 0, `${sharedMismatch} zdic sharedWith lists do not match the index sha256 groups`);
    check(kaiyuanOverlap === 0, `${kaiyuanOverlap} zdic fills have a Kaiyuan SVG and would overwrite a higher tier`);
    const guwenFills = tierZdic
      .filter(([, entry]) => entry.zdic?.form === "guwen")
      .map(([hex]) => hex)
      .sort();
    check(JSON.stringify(guwenFills) === JSON.stringify(["3D007", "3D010"]), `zdic 古文 fills should be 3D007 and 3D010, got ${JSON.stringify(guwenFills)}`);
    const sharedFills = tierZdic.filter(([, entry]) => (entry.zdic?.sharedWith ?? []).length > 0).length;
    check(sharedFills === 68 && sharedFills === meta.counts.zdicShared, `zdic shared-image fills ${sharedFills} (meta ${meta.counts.zdicShared}) vs expected 68`);
    // Every remaining `none` identity really has no 漢典 row either.
    const noneWithZdicRow = Object.entries(glyphs.glyphs).filter(([hex, entry]) => entry.tier === "none" && zdicIndex.has(hex)).length;
    check(noneWithZdicRow === 0, `${noneWithZdicRow} tier-none identities still have a 漢典 index row (should have become zdic)`);
  }
}

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
if (failures.length > 0) {
  console.error(`\n✗ ${failures.length} of ${checks} checks failed:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`\n✓ all ${checks} checks passed`);
  console.log(
    `  ${identities.length.toLocaleString("en-US")} identities · ` +
      `${meta.counts.stPhrases.toLocaleString("en-US")} ST phrases · ` +
      `${meta.counts.stCharacters.toLocaleString("en-US")} ST characters · ` +
      `${meta.counts.sealVariants} SealVariants · ` +
      `tiers lxgw ${tierCounts.lxgw} / reviewed ${tierCounts.reviewed} / provisional ${tierCounts.provisional} / zdic ${tierCounts.zdic} / none ${tierCounts.none}`,
  );
}
