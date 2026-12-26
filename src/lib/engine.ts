import type {
  AlternativeOption,
  CandidateReading,
  CandidateResolution,
  CandidateSource,
  GlyphTier,
  Identity,
  RawGlyphData,
  RawSealData,
  ReasonDetail,
  ResolvedCell,
  ResolvedIdentity,
  ResolvedToken,
  ResolutionResult,
  SealMeta,
  TokenStatus,
  VariantPair,
} from "./types";

const HAN = /^\p{Script=Han}$/u;

const EMPTY_STATUS_COUNTS = (): Record<TokenStatus, number> => ({
  direct: 0,
  variant: 0,
  context: 0,
  missing: 0,
  passthrough: 0,
});

const EMPTY_TIER_COUNTS = (): Record<GlyphTier, number> => ({
  lxgw: 0,
  reviewed: 0,
  provisional: 0,
  zdic: 0,
  none: 0,
});

export function codePointHex(cp: number): string {
  return cp.toString(16).toUpperCase().padStart(5, "0");
}

export function codePointLabel(cp: number): string {
  return `U+${codePointHex(cp)}`;
}

/** U+ notation padded to 4 digits, for ordinary text characters. */
export function charCodeLabel(text: string): string {
  const cp = text.codePointAt(0) ?? 0;
  return `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`;
}

