/**
 * Shared data-model types.
 *
 * The model deliberately separates three layers:
 *   1. Modern text / input span (what the user typed)
 *   2. Historical character identity (one Unicode 18.0 Seal code point + 說文 witnesses)
 *   3. Glyph witness / asset (font glyph or scan trace with a review tier)
 */

export type SourceKey = "thx" | "ccz" | "qjz" | "dyc";
export type GlyphTier = "lxgw" | "reviewed" | "provisional" | "zdic" | "none";

export interface CczProvenance {
  status: string;
  seq: string;
  page: number;
  side: string;
  kind: string;
  score: number;
  sim: number;
  juan: string;
  /** Index into `RawGlyphData.titles`. */
  t: number;
}

/** How the 漢典 row labels the drawing: regular 部次 form, 古文, or 籀文. */
export type ZdicForm = "buci" | "guwen" | "zhouwen";

/**
 * Provenance for the unverified 漢典 (zdic.net) gap-fill tier, mirrored by
 * changweihua/hanzi-glyphs-svg. Recorded separately from the Kaiyuan CCZ
 * trace so the two sources are never conflated.
 */
export interface ZdicProvenance {
  /** Upstream mirror repository, e.g. "changweihua/hanzi-glyphs-svg". */
  sourceId: string;
  /** 漢典 page for the glyph (…/xiaozhuan). */
  pageUrl: string;
  /** 漢典 image URL (img.zdic.net). */
  sourceUrl: string;
  /** 漢典 image identifier, e.g. "27_7687". */
  sourceImageId: string;
  /** SHA-256 of the mirrored, watermark-cleaned SVG that was converted. */
  sha256: string;
  /** SHA-256 of the original 漢典 image before watermark removal. */
  sourceSha256: string;
  /** Capture time recorded by the mirror (ISO 8601). */
  capturedAt: string;
  /** Watermark-removal record from the mirror, verbatim. */
  modification: string;
  /** "buci": 說文 部次 (regular seal form); "guwen": 說文古文; "zhouwen": 說文籀文. */
  form: ZdicForm;
  /** Source book label, e.g. "說文‧王部" or "說文古文". */
  book: string;
  /** Other Seal code points whose 漢典 image has identical bytes. */
  sharedWith?: number[];
}

export interface GlyphInfo {
  tier: GlyphTier;
  ccz?: CczProvenance;
  zdic?: ZdicProvenance;
}

export interface Identity {
  /** Unicode 18.0 Seal code point, U+3D000..U+3FC3F. */
  cp: number;
  /** OpenCC `SealCharacters` modern referent for this seal character. */
  modern: string;
  /** `kSEAL_Rad`, e.g. "1.3D000" (first value if several). */
  rad: string;
  sources: Partial<Record<SourceKey, string>>;
  /** Editorial note, e.g. the documented U+3D06D deviation. */
  note?: string;
}

export interface SealMeta {
  name: string;
  generatedAt: string;
  sealUnicodeVersion: string;
  pinned: {
    unicode_seal_sources: string;
    opencc: string;
    kaiyuan: string;
    lxgwseal: string;
    hanzi_glyphs_svg: string;
  };
  counts: {
    identities: number;
    modernEquivalents: number;
    sealVariants: number;
    stCharacters: number;
    stPhrases: number;
    reversePreferences: number;
    compatIdeographs: number;
    lxgwReviewed: number;
    kaiyuanRows: number;
    kaiyuanApproved: number;
    zdicRows: number;
    zdicFills: number;
    zdicShared: number;
    zdicGuwen: number;
    tiers: Record<GlyphTier, number>;
    attestations: Record<SourceKey, number>;
  };
  maxPhraseLen: number;
  deviations: Record<string, { mcjk: string; opencc: string; note: string }>;
  cczTitles: string[];
}

export interface RawSealData {
  meta: SealMeta;
  identities: Identity[];
  /** char -> single variant character (OpenCC `SealVariants`). */
  sealVariants: Record<string, string>;
  /** char -> space-joined Traditional candidates (OpenCC `STCharacters`). */
  stChars: Record<string, string>;
  /** phrase -> space-joined Traditional candidates (OpenCC `STPhrases`). */
  stPhrases: Record<string, string>;
  /** modern char -> preferred seal code point as 5-hex (`@reverse-prefer`). */
  prefer: Record<string, string>;
  /** CJK Compatibility Ideograph -> unified ideograph. */
  compat: Record<string, string>;
}

export interface RawGlyphData {
  titles: string[];
  glyphs: Record<string, GlyphInfo>;
}

