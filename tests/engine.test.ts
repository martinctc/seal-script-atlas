import { describe, expect, it } from "vitest";
import { sealIndex } from "../src/lib/data";
import {
  codePointLabel,
  defaultCellKey,
  findCell,
  resolveIdentity,
  resolveText,
} from "../src/lib/engine";
import { PRESETS } from "../src/lib/presets";
import type { ResolutionResult, ResolvedCell, ResolvedToken } from "../src/lib/types";

function seal(...cps: number[]): string {
  return String.fromCodePoint(...cps);
}

function textTokens(result: ResolutionResult): ResolvedToken[] {
  return result.tokens.filter((token) => token.kind === "text");
}

function textCells(result: ResolutionResult): ResolvedCell[] {
  return textTokens(result).flatMap((token) => token.cells);
}

function primaryCps(result: ResolutionResult): number[] {
  return textCells(result).map((cell) => cell.identities[0]?.cp ?? -1);
}

describe("dataset invariants", () => {
  it("indexes every Seal identity and modern referent", () => {
    expect(sealIndex.identityByCp.size).toBe(11328);
    expect(sealIndex.seal.identities.length).toBe(11328);
    expect(sealIndex.cpsByModern.size).toBe(11231);
    expect(sealIndex.meta.counts.identities).toBe(11328);
    expect(sealIndex.meta.maxPhraseLen).toBe(12);
  });

  it("contains no fabricated identities: every identity has a Seal code point and THX source", () => {
    for (const identity of sealIndex.seal.identities) {
      expect(identity.cp).toBeGreaterThanOrEqual(0x3d000);
      expect(identity.cp).toBeLessThanOrEqual(0x3fc3f);
      expect(identity.sources.thx).toMatch(/^TH-/);
      expect(Array.from(identity.modern)).toHaveLength(1);
    }
  });

  it("keeps glyph tiers and counts aligned with the generated metadata", () => {
    const counts = { lxgw: 0, reviewed: 0, provisional: 0, zdic: 0, none: 0 };
    for (const identity of sealIndex.seal.identities) {
      const glyph = sealIndex.glyphs.glyphs[identity.cp.toString(16).toUpperCase().padStart(5, "0")];
      expect(glyph).toBeDefined();
      counts[glyph.tier] += 1;
    }
    expect(counts).toEqual(sealIndex.meta.counts.tiers);
    expect(counts.lxgw).toBe(165);
    expect(counts.reviewed).toBe(1160);
    expect(counts.provisional).toBe(9658);
    expect(counts.zdic).toBe(151);
    expect(counts.none).toBe(194);
    expect(sealIndex.meta.counts).toMatchObject({
      zdicRows: 10591,
      zdicFills: 151,
      zdicShared: 68,
      zdicGuwen: 2,
    });
    expect(sealIndex.meta.pinned.hanzi_glyphs_svg).toBe("0760adbb5ec94dca127dcffbdafcc94321e026dd");
  });

  it("keeps every ST candidate position-preserving and every SealVariants value resolvable", () => {
    for (const [key, value] of Object.entries(sealIndex.seal.stPhrases)) {
      const keyLength = Array.from(key).length;
      for (const candidate of value.split(" ")) {
        expect(Array.from(candidate).length, `phrase ${key}`).toBe(keyLength);
      }
    }
    for (const [key, value] of Object.entries(sealIndex.seal.stChars)) {
      expect(Array.from(key)).toHaveLength(1);
      for (const candidate of value.split(" ")) {
        expect(Array.from(candidate)).toHaveLength(1);
      }
    }
    for (const value of Object.values(sealIndex.seal.sealVariants)) {
      expect(Array.from(value)).toHaveLength(1);
      expect(sealIndex.cpsByModern.has(value), `SealVariants target ${value}`).toBe(true);
    }
  });
});

