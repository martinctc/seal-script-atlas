import { describe, expect, it, vi } from "vitest";
import { sealIndex } from "../src/lib/data";
import { resolveText } from "../src/lib/engine";
import {
  DEFAULT_LANG,
  HTML_LANG,
  LANG_STORAGE_KEY,
  cczJuanLabel,
  cczKindLabel,
  cczSideLabel,
  cczStatusLabel,
  cczStatusNote,
  formatReasonDetail,
  formatTokenReasons,
  getCopy,
  getSourceInfo,
  getStatusInfo,
  getTierInfo,
  isLang,
  loadStoredLang,
  localizeEditorialNote,
  localizePresetHint,
  localizeZdicBook,
  localizeZdicForm,
  localizeZdicModification,
  reasonTitleFor,
  sourceTooltip,
  storeLang,
  type Lang,
} from "../src/lib/i18n";
import { STATUS_ORDER, SOURCE_ORDER } from "../src/lib/labels";
import { PRESETS } from "../src/lib/presets";
import type { GlyphTier, TokenStatus } from "../src/lib/types";

const HAN = /[\u3400-\u9fff]/;
const TIERS: GlyphTier[] = ["lxgw", "reviewed", "provisional", "zdic", "none"];
const STATUSES: TokenStatus[] = ["direct", "variant", "context", "missing", "passthrough"];