function hasOwn<T extends object>(obj: T, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

export interface SealIndex {
  readonly seal: RawSealData;
  readonly glyphs: RawGlyphData;
  readonly meta: SealMeta;
  readonly identityByCp: Map<number, Identity>;
  readonly cpsByModern: Map<string, number[]>;
  readonly titles: string[];
  readonly maxPhraseLen: number;
  readonly resolvedCache: Map<number, ResolvedIdentity>;
}

/**
 * Build the read-only lookup structures once. All conversion work afterwards is
 * synchronous dictionary lookup: no network, no randomness, no model calls.
 */
export function createSealIndex(seal: RawSealData, glyphs: RawGlyphData): SealIndex {
  const identityByCp = new Map<number, Identity>();
  const cpsByModern = new Map<string, number[]>();

  for (const identity of seal.identities) {
    identityByCp.set(identity.cp, identity);
    const list = cpsByModern.get(identity.modern);
    if (list) list.push(identity.cp);
    else cpsByModern.set(identity.modern, [identity.cp]);
  }

  // OpenCC `@reverse-prefer` promotions: preferred identity comes first.
  for (const [modern, hex] of Object.entries(seal.prefer)) {
    const preferred = Number.parseInt(hex, 16);
    const list = cpsByModern.get(modern);
    if (!list) continue;
    const at = list.indexOf(preferred);
    if (at > 0) {
      list.splice(at, 1);
      list.unshift(preferred);
    }
  }

  return {
    seal,
    glyphs,
    meta: seal.meta,
    identityByCp,
    cpsByModern,
    titles: glyphs.titles,
    maxPhraseLen: seal.meta.maxPhraseLen ?? 12,
    resolvedCache: new Map(),
  };
}

export function resolveIdentity(index: SealIndex, cp: number): ResolvedIdentity | undefined {
  const cached = index.resolvedCache.get(cp);
  if (cached) return cached;
  const identity = index.identityByCp.get(cp);
  if (!identity) return undefined;
  const hex = codePointHex(cp);
  const glyph = index.glyphs.glyphs[hex] ?? { tier: "none" as const };
  const resolved: ResolvedIdentity = {
    ...identity,
    char: String.fromCodePoint(cp),
    hex,
    code: `U+${hex}`,
    glyph,
    cczTitle: glyph.ccz ? index.titles[glyph.ccz.t] : undefined,
  };
  index.resolvedCache.set(cp, resolved);
  return resolved;
}

function splitCandidates(value: string): string[] {
  return value.split(" ").filter(Boolean);
}

function sameSet(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every((cp) => set.has(cp));
}

function buildCandidate(
  index: SealIndex,
  trad: string,
  source: CandidateSource,
  isDefault: boolean,
): CandidateResolution {
  const chars = Array.from(trad).map((tradChar) => {
    const hasVariant = hasOwn(index.seal.sealVariants, tradChar);
    const transcription = hasVariant ? index.seal.sealVariants[tradChar] : tradChar;
    const variantApplied = transcription !== tradChar;
    const directCps = index.cpsByModern.get(tradChar);
    const viaCps = index.cpsByModern.get(transcription);
    const identityCps = viaCps ? [...viaCps] : [];
    // A reading is "variant-only" when the direct modern form has no attested
    // identity and the mapping depends on OpenCC's variant transcription.
    const variantOnly =
      variantApplied &&
      identityCps.length > 0 &&
      (!directCps || !sameSet(directCps, identityCps));
    return {
      trad: tradChar,
      transcription,
      variantApplied,
      variantOnly,
      identityCps,
    };
  });

  return {
    trad,
    transcription: chars.map((ch) => ch.transcription).join(""),
    source,
    isDefault,
    chars,
    matches: chars.some((ch) => ch.identityCps.length > 0),
  };
}

function candidateSignature(candidate: CandidateResolution): string {
  return candidate.chars.map((ch) => ch.identityCps.join(",")).join("|");
}

function variantPairs(candidate: CandidateResolution): VariantPair[] {
  return candidate.chars
    .filter((ch) => ch.variantOnly)
    .map((ch) => ({ trad: ch.trad, transcription: ch.transcription }));
}

function formatVariantPairEnglish(pair: VariantPair): string {
  return `${pair.trad} (${charCodeLabel(pair.trad)}) → ${pair.transcription} (${charCodeLabel(
    pair.transcription,
  )})`;
}

function formatReadingEnglish(reading: CandidateReading): string {
  const codes = reading.identityCps.map(codePointLabel);
  return `${reading.trad} → ${codes.length > 0 ? codes.join(" ") : "unattested"}`;
}

/**
 * Pre-rendered English explanation. The UI renders `reasonDetails` in the
 * active language; this English form is retained so existing consumers and
 * tests keep the exact historical strings.
 */
function formatReasonEnglish(detail: ReasonDetail): string {
  switch (detail.code) {
    case "missing":
      return `No attested Seal form for “${detail.text}” in Unicode 18.0 SealSources / OpenCC.`;
    case "unattestedDefault": {
      const alt = detail.alternativeCount;
      return `The default reading “${detail.trad}” has no attested Seal form, but ${alt} alternative reading${
        alt === 1 ? " does" : "s do"
      }.`;
    }
    case "partlyAttested":
      return `The default reading “${detail.trad}” is only partly attested.`;
    case "variantReliance":
      return `The default reading relies on a variant transcription: ${detail.pairs
        .map(formatVariantPairEnglish)
        .join(", ")}.`;
    case "readingsDisagree":
      return `Readings disagree: ${detail.readings.map(formatReadingEnglish).join("; ")}.`;
    case "variantMapped":
      return `Mapped through a variant transcription: ${detail.pairs
        .map(formatVariantPairEnglish)
        .join(", ")} → ${detail.identityCps.map(codePointLabel).join(" ")}.`;
  }
}

/**
 * Deterministic conversion:
 *   compatibility normalisation
 *   → longest-match STPhrases, else STCharacters
 *   → SealVariants transcription
 *   → reverse SealCharacters (with @reverse-prefer)
 * All candidates are kept; the first ST candidate is the default reading.
 */
export function resolveText(index: SealIndex, input: string): ResolutionResult {
  const originalChars = Array.from(input);
  const normalizedChars = originalChars.map((ch) =>
    hasOwn(index.seal.compat, ch) ? index.seal.compat[ch] : ch,
  );
  const normalized = normalizedChars.join("");
  const span = originalChars.length;

  const tokens: ResolvedToken[] = [];

  const pushPassthroughToken = (kind: "newline" | "passthrough", at: number) => {
    const ch = normalizedChars[at];
    const id = `t${at}`;
    tokens.push({
      id,
      kind,
      start: at,
      end: at + 1,
      input: originalChars[at],
      normalized: ch,
      status: "passthrough",
      reasons: [],
      reasonDetails: [],
      candidates: [],
      cells: [
        {
          key: `${id}:0`,
          tokenId: id,
          index: 0,
          input: ch,
          originalInput: originalChars[at],
          trad: ch,
          transcription: ch,
          variantApplied: false,
          variantOnly: false,
          identities: [],
          alternatives: [],
        },
      ],
    });
  };

  for (let at = 0; at < span; ) {
    const ch = normalizedChars[at];

    if (ch === "\n") {
      pushPassthroughToken("newline", at);
      at += 1;
      continue;
    }
    if (!HAN.test(ch)) {
      pushPassthroughToken("passthrough", at);
      at += 1;
      continue;
    }

    // Longest-match phrase lookup, then single-character lookup.
    let phrase: string | undefined;
    const longest = Math.min(index.maxPhraseLen, span - at);
    for (let len = longest; len >= 2; len -= 1) {
      const key = normalizedChars.slice(at, at + len).join("");
      if (hasOwn(index.seal.stPhrases, key)) {
        phrase = key;
        break;
      }
    }

    let tokenSpan: number;
    let candidateStrings: string[];
    let source: CandidateSource;

    if (phrase) {
      tokenSpan = Array.from(phrase).length;
      candidateStrings = splitCandidates(index.seal.stPhrases[phrase]);
      source = "stPhrases";
    } else if (hasOwn(index.seal.stChars, ch)) {
      tokenSpan = 1;
      candidateStrings = splitCandidates(index.seal.stChars[ch]);
      source = "stChars";
    } else {
      tokenSpan = 1;
      candidateStrings = [ch];
      source = "identity";
    }

    // The pinned dictionaries are validated to be position-preserving (every
    // candidate has the same code-point length as its key).
    candidateStrings = candidateStrings.filter(
      (candidate) => Array.from(candidate).length === tokenSpan,
    );
    if (candidateStrings.length === 0) {
      candidateStrings = [normalizedChars.slice(at, at + tokenSpan).join("")];
      source = "identity";
    }

    const candidates = candidateStrings.map((candidate, candidateIndex) =>
      buildCandidate(index, candidate, source, candidateIndex === 0),
    );
    const primary = candidates[0];

    const allIds = candidates.flatMap((c) =>
      c.chars.flatMap((cc) => cc.identityCps),
    );
    const signatures = new Set(candidates.map(candidateSignature));
    const differentReadings = signatures.size > 1;
    const defaultIncomplete = primary.chars.some((cc) => cc.identityCps.length === 0);
    const primaryVariantOnly = primary.chars.filter((cc) => cc.variantOnly);

    const reasonDetails: ReasonDetail[] = [];
    let status: TokenStatus;

    if (allIds.length === 0) {
      status = "missing";
      reasonDetails.push({
        code: "missing",
        text: originalChars.slice(at, at + tokenSpan).join(""),
      });
    } else if (differentReadings || defaultIncomplete) {
      status = "context";
      if (!primary.matches) {
        const matchedAlts = candidates.filter((c) => c.matches).length;
        reasonDetails.push({
          code: "unattestedDefault",
          trad: primary.trad,
          alternativeCount: matchedAlts,
        });
      } else if (defaultIncomplete) {
        reasonDetails.push({ code: "partlyAttested", trad: primary.trad });
      }
      if (primaryVariantOnly.length > 0) {
        reasonDetails.push({ code: "variantReliance", pairs: variantPairs(primary) });
      }
      if (differentReadings) {
        reasonDetails.push({
          code: "readingsDisagree",
          readings: candidates.map((candidate) => ({
            trad: candidate.trad,
            identityCps: candidate.chars.flatMap((cc) => cc.identityCps),
          })),
        });
      }
    } else if (primaryVariantOnly.length > 0) {
      status = "variant";
      reasonDetails.push({
        code: "variantMapped",
        pairs: variantPairs(primary),
        identityCps: primary.chars.flatMap((cc) => cc.identityCps),
      });
    } else {
      status = "direct";
    }
    const reasons = reasonDetails.map(formatReasonEnglish);

    const tokenId = `t${at}`;
    const cells: ResolvedCell[] = primary.chars.map((primaryChar, position) => {
      const inputChar = normalizedChars[at + position] ?? "";
      const originalChar = originalChars[at + position] ?? "";
      const identities = primaryChar.identityCps
        .map((cp) => resolveIdentity(index, cp))
        .filter((identity): identity is ResolvedIdentity => Boolean(identity));
      const seen = new Set(identities.map((identity) => identity.cp));
      const alternatives: AlternativeOption[] = [];
      for (let ci = 1; ci < candidates.length; ci += 1) {
        const candidate = candidates[ci];
        const cc = candidate.chars[position];
        if (!cc) continue;
        for (const cp of cc.identityCps) {
          if (seen.has(cp)) continue;
          const identity = resolveIdentity(index, cp);
          if (!identity) continue;
          seen.add(cp);
          alternatives.push({
            identity,
            candidateIndex: ci,
            trad: candidate.trad,
            transcription: candidate.transcription,
            source: candidate.source,
          });
        }
      }
      return {
        key: `${tokenId}:${position}`,
        tokenId,
        index: position,
        input: inputChar,
        originalInput: originalChar,
        trad: primaryChar.trad,
        transcription: primaryChar.transcription,
        variantApplied: primaryChar.variantApplied,
        variantOnly: primaryChar.variantOnly,
        identities,
        alternatives,
      };
    });

    tokens.push({
      id: tokenId,
      kind: "text",
      start: at,
      end: at + tokenSpan,
      input: originalChars.slice(at, at + tokenSpan).join(""),
      normalized: normalizedChars.slice(at, at + tokenSpan).join(""),
      phrase,
      source,
      status,
      reasons,
      reasonDetails,
      candidates,
      cells,
    });

    at += tokenSpan;
  }

  // Result-level projections and counts.
  const byStatus = EMPTY_STATUS_COUNTS();
  const cellsByStatus = EMPTY_STATUS_COUNTS();
  const tiers = EMPTY_TIER_COUNTS();
  let textTokens = 0;
  let glyphs = 0;
  let sealText = "";
  let transcriptionText = "";

  for (const token of tokens) {
    byStatus[token.status] += 1;

    if (token.kind === "newline") {
      sealText += "\n";
      transcriptionText += "\n";
      continue;
    }
    if (token.kind === "passthrough") {
      sealText += token.input;
      transcriptionText += token.input;
      continue;
    }

    textTokens += 1;
    for (const cell of token.cells) {
      transcriptionText += cell.transcription;
      const primary = cell.identities[0];
      if (primary) {
        sealText += primary.char;
        glyphs += 1;
        tiers[primary.glyph.tier] += 1;
        cellsByStatus[token.status === "context" ? "context" : token.status] += 1;
      } else {
        sealText += cell.originalInput;
        cellsByStatus[token.status === "missing" ? "missing" : "context"] += 1;
      }
    }
  }

  return {
    input,
    normalized,
    tokens,
    summary: { textTokens, glyphs, byStatus, cellsByStatus, tiers },
    sealText,
    transcriptionText,
  };
}

/** Find a cell by its stable `${tokenId}:${index}` key. */
export function findCell(result: ResolutionResult, key: string | null): ResolvedCell | undefined {
  if (!key) return undefined;
  for (const token of result.tokens) {
    if (token.kind !== "text") continue;
    for (const cell of token.cells) {
      if (cell.key === key) return cell;
    }
  }
  return undefined;
}

/** First cell that needs attention, falling back to the first mapped cell. */
export function defaultCellKey(result: ResolutionResult): string | null {
  let first: string | null = null;
  for (const token of result.tokens) {
    if (token.kind !== "text") continue;
    for (const cell of token.cells) {
      if (!first) first = cell.key;
      if (token.status !== "direct" || cell.identities.length === 0) {
        return cell.key;
      }
    }
  }
  return first;
}

export function findToken(result: ResolutionResult, tokenId: string): ResolvedToken | undefined {
  return result.tokens.find((token) => token.id === tokenId);
}
