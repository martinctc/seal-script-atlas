import type { GlyphTier, SourceKey, TokenStatus } from "./types";

export const SOURCE_ORDER: SourceKey[] = ["thx", "ccz", "qjz", "dyc"];

export const SOURCE_INFO: Record<
  SourceKey,
  { short: string; edition: string; chinese: string; note: string }
> = {
  thx: {
    short: "THX",
    edition: "Tenghuaxie Daxu Ben",
    chinese: "藤花榭本《説文解字》",
    note: "Normative source witness; used for the full encoded Seal repertoire.",
  },
  ccz: {
    short: "CCZ",
    edition: "Chen Changzhi Daxu Ben",
    chinese: "陳昌治單行本《説文解字》",
    note: "Normative source witness; the bundled scan-trace glyphs come from this edition.",
  },
  qjz: {
    short: "QJZ",
    edition: "Qi Junzao Xiaoxu Ben",
    chinese: "祁寯藻本《説文解字繫傳》",
    note: "Normative source witness; Xu Kai’s Xiaoxu Ben transmission.",
  },
  dyc: {
    short: "DYC",
    edition: "Duan Yucai, Shuowen Jiezi Zhu",
    chinese: "經韻樓本段玉裁《説文解字注》",
    note: "Normative source witness; Duan Yucai’s annotated edition.",
  },
};

export const TIER_INFO: Record<
  GlyphTier,
  { label: string; short: string; description: string }
> = {
  lxgw: {
    label: "LXGW Seal",
    short: "LXGW",
    description:
      "Preferred reviewed glyph from LXGW Seal (early release, 165 Seal code points). SIL OFL 1.1.",
  },
  reviewed: {
    label: "Kaiyuan · approved",
    short: "Approved",
    description:
      "Manually approved scan trace from Kaiyuan Small Seal Font, traced from the Chen Changzhi woodblock edition. SIL OFL 1.1.",
  },
  provisional: {
    label: "Kaiyuan · provisional",
    short: "Provisional",
    description:
      "Auto-aligned (or not-yet-approved) scan trace from Kaiyuan Small Seal Font. Shown for reference, not as reviewed evidence. SIL OFL 1.1.",
  },
  zdic: {
    label: "漢典小篆 · unverified",
    short: "Zdic",
    description:
      "Unverified gap fill from 漢典 (zdic.net) 書法 · 小篆, mirrored by changweihua/hanzi-glyphs-svg. Added only where no LXGW or Kaiyuan glyph exists; shown for reference, not as a reviewed witness. CC0 1.0.",
  },
  none: {
    label: "No glyph asset",
    short: "None",
    description:
      "The historical identity is attested in Unicode SealSources, but no bundled glyph exists at the pinned sources (LXGW, Kaiyuan, or 漢典).",
  },
};

export const STATUS_INFO: Record<
  TokenStatus,
  { label: string; short: string; description: string }
> = {
  direct: {
    label: "Direct match",
    short: "Direct",
    description: "The default reading maps straight to an attested Seal identity.",
  },
  variant: {
    label: "Variant reading",
    short: "Variant",
    description:
      "The default reading maps through OpenCC’s variant transcription; the historical equivalent is an old variant form.",
  },
  context: {
    label: "Context needed",
    short: "Context",
    description:
      "Readings disagree, or the default OpenCC reading is unattested while alternatives exist. Choose from context or inspect the alternatives.",
  },
  missing: {
    label: "Missing",
    short: "Missing",
    description:
      "No attested Seal identity exists in the bundled dictionaries. No form is invented.",
  },
  passthrough: {
    label: "Unchanged",
    short: "Text",
    description: "Punctuation, whitespace, numerals and non-Han text pass through unchanged.",
  },
};

export const STATUS_ORDER: TokenStatus[] = [
  "direct",
  "variant",
  "context",
  "missing",
];

export const RADICAL_LABELS: Record<string, string> = {
  "1": "一",
};

/** Format `kSEAL_Rad` ("1.3D000") for display. */
export function formatRadical(rad: string): { number: string; code: string } | null {
  const match = /^(\d+)\.([0-9A-F]{5})$/i.exec(rad);
  if (!match) return null;
  return { number: match[1], code: `U+${match[2].toUpperCase()}` };
}

/** Decode a kSEAL_MCJK hex value (used only for the documented deviation note). */
export function codePointFromHex(hex: string): string {
  const cp = Number.parseInt(hex, 16);
  return Number.isFinite(cp) ? String.fromCodePoint(cp) : hex;
}

export function truncateMiddle(value: string, max = 42): string {
  if (value.length <= max) return value;
  const head = Math.ceil((max - 1) / 2);
  const tail = Math.floor((max - 1) / 2);
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}