describe("i18n defaults and metadata", () => {
  it("defaults to Chinese, validates stored values and keeps English metadata distinct", () => {
    expect(DEFAULT_LANG).toBe("zh");
    expect(HTML_LANG).toEqual({ zh: "zh-Hant", en: "en" });
    expect(isLang("zh")).toBe(true);
    expect(isLang("en")).toBe(true);
    expect(isLang("fr")).toBe(false);
    expect(isLang(null)).toBe(false);

    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    });
    try {
      expect(loadStoredLang()).toBe("zh");
      storeLang("en");
      expect(store.get(LANG_STORAGE_KEY)).toBe("en");
      expect(loadStoredLang()).toBe("en");
      store.set(LANG_STORAGE_KEY, "fr");
      expect(loadStoredLang()).toBe("zh");
    } finally {
      vi.unstubAllGlobals();
    }

    expect(getCopy("zh").header.brandMain).toBe("小篆");
    expect(getCopy("zh").header.brandAccent).toBe("圖譜");
    expect(getCopy("en").header.brandMain).toBe("Seal Script");
    expect(getCopy("en").header.brandAccent).toBe("Atlas");
    // The toggle always shows each language in its own script, in both UI languages.
    expect(getCopy("zh").language).toEqual({
      groupLabel: "介面語言",
      zh: "中文",
      en: "English",
    });
    expect(getCopy("en").language).toEqual({
      groupLabel: "Interface language",
      zh: "中文",
      en: "English",
    });
    expect(getCopy("zh").document.title).toContain("小篆圖譜");
    expect(getCopy("en").document.title).toContain("Seal Script Atlas");
  });

  it("localizes every status, tier, source, preset hint and shared copy template", () => {
    for (const lang of ["zh", "en"] as Lang[]) {
      const statusInfo = getStatusInfo(lang);
      const tierInfo = getTierInfo(lang);
      const sourceInfo = getSourceInfo(lang);
      for (const status of STATUSES) {
        expect(statusInfo[status].label).toBeTruthy();
        expect(statusInfo[status].short).toBeTruthy();
        expect(statusInfo[status].description).toBeTruthy();
      }
      for (const tier of TIERS) {
        expect(tierInfo[tier].label).toBeTruthy();
        expect(tierInfo[tier].short).toBeTruthy();
        expect(tierInfo[tier].description).toBeTruthy();
      }
      for (const source of SOURCE_ORDER) {
        expect(sourceInfo[source].short).toBeTruthy();
        expect(sourceInfo[source].edition).toBeTruthy();
        expect(sourceInfo[source].note).toBeTruthy();
        const tooltip = sourceTooltip(sourceInfo[source], lang);
        expect(tooltip).toContain(sourceInfo[source].edition);
        expect(tooltip).toContain(sourceInfo[source].note);
      }
      for (const preset of PRESETS) {
        expect(localizePresetHint(preset.id, lang)).toBeTruthy();
      }
    }

    const zhStatus = getStatusInfo("zh");
    const enStatus = getStatusInfo("en");
    expect(zhStatus.direct.label).toBe("直接對應");
    expect(zhStatus.variant.label).toBe("異體轉寫");
    expect(zhStatus.context.label).toBe("需要語境");
    expect(zhStatus.missing.label).toBe("缺字");
    expect(zhStatus.passthrough.label).toBe("原文保留");
    expect(enStatus.direct.label).toBe("Direct match");
    expect(enStatus.variant.short).toBe("Variant");
    for (const status of STATUSES) {
      expect(zhStatus[status].label).not.toBe(enStatus[status].label);
    }

    const zhTier = getTierInfo("zh");
    const enTier = getTierInfo("en");
    expect(zhTier.lxgw.label).toBe("霞鶩篆書");
    expect(zhTier.reviewed.label).toBe("開元小篆 · 已審批");
    expect(zhTier.provisional.label).toBe("開元小篆 · 暫定");
    expect(zhTier.zdic.label).toBe("漢典小篆 · 未經核驗");
    expect(zhTier.none.label).toBe("無字形");
    expect(enTier.lxgw.label).toBe("LXGW Seal");
    expect(enTier.reviewed.label).toBe("Kaiyuan · approved");
    expect(enTier.provisional.label).toBe("Kaiyuan · provisional");
    expect(enTier.zdic.label).toBe("Zdic · unverified");
    expect(enTier.none.label).toBe("No glyph asset");
    for (const tier of TIERS) {
      expect(zhTier[tier].label).not.toBe(enTier[tier].label);
      expect(zhTier[tier].description).not.toBe(enTier[tier].description);
    }

    const zhSource = getSourceInfo("zh");
    const enSource = getSourceInfo("en");
    for (const source of SOURCE_ORDER) {
      expect(zhSource[source].edition).not.toBe(enSource[source].edition);
      expect(zhSource[source].note).not.toBe(enSource[source].note);
      expect(zhSource[source].note).toMatch(HAN);
      expect(HAN.test(enSource[source].edition)).toBe(false);
      expect(HAN.test(enSource[source].note)).toBe(false);
    }

    const zhCopy = getCopy("zh");
    const enCopy = getCopy("en");
    expect(zhCopy.result.summary(3, 4)).toBe("3 個小篆字形，共 4 個字位。");
    expect(enCopy.result.summary(3, 4)).toBe("3 seal glyphs for 4 character positions.");
    expect(enCopy.result.summary(1, 1)).toBe("1 seal glyph for 1 character position.");
    expect(zhCopy.detail.alternatives.sourceNote("phrase", "干杯", "乾杯")).toContain("詞組候選「干杯」（轉寫為「乾杯」）");
    expect(enCopy.detail.alternatives.sourceNote("char", "干")).toBe(
      "From the character candidate “干”.",
    );
    expect(reasonTitleFor("context", "zh")).toBe("為何需要語境");
    expect(reasonTitleFor("variant", "en")).toBe("Why this is flagged");
    expect(reasonTitleFor("missing", "zh")).toBe("為何從缺");
    expect(reasonTitleFor("direct", "en")).toBe("");

    for (const preset of PRESETS) {
      expect(localizePresetHint(preset.id, "zh")).not.toBe(localizePresetHint(preset.id, "en"));
      expect(localizePresetHint(preset.id, "zh")).toMatch(HAN);
    }
    expect(Object.keys(zhCopy.about.data.licenceLinks)).toEqual(
      Object.keys(enCopy.about.data.licenceLinks),
    );
    for (const key of Object.keys(zhCopy.about.data.licenceLinks) as Array<
      keyof typeof zhCopy.about.data.licenceLinks
    >) {
      expect(zhCopy.about.data.licenceLinks[key]).not.toBe(enCopy.about.data.licenceLinks[key]);
    }
  });
});