/* ------------------------------------------------------------------------ */
/* Resolved / view model                                                     */
/* ------------------------------------------------------------------------ */

export interface ResolvedIdentity extends Identity {
  /** The seal character as a string. */
  char: string;
  /** Uppercase 5-hex code point, e.g. "3D003". */
  hex: string;
  /** U+ notation, e.g. "U+3D003". */
  code: string;
  glyph: GlyphInfo;
  /** Wikimedia Commons title for the CCZ scan, when present. */
  cczTitle?: string;
}

export type CandidateSource = "stPhrases" | "stChars" | "identity";

export interface CandidateChar {
  /** Traditional character produced by ST dictionaries. */
  trad: string;
  /** Character after OpenCC `SealVariants` (equal to `trad` when no variant). */
  transcription: string;
  /** True when `SealVariants` changed this character. */
  variantApplied: boolean;
  /**
   * True when there is no direct reverse entry for `trad`, so the mapping
   * depends on the variant transcription.
   */
  variantOnly: boolean;
  /** Reverse `SealCharacters` hits, preferred code point first. */
  identityCps: number[];
}

export interface CandidateResolution {
  trad: string;
  transcription: string;
  source: CandidateSource;
  isDefault: boolean;
  chars: CandidateChar[];
  /** True when at least one position has an attested identity. */
  matches: boolean;
}

export type TokenStatus = "direct" | "variant" | "context" | "missing" | "passthrough";
export type TokenKind = "text" | "newline" | "passthrough";

/** One `SealVariants` transcription step (Traditional form → variant transcription). */
export interface VariantPair {
  trad: string;
  transcription: string;
}

/** One candidate reading for the “readings disagree” explanation. */
export interface CandidateReading {
  trad: string;
  identityCps: number[];
}

/**
 * Language-neutral explanation data for why a token received its status.
 * The UI renders these in the active language; `ResolvedToken.reasons` keeps
 * the pre-rendered English sentences for back-compatibility and tests.
 */
export type ReasonDetail =
  | { code: "missing"; text: string }
  | { code: "unattestedDefault"; trad: string; alternativeCount: number }
  | { code: "partlyAttested"; trad: string }
  | { code: "variantReliance"; pairs: VariantPair[] }
  | { code: "readingsDisagree"; readings: CandidateReading[] }
  | { code: "variantMapped"; pairs: VariantPair[]; identityCps: number[] };

export interface AlternativeOption {
  identity: ResolvedIdentity;
  candidateIndex: number;
  /** Full Traditional candidate string this alternative comes from. */
  trad: string;
  /** Full transcription of that candidate. */
  transcription: string;
  source: CandidateSource;
}

export interface ResolvedCell {
  /** `${token.id}:${index}` */
  key: string;
  tokenId: string;
  index: number;
  /** Compatibility-normalized input character. */
  input: string;
  /** Character as typed (preserves compatibility ideographs for display). */
  originalInput: string;
  /** Default candidate at this position. */
  trad: string;
  transcription: string;
  variantApplied: boolean;
  variantOnly: boolean;
  /** Primary historical identities for the default reading (preferred first). */
  identities: ResolvedIdentity[];
  /** Identities reachable through other ST candidates at this position. */
  alternatives: AlternativeOption[];
}

export interface ResolvedToken {
  id: string;
  kind: TokenKind;
  /** Start/end offsets in Unicode code points of the normalized input. */
  start: number;
  end: number;
  /** Original input slice (compatibility ideographs preserved). */
  input: string;
  /** Compatibility-normalized input slice. */
  normalized: string;
  /** Matched STPhrases key, when the token came from a phrase. */
  phrase?: string;
  source?: CandidateSource;
  status: TokenStatus;
  /** Pre-rendered English explanations (kept for back-compatibility). */
  reasons: string[];
  /** Localisable explanation data; rendered in the active UI language. */
  reasonDetails: ReasonDetail[];
  candidates: CandidateResolution[];
  cells: ResolvedCell[];
}

export interface ResolveSummary {
  textTokens: number;
  /** Primary seal glyph count (cells with at least one identity). */
  glyphs: number;
  byStatus: Record<TokenStatus, number>;
  cellsByStatus: Record<TokenStatus, number>;
  tiers: Record<GlyphTier, number>;
}

export interface ResolutionResult {
  input: string;
  normalized: string;
  tokens: ResolvedToken[];
  summary: ResolveSummary;
  /** Primary seal characters; passthrough and unresolved characters kept as input. */
  sealText: string;
  /** Primary Traditional/variant transcription; passthrough kept unchanged. */
  transcriptionText: string;
}