describe("deterministic mapping", () => {
  it("maps Simplified 天地玄黄 to 天地玄黃 and the expected Seal identities", () => {
    const result = resolveText(sealIndex, "天地玄黄");
    // `normalized` only applies compatibility normalization; Simplified→Traditional
    // happens in the per-character candidates and their transcription.
    expect(result.normalized).toBe("天地玄黄");
    expect(result.transcriptionText).toBe("天地玄黃");
    expect(primaryCps(result)).toEqual([0x3d003, 0x3f85a, 0x3db5d, 0x3f936]);
    expect(result.sealText).toBe(seal(0x3d003, 0x3f85a, 0x3db5d, 0x3f936));
    expect(textTokens(result).map((token) => token.status)).toEqual([
      "direct",
      "direct",
      "direct",
      "direct",
    ]);
    expect(result.summary.glyphs).toBe(4);
  });

  it("uses longest-match phrases before single characters", () => {
    const result = resolveText(sealIndex, "不干");
    expect(result.tokens).toHaveLength(1);
    const token = result.tokens[0];
    expect(token.phrase).toBe("不干");
    expect(token.source).toBe("stPhrases");
    expect(token.candidates.map((candidate) => candidate.trad)).toEqual(["不幹", "不乾"]);
    // Default reading 不幹 has an unattested second character, so context is needed.
    expect(token.status).toBe("context");
    expect(token.reasons.join(" ")).toContain("不幹");
    expect(token.cells[0].identities[0]?.cp).toBe(0x3f27c);
    expect(token.cells[1].identities).toHaveLength(0);
    expect(token.cells[1].alternatives.map((alt) => alt.identity.cp)).toEqual([0x3fb91]);
  });

  it("disambiguates 皇后 and 后面 by phrase, while lone 后 stays ambiguous", () => {
    const queen = resolveText(sealIndex, "皇后");
    expect(queen.tokens[0].phrase).toBe("皇后");
    expect(primaryCps(queen)).toEqual([0x3d06c, 0x3e9fc]);
    expect(queen.tokens[0].status).toBe("direct");

    const behind = resolveText(sealIndex, "后面");
    expect(behind.tokens[0].phrase).toBe("后面");
    expect(behind.tokens[0].candidates[0].trad).toBe("後面");
    expect(primaryCps(behind)).toEqual([0x3d590, 0x3e9a7]);
    expect(behind.tokens[0].status).toBe("variant");
    expect(behind.tokens[0].cells[1].variantOnly).toBe(true);
    expect(behind.tokens[0].cells[1].transcription).toBe("𡇢");

    const lone = resolveText(sealIndex, "后");
    const token = lone.tokens[0];
    expect(token.phrase).toBeUndefined();
    expect(token.source).toBe("stChars");
    expect(token.status).toBe("context");
    expect(token.candidates.map((candidate) => candidate.trad)).toEqual(["後", "后"]);
    expect(token.cells[0].identities[0]?.cp).toBe(0x3d590);
    expect(token.cells[0].alternatives.map((alt) => alt.identity.cp)).toEqual([0x3e9fc]);
    expect(token.cells[0].alternatives[0].trad).toBe("后");
    expect(token.reasons.join(" ")).toContain("Readings disagree");
  });

  it("flags both-fa (發 / 髮) as context and resolves 头发 as 頭髮", () => {
    const hair = resolveText(sealIndex, "头发");
    expect(hair.tokens[0].phrase).toBe("头发");
    expect(hair.tokens[0].candidates[0].trad).toBe("頭髮");
    expect(hair.tokens[0].status).toBe("direct");
    expect(primaryCps(hair)).toEqual([0x3e93c, 0x3e9cb]);

    const lone = resolveText(sealIndex, "发");
    expect(lone.tokens[0].status).toBe("context");
    expect(lone.tokens[0].cells[0].identities[0]?.cp).toBe(0x3f5fa);
    expect(lone.tokens[0].cells[0].alternatives.map((alt) => alt.identity.cp)).toEqual([0x3e9cb]);
  });

  it("resolves Traditional 後, 髮 and 乾 directly, while shared 了 still needs context", () => {
    const traditional = resolveText(sealIndex, "皇后在後宮梳頭髮；乾");
    expect(textTokens(traditional).map((token) => token.input)).toEqual([
      "皇后", "在", "後", "宮", "梳", "頭", "髮", "乾",
    ]);
    expect(textTokens(traditional).every((token) => token.status === "direct")).toBe(true);
    expect(primaryCps(traditional)).toEqual([
      0x3d06c, 0x3e9fc, 0x3f890, 0x3d590, 0x3e500, 0x3e0cb, 0x3e93c, 0x3e9cb, 0x3fb91,
    ]);
    expect(traditional.summary.cellsByStatus).toMatchObject({
      direct: 9,
      variant: 0,
      context: 0,
      missing: 0,
    });

    // Traditional input still passes through the same OpenCC tables: 了 has two ST candidates.
    const shared = resolveText(sealIndex, "了");
    expect(shared.tokens[0].source).toBe("stChars");
    expect(shared.tokens[0].status).toBe("context");
    expect(shared.tokens[0].candidates.map((candidate) => candidate.trad)).toEqual(["了", "瞭"]);
  });

  it("flags variant-only transcriptions such as 萬 → 𥝅, and 面 → 𡇢 with its 麪 alternative", () => {
    const wan = resolveText(sealIndex, "萬");
    expect(wan.tokens[0].source).toBe("identity");
    expect(wan.tokens[0].status).toBe("variant");
    expect(wan.tokens[0].cells[0].transcription).toBe("𥝅");
    expect(wan.tokens[0].cells[0].variantOnly).toBe(true);
    expect(primaryCps(wan)).toEqual([0x3fb84]);
    expect(wan.tokens[0].reasons.join(" ")).toContain("variant transcription");

    // 面 has two STCharacters candidates (面 → 𡇢, 麪), so it needs context.
    const mian = resolveText(sealIndex, "面");
    expect(mian.tokens[0].status).toBe("context");
    expect(mian.tokens[0].cells[0].variantOnly).toBe(true);
    expect(primaryCps(mian)).toEqual([0x3e9a7]);
    expect(mian.tokens[0].cells[0].alternatives.map((alt) => alt.identity.cp)).toEqual([0x3df63]);

    // 小 is variant-only in kSEAL_MCJK (𡭔), while 大 is direct.
    expect(resolveText(sealIndex, "小").tokens[0].status).toBe("variant");
    expect(resolveText(sealIndex, "大").tokens[0].status).toBe("direct");
  });

  it("keeps 万's unattested candidate and falls back to context", () => {
    const result = resolveText(sealIndex, "万");
    const token = result.tokens[0];
    expect(token.status).toBe("context");
    expect(token.candidates.map((candidate) => candidate.trad)).toEqual(["萬", "万"]);
    expect(token.candidates[0].matches).toBe(true);
    expect(token.candidates[1].matches).toBe(false);
    expect(token.cells[0].identities[0]?.cp).toBe(0x3fb84);
    expect(token.reasons.join(" ")).toContain("Readings disagree");
    expect(token.reasons.join(" ")).toContain("variant transcription");
  });

  it("surfaces unattested default 幹 for 干 with the three alternatives", () => {
    const result = resolveText(sealIndex, "干");
    const token = result.tokens[0];
    expect(token.status).toBe("context");
    expect(token.candidates.map((candidate) => candidate.trad)).toEqual(["幹", "乾", "干", "榦"]);
    expect(token.candidates[0].matches).toBe(false);
    expect(token.cells[0].identities).toHaveLength(0);
    expect(token.cells[0].alternatives.map((alt) => alt.identity.cp)).toEqual([
      0x3fb91, 0x3d664, 0x3e08a,
    ]);
    expect(token.reasons.join(" ")).toContain("default reading “幹” has no attested Seal form");
    // The projection keeps the typed character when the default is unresolved.
    expect(result.sealText).toBe("干");
    expect(result.transcriptionText).toBe("幹");
    expect(result.summary.cellsByStatus.context).toBe(1);
    expect(result.summary.glyphs).toBe(0);
  });

  it("flags 干杯 as a partly attested phrase and leaves the unattested cell empty", () => {
    const result = resolveText(sealIndex, "干杯");
    expect(result.tokens).toHaveLength(1);
    const token = result.tokens[0];
    expect(token.phrase).toBe("干杯");
    expect(token.source).toBe("stPhrases");
    expect(token.status).toBe("context");
    expect(token.candidates.map((candidate) => candidate.trad)).toEqual(["乾杯"]);
    expect(token.cells[0].identities[0]?.cp).toBe(0x3fb91);
    expect(token.cells[1].identities).toHaveLength(0);
    expect(token.cells[1].alternatives).toHaveLength(0);
    expect(token.reasons.join(" ")).toContain("“乾杯” is only partly attested");
  });

  it("flags 了 as context because one reading (瞭) is unattested", () => {
    const result = resolveText(sealIndex, "了");
    const token = result.tokens[0];
    expect(token.status).toBe("context");
    expect(token.candidates.map((candidate) => candidate.trad)).toEqual(["了", "瞭"]);
    expect(token.candidates.map((candidate) => candidate.matches)).toEqual([true, false]);
    expect(token.cells[0].identities[0]?.cp).toBe(0x3fbc4);
    expect(token.reasons.join(" ")).toContain("Readings disagree");
  });

  it("reports post-Shuowen characters as missing instead of inventing forms", () => {
    const result = resolveText(sealIndex, "玻璃");
    expect(result.tokens.map((token) => token.status)).toEqual(["missing", "missing"]);
    expect(result.sealText).toBe("玻璃");
    expect(result.transcriptionText).toBe("玻璃");
    expect(result.summary.glyphs).toBe(0);
    expect(result.summary.cellsByStatus.missing).toBe(2);
    expect(result.tokens[0].reasons[0]).toContain("No attested Seal form");
  });

  it("passes punctuation, whitespace, and newlines through unchanged", () => {
    const input = "天，地！\n人 abc";
    const result = resolveText(sealIndex, input);
    expect(result.tokens.map((token) => token.status)).toEqual([
      "direct",
      "passthrough",
      "direct",
      "passthrough",
      "passthrough",
      "direct",
      "passthrough",
      "passthrough",
      "passthrough",
      "passthrough",
    ]);
    expect(result.sealText).toBe(`${seal(0x3d003)}，${seal(0x3f85a)}！\n${seal(0x3e66c)} abc`);
    expect(result.transcriptionText).toBe("天，地！\n人 abc");
    expect(result.summary.glyphs).toBe(3);
    expect(result.summary.textTokens).toBe(3);
  });

  it("normalizes CJK Compatibility Ideographs while preserving the original display character", () => {
    const result = resolveText(sealIndex, "\uF900");
    const token = result.tokens[0];
    expect(token.kind).toBe("text");
    expect(token.input).toBe("\uF900");
    expect(token.normalized).toBe("豈");
    expect(result.normalized).toBe("豈");
    const cell = token.cells[0];
    expect(cell.originalInput).toBe("\uF900");
    expect(cell.input).toBe("豈");
    expect(cell.trad).toBe("豈");
    expect(cell.identities[0]?.cp).toBe(0x3de11);
  });

  it("applies @reverse-prefer promotions in the reverse SealCharacters lookup", () => {
    const result = resolveText(sealIndex, "叡");
    const identities = result.tokens[0].cells[0].identities;
    expect(identities.map((identity) => identity.cp)).toEqual([0x3db79, 0x3d08a]);
    expect(result.tokens[0].status).toBe("direct");
  });

  it("documents the U+3D06D OpenCC deviation and keeps 玉 distinct from 王", () => {
    const jade = resolveText(sealIndex, "玉");
    const king = resolveText(sealIndex, "王");
    const jadeIdentity = jade.tokens[0].cells[0].identities[0];
    expect(jadeIdentity?.cp).toBe(0x3d06d);
    expect(jadeIdentity?.modern).toBe("玉");
    expect(jadeIdentity?.note).toContain("3D06D");
    expect(jadeIdentity?.note).toContain("kSEAL_MCJK says 王");
    expect(king.tokens[0].cells[0].identities[0]?.cp).toBe(0x3d068);
    expect(jadeIdentity?.cp).not.toBe(king.tokens[0].cells[0].identities[0]?.cp);
    expect(jadeIdentity?.sources).toMatchObject({
      thx: "TH-00099",
      ccz: "C-00103",
      qjz: "K-00104",
      dyc: "D-00099",
    });
  });

  it("maps glyph tiers from the pinned glyph data", () => {
    const cases: Array<[number, string]> = [
      [0x3d003, "lxgw"],
      [0x3d001, "reviewed"],
      [0x3d121, "provisional"],
      [0x3d06c, "zdic"],
      [0x3d007, "zdic"],
      [0x3d355, "none"],
    ];
    for (const [cp, tier] of cases) {
      const identity = resolveIdentity(sealIndex, cp);
      expect(identity?.glyph.tier, codePointLabel(cp)).toBe(tier);
      if (tier === "zdic") {
        expect(identity?.glyph.ccz, codePointLabel(cp)).toBeUndefined();
        expect(identity?.glyph.zdic, codePointLabel(cp)).toBeDefined();
      } else if (tier === "none") {
        expect(identity?.glyph.ccz).toBeUndefined();
        expect(identity?.glyph.zdic).toBeUndefined();
      } else {
        expect(identity?.glyph.ccz).toBeDefined();
        expect(identity?.glyph.zdic, codePointLabel(cp)).toBeUndefined();
      }
    }
  });

  it("records 漢典 (zdic) gap fills with provenance, form labels and shared-image notes", () => {
    const huang = resolveIdentity(sealIndex, 0x3d06c);
    expect(huang?.modern).toBe("皇");
    expect(huang?.glyph.tier).toBe("zdic");
    expect(huang?.glyph.zdic).toEqual({
      sourceId: "changweihua/hanzi-glyphs-svg",
      pageUrl: "https://www.zdic.net/hans/%E7%9A%87/xiaozhuan",
      sourceUrl: "https://img.zdic.net/zy/xiaozhuan/27_7687.svg",
      sourceImageId: "27_7687",
      sha256: "1a93608f66ff915c22c0bc8280e0a03ddb46b685794966504bb6ed6694105663",
      sourceSha256: "e1a01cbdb8ea6dcdccfef79b545095fc8fd42515c6ccfd73215fe2ea5cb8cccf",
      capturedAt: "2026-10-22T17:15:13Z",
      modification: "removed 1 near-white 汉典 watermark element(s)",
      form: "buci",
      book: "說文‧王部",
      sharedWith: [0x3d06b],
    });

    // 古文 rows are labelled 古文, not 部次, and keep their shared-image list.
    const guwen = resolveIdentity(sealIndex, 0x3d007);
    expect(guwen?.glyph.zdic).toMatchObject({
      form: "guwen",
      book: "說文古文",
      sourceImageId: "27_F3F2",
      capturedAt: "2026-10-22T17:39:36Z",
      sharedWith: [0x3d006, 0x3d008],
    });
    const guwen2 = resolveIdentity(sealIndex, 0x3d010);
    expect(guwen2?.glyph.zdic).toMatchObject({
      form: "guwen",
      book: "說文古文",
      sourceImageId: "27_F407",
      sharedWith: [0x3d00f, 0x3d011],
    });

    // 皇后 is read directly and its first glyph is the 漢典 皇 fill.
    const queen = resolveText(sealIndex, "皇后");
    expect(queen.tokens[0].phrase).toBe("皇后");
    expect(queen.tokens[0].status).toBe("direct");
    expect(queen.summary.tiers.zdic).toBe(1);
  });

  it("uses zdic only for gap-fill primary identities and never overrides a higher tier", () => {
    const primary = new Set<number>();
    for (const cps of sealIndex.cpsByModern.values()) primary.add(cps[0]);

    const zdicCps: number[] = [];
    for (const [hex, entry] of Object.entries(sealIndex.glyphs.glyphs)) {
      if (entry.tier === "zdic") {
        zdicCps.push(Number.parseInt(hex, 16));
      } else {
        expect(entry.zdic, `U+${hex} must not carry zdic provenance on tier ${entry.tier}`).toBeUndefined();
      }
    }
    expect(zdicCps).toHaveLength(151);
    for (const cp of zdicCps) {
      expect(primary.has(cp), `${codePointLabel(cp)} should be a primary identity`).toBe(true);
    }
    // These code points also exist in the 漢典 index, but keep their higher tiers.
    expect(resolveIdentity(sealIndex, 0x3d001)?.glyph.tier).toBe("reviewed");
    expect(resolveIdentity(sealIndex, 0x3d06b)?.glyph.tier).toBe("reviewed");
    expect(resolveIdentity(sealIndex, 0x3d008)?.glyph.tier).toBe("lxgw");
    const sharedWithHigherTier = resolveIdentity(sealIndex, 0x3d06b);
    expect(sharedWithHigherTier?.glyph.zdic).toBeUndefined();
  });

  it("is deterministic and leaves non-Han input entirely untouched", () => {
    const plain = "Hello, 123!";
    const untouched = resolveText(sealIndex, plain);
    expect(untouched.sealText).toBe(plain);
    expect(untouched.transcriptionText).toBe(plain);
    expect(untouched.tokens.every((token) => token.status === "passthrough")).toBe(true);

    const input = "天地玄黄 Hello, 世界 123!";
    const first = resolveText(sealIndex, input);
    const second = resolveText(sealIndex, input);
    expect(second).toEqual(first);
    expect(first.sealText.startsWith(seal(0x3d003, 0x3f85a, 0x3db5d, 0x3f936) + " Hello, ")).toBe(true);
    expect(first.sealText.endsWith(" 123!")).toBe(true);
  });

  it("selects a useful default cell for the inspector", () => {
    const behind = resolveText(sealIndex, "天地后面");
    const key = defaultCellKey(behind);
    expect(key).not.toBeNull();
    const cell = findCell(behind, key);
    expect(cell?.originalInput).toBe("后");
    expect(findCell(behind, "missing:key")).toBeUndefined();
    expect(defaultCellKey(resolveText(sealIndex, ""))).toBeNull();
  });

  it("keeps every bundled preset resolvable, with the documented status and tier counts", () => {
    const [qianzi, ambiguity, shuowen] = PRESETS.map((preset) => resolveText(sealIndex, preset.text));
    for (const result of [qianzi, ambiguity, shuowen]) {
      expect(result.summary.textTokens).toBeGreaterThan(0);
      expect(result.summary.glyphs).toBeGreaterThan(0);
    }

    expect(qianzi.summary.cellsByStatus).toMatchObject({ direct: 23, variant: 9, context: 0, missing: 0 });
    expect(qianzi.summary.tiers).toEqual({ lxgw: 12, reviewed: 5, provisional: 15, zdic: 0, none: 0 });
    // The first cell needing attention is 荒 (variant via 𮎰) in 宇宙洪荒.
    const defaultKey = defaultCellKey(qianzi);
    expect(defaultKey).toBe("t8:0");
    expect(findCell(qianzi, defaultKey ?? "")?.originalInput).toBe("荒");

    expect(ambiguity.summary.cellsByStatus).toMatchObject({ direct: 10, variant: 0, context: 1, missing: 3 });
    // 皇 (U+3D06C), the first glyph of 皇后, is the only preset cell on the 漢典 tier.
    expect(ambiguity.summary.tiers).toEqual({ lxgw: 0, reviewed: 1, provisional: 9, zdic: 1, none: 0 });

    expect(shuowen.summary.cellsByStatus).toMatchObject({ direct: 17, variant: 1, context: 1, missing: 3 });
    expect(shuowen.summary.tiers).toEqual({ lxgw: 7, reviewed: 1, provisional: 11, zdic: 0, none: 0 });
  });
});