describe("localized engine reasons", () => {
  const inputs = [
    "干",
    "干杯",
    "玻璃",
    "萬",
    "后面",
    "了",
    "万",
    "后",
    "天地玄黄",
    "发",
    "小",
  ];
  const tokens = inputs.flatMap((input) =>
    resolveText(sealIndex, input).tokens.filter((token) => token.kind === "text"),
  );

  it("keeps English reasons byte-identical and renders every reason branch in Chinese", () => {
    const codes = new Set<string>();
    for (const token of tokens) {
      expect(formatTokenReasons(token, "en")).toEqual(token.reasons);
      expect(token.reasonDetails.map((detail) => formatReasonDetail(detail, "en"))).toEqual(
        token.reasons,
      );
      expect(formatTokenReasons(token, "zh")).toHaveLength(token.reasonDetails.length);
      token.reasonDetails.forEach((detail) => codes.add(detail.code));
      if (token.reasonDetails.length > 0) {
        const zhReasons = formatTokenReasons(token, "zh");
        zhReasons.forEach((reason) => {
          expect(reason).toMatch(HAN);
          expect(reason).not.toBe(token.reasons[zhReasons.indexOf(reason)]);
        });
      }
    }
    expect([...codes].sort()).toEqual([
      "missing",
      "partlyAttested",
      "readingsDisagree",
      "unattestedDefault",
      "variantMapped",
      "variantReliance",
    ]);
  });

  it("renders specific Chinese explanations for missing, context and variant tokens", () => {
    const glass = resolveText(sealIndex, "玻璃");
    expect(formatTokenReasons(glass.tokens[0], "zh")).toEqual([
      "Unicode 18.0 SealSources／OpenCC 中沒有「玻」的傳世小篆字形。",
    ]);

    const gan = resolveText(sealIndex, "干").tokens[0];
    expect(formatTokenReasons(gan, "zh")).toEqual([
      "預設讀法「幹」沒有傳世小篆字形，但另有 3 個替代讀法可以解析。",
      "各候選讀法不一致：幹 → 未見傳世字形；乾 → U+3FB91；干 → U+3D664；榦 → U+3E08A。",
    ]);

    const ganCup = resolveText(sealIndex, "干杯").tokens[0];
    expect(formatTokenReasons(ganCup, "zh")).toEqual([
      "預設讀法「乾杯」只有部分字位有傳世字形。",
    ]);

    const wan = resolveText(sealIndex, "萬").tokens[0];
    expect(formatTokenReasons(wan, "zh")).toEqual([
      "經異體轉寫對應：萬（U+842C）→ 𥝅（U+25745） → U+3FB84。",
    ]);

    const behind = resolveText(sealIndex, "后面").tokens[0];
    expect(formatTokenReasons(behind, "zh")[0]).toBe(
      "經異體轉寫對應：面（U+9762）→ 𡇢（U+211E2） → U+3D590 U+3E9A7。",
    );

    const le = resolveText(sealIndex, "了").tokens[0];
    expect(formatTokenReasons(le, "zh")).toEqual([
      "各候選讀法不一致：了 → U+3FBC4；瞭 → 未見傳世字形。",
    ]);

    const wanFallback = resolveText(sealIndex, "万").tokens[0];
    const zhFallback = formatTokenReasons(wanFallback, "zh");
    expect(zhFallback[0]).toContain("預設讀法須經異體轉寫");
    expect(zhFallback[1]).toContain("各候選讀法不一致");
    expect(formatTokenReasons(resolveText(sealIndex, "天地玄黄").tokens[0], "zh")).toEqual([]);
  });
});

describe("localized data-origin fields", () => {
  const glyphs = Object.values(sealIndex.glyphs.glyphs);
  const cczRows = glyphs.flatMap((glyph) => (glyph.ccz ? [glyph.ccz] : []));
  const zdicRows = glyphs.flatMap((glyph) => (glyph.zdic ? [glyph.zdic] : []));

  it("localizes the documented U+3D06D editorial note and passes unknown notes through", () => {
    const notes = sealIndex.seal.identities.flatMap((identity) => (identity.note ? [identity.note] : []));
    expect(notes.length).toBeGreaterThan(0);
    for (const note of notes) {
      expect(localizeEditorialNote(note, "en")).toBe(note);
      const zh = localizeEditorialNote(note, "zh");
      expect(zh).not.toBe(note);
      expect(zh).toContain("U+3D06D");
      expect(zh).toContain("kSEAL_MCJK");
      expect(zh).toContain("《說文》");
    }
    expect(localizeEditorialNote("Custom note", "zh")).toBe("Custom note");
    expect(localizeEditorialNote("", "zh")).toBe("");
  });

  it("localizes 漢典 watermark, CCZ status/kind/side/juan and zdic form/book fields", () => {
    // 漢典 watermark-removal record
    const modifications = [...new Set(zdicRows.map((row) => row.modification))];
    expect(modifications.length).toBeGreaterThan(0);
    for (const raw of modifications) {
      const en = localizeZdicModification(raw, "en");
      const zh = localizeZdicModification(raw, "zh");
      expect(en).toMatch(/^removed \d+ near-white Zdic watermark element(s)?$/);
      expect(en).not.toMatch(HAN);
      expect(zh).toMatch(/^移除 \d+ 個近白色的漢典浮水印元素$/);
      expect(zh).not.toBe(raw);
    }
    expect(localizeZdicModification("unchanged", "zh")).toBe("unchanged");

    // CCZ provenance
    const statuses = [...new Set(cczRows.map((row) => row.status))];
    for (const status of statuses) {
      const zh = cczStatusLabel(status, "zh");
      const en = cczStatusLabel(status, "en");
      expect(zh).not.toBe(en);
      expect(zh).toMatch(HAN);
      expect(cczStatusNote(status, "zh")).toMatch(HAN);
      expect(cczStatusNote(status, "en")).not.toMatch(HAN);
      expect(cczStatusNote(status, "zh")).not.toBe(cczStatusNote(status, "en"));
    }
    expect(cczStatusLabel("approved", "zh")).toBe("已審批");
    expect(cczStatusLabel("aligned", "zh")).toBe("已對齊");
    expect(cczStatusLabel("manual", "zh")).toBe("手動");
    expect(cczStatusNote("unknown", "zh")).toContain("開元小篆資料集");

    const kinds = [...new Set(cczRows.map((row) => row.kind))];
    expect(kinds.sort()).toEqual(["headword", "inline", "manual", "recovered"]);
    expect(cczKindLabel("headword", "zh")).toBe("字頭");
    expect(cczKindLabel("inline", "zh")).toBe("行內");
    expect(cczKindLabel("manual", "zh")).toBe("手動");
    expect(cczKindLabel("recovered", "zh")).toBe("搜尋補回");
    expect(cczKindLabel("recovered", "en")).toBe("recovered");
    expect(cczKindLabel("unknown", "zh")).toBe("unknown");

    const sides = [...new Set(cczRows.map((row) => row.side))];
    expect(sides.sort()).toEqual(["left", "right"]);
    expect(cczSideLabel("left", "zh")).toBe("左");
    expect(cczSideLabel("right", "zh")).toBe("右");
    expect(cczSideLabel("left", "en")).toBe("left");

    const juans = [...new Set(cczRows.map((row) => row.juan))];
    for (const juan of juans) {
      expect(cczJuanLabel(juan, "zh")).toBe(juan);
      const en = cczJuanLabel(juan, "en");
      expect(en).toMatch(/^juan \d+, (upper|lower)$/);
      expect(en).not.toMatch(HAN);
    }
    expect(cczJuanLabel("卷一上", "en")).toBe("juan 1, upper");
    expect(cczJuanLabel("卷十四下", "en")).toBe("juan 14, lower");
    expect(cczJuanLabel("別本", "en")).toBe("別本");

    // 漢典 form and book labels
    expect(localizeZdicForm("buci", "zh")).toBe("部次 · 《說文》小篆");
    expect(localizeZdicForm("guwen", "zh")).toBe("古文 · 《說文》古文");
    expect(localizeZdicForm("zhouwen", "zh")).toBe("籀文 · 《說文》籀文");
    expect(localizeZdicForm("buci", "en")).toBe("Buci · regular Shuowen seal form");
    expect(localizeZdicForm("guwen", "en")).toBe("Guwen · Shuowen ancient form");
    expect(localizeZdicForm("zhouwen", "en")).toContain("Zhou");

    const forms = new Set(zdicRows.map((row) => row.form));
    expect([...forms].sort()).toEqual(["buci", "guwen"]);

    const books = [...new Set(zdicRows.map((row) => row.book))];
    for (const book of books) {
      expect(localizeZdicBook(book, "zh")).toBe(book);
      const en = localizeZdicBook(book, "en");
      expect(en).toMatch(/^Shuowen · /);
      expect(en).not.toContain("說文");
    }
    expect(localizeZdicBook("說文古文", "en")).toBe("Shuowen · ancient form");
    expect(localizeZdicBook("說文‧王部", "en")).toBe("Shuowen · 王 radical");
    expect(localizeZdicBook("別本", "en")).toBe("別本");
  });

  it("keeps every status and source key covered by the display metadata", () => {
    expect(STATUS_ORDER).toEqual(["direct", "variant", "context", "missing"]);
    expect(SOURCE_ORDER).toEqual(["thx", "ccz", "qjz", "dyc"]);
  });
});
