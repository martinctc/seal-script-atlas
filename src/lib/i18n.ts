import type {
  GlyphTier,
  ReasonDetail,
  ResolvedToken,
  SourceKey,
  TokenStatus,
  VariantPair,
  ZdicForm,
} from "./types";
import { charCodeLabel, codePointLabel } from "./engine";

export type Lang = "zh" | "en";

export const DEFAULT_LANG: Lang = "zh";
export const LANG_STORAGE_KEY = "seal-script-atlas.lang";

export const HTML_LANG: Record<Lang, string> = {
  zh: "zh-Hant",
  en: "en",
};

export function isLang(value: unknown): value is Lang {
  return value === "zh" || value === "en";
}

/** Read the persisted UI language. Chinese is the default when nothing is stored. */
export function loadStoredLang(): Lang {
  try {
    if (typeof localStorage === "undefined") return DEFAULT_LANG;
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    return isLang(stored) ? stored : DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
}

export function storeLang(lang: Lang): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    }
  } catch {
    // Storage can be blocked (private mode, embedded webviews); the toggle still works.
  }
}

/* -------------------------------------------------------------------------- */
/* Status, glyph tier and source metadata                                     */
/* -------------------------------------------------------------------------- */

export interface StatusMeta {
  label: string;
  short: string;
  description: string;
}

export interface TierMeta {
  label: string;
  short: string;
  description: string;
}

export interface SourceMeta {
  short: string;
  edition: string;
  note: string;
}

const STATUS_META: Record<Lang, Record<TokenStatus, StatusMeta>> = {
  zh: {
    direct: {
      label: "直接對應",
      short: "直接",
      description: "預設讀法直接對應到有傳世依據的小篆字頭。",
    },
    variant: {
      label: "異體轉寫",
      short: "異體",
      description:
        "預設讀法經 OpenCC 的異體轉寫對應；歷史上的現代對應字本身是舊異體字形。",
    },
    context: {
      label: "需要語境",
      short: "語境",
      description:
        "各候選讀法指向不同字頭，或預設的 OpenCC 讀法未見傳世字形而另有替代讀法。請按語境選擇或查看替代讀法。",
    },
    missing: {
      label: "缺字",
      short: "缺字",
      description: "內建詞典中沒有傳世的小篆字頭，不臆造任何字形。",
    },
    passthrough: {
      label: "原文保留",
      short: "原文",
      description: "標點、空白、數字與非漢字均原文照錄。",
    },
  },
  en: {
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
  },
};

const TIER_META: Record<Lang, Record<GlyphTier, TierMeta>> = {
  zh: {
    lxgw: {
      label: "霞鶩篆書",
      short: "霞鶩",
      description:
        "霞鶩篆書（早期版本，165 個篆書碼位）的優先已審核字形。SIL OFL 1.1。",
    },
    reviewed: {
      label: "開元小篆 · 已審批",
      short: "已審批",
      description:
        "開元小篆字體中經人工審批的掃描描摹，取自陳昌治本刻本。SIL OFL 1.1。",
    },
    provisional: {
      label: "開元小篆 · 暫定",
      short: "暫定",
      description:
        "開元小篆字體中自動對齊（或尚未審批）的掃描描摹。僅供參考，不視為已審核見證。SIL OFL 1.1。",
    },
    zdic: {
      label: "漢典小篆 · 未經核驗",
      short: "漢典",
      description:
        "未經核驗的補缺字形，取自漢典（zdic.net）書法 · 小篆，經 changweihua/hanzi-glyphs-svg 鏡像。僅在沒有霞鶩篆書或開元小篆字形時加入；僅供參考，不視為已審核見證。CC0 1.0。",
    },
    none: {
      label: "無字形",
      short: "無字形",
      description:
        "歷史字頭見於 Unicode SealSources，但所鎖定來源（霞鶩篆書、開元小篆或漢典）均無內建字形。",
    },
  },
  en: {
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
      label: "Zdic · unverified",
      short: "Zdic",
      description:
        "Unverified gap fill from Zdic (zdic.net) calligraphy · small seal, mirrored by changweihua/hanzi-glyphs-svg. Added only where no LXGW or Kaiyuan glyph exists; shown for reference, not as a reviewed witness. CC0 1.0.",
    },
    none: {
      label: "No glyph asset",
      short: "None",
      description:
        "The historical identity is attested in Unicode SealSources, but no bundled glyph exists at the pinned sources (LXGW, Kaiyuan, or Zdic).",
    },
  },
};

const SOURCE_META: Record<Lang, Record<SourceKey, SourceMeta>> = {
  zh: {
    thx: {
      short: "THX",
      edition: "藤花榭本《説文解字》",
      note: "規範性來源見證；用於全部已編碼的小篆字頭。",
    },
    ccz: {
      short: "CCZ",
      edition: "陳昌治單行本《説文解字》",
      note: "規範性來源見證；內建的掃描描摹字形出自此本。",
    },
    qjz: {
      short: "QJZ",
      edition: "祁寯藻本《説文解字繫傳》",
      note: "規範性來源見證；徐鍇《說文解字繫傳》的傳本。",
    },
    dyc: {
      short: "DYC",
      edition: "經韻樓本段玉裁《説文解字注》",
      note: "規範性來源見證；段玉裁的注解本。",
    },
  },
  en: {
    thx: {
      short: "THX",
      edition: "Tenghuaxie Daxu Ben",
      note: "Normative source witness; used for the full encoded Seal repertoire.",
    },
    ccz: {
      short: "CCZ",
      edition: "Chen Changzhi Daxu Ben",
      note: "Normative source witness; the bundled scan-trace glyphs come from this edition.",
    },
    qjz: {
      short: "QJZ",
      edition: "Qi Junzao Xiaoxu Ben",
      note: "Normative source witness; Xu Kai’s Xiaoxu Ben transmission.",
    },
    dyc: {
      short: "DYC",
      edition: "Duan Yucai, Shuowen Jiezi Zhu",
      note: "Normative source witness; Duan Yucai’s annotated edition.",
    },
  },
};

export function getStatusInfo(lang: Lang): Record<TokenStatus, StatusMeta> {
  return STATUS_META[lang];
}

export function getTierInfo(lang: Lang): Record<GlyphTier, TierMeta> {
  return TIER_META[lang];
}

export function getSourceInfo(lang: Lang): Record<SourceKey, SourceMeta> {
  return SOURCE_META[lang];
}

export function sourceTooltip(info: SourceMeta, lang: Lang): string {
  return lang === "zh" ? `${info.edition}：${info.note}` : `${info.edition} — ${info.note}`;
}

/* -------------------------------------------------------------------------- */
/* UI copy                                                                    */
/* -------------------------------------------------------------------------- */

const zhCopy = {
  document: {
    title: "小篆圖譜 — 傳世小篆查字工具",
    description:
      "小篆圖譜：以確定性查表把繁體中文（或經 OpenCC 詞組感知轉換的簡體中文）轉為有傳世依據的小篆字形，附 Unicode 見證、字形來歷與明確的不確定標記。",
  },
  language: {
    groupLabel: "介面語言",
    // Native labels are deliberate: each label names the language in itself,
    // so a monolingual visitor can always recognise their own language.
    zh: "中文",
    en: "English",
  },
  loading: {
    loading: "正在載入字庫…",
    failed: "字庫載入失敗。請檢查網絡連線後重試。",
    reload: "重新載入",
  },
  fontFailure: {
    body: (tiers: string) =>
      `<strong>網頁字體載入失敗：</strong>${tiers}。受影響字形暫以佔位符顯示，不會以系統字體冒充小篆。`,
    retry: "重試載入字體",
  },
  header: {
    eyebrow: "確定性比對 · 逐字溯源 · 不生成字形",
    brandMain: "小篆",
    brandAccent: "圖譜",
    tagline:
      "把中文轉為歷史上確有傳世依據的小篆字形，每個字形都附上見證出處。建議輸入繁體中文；簡體輸入會先經 OpenCC 的詞組感知候選轉換。",
    statsAria: "資料集摘要",
    statIdentities: "小篆字頭",
    statReferents: "現代對應字",
    statUnicode: "篆書區塊 U+3D000–U+3FC3F",
  },
  input: {
    cardAria: "輸入文字",
    title: "輸入文字",
    hint: "建議輸入繁體中文。簡體輸入會先經 OpenCC 的詞組感知詞典轉換，並保留所有候選讀法。比對全程在瀏覽器內即時進行——不上傳、不使用語言模型、不臆造字形。",
    clear: "清除",
    placeholder: "輸入或貼上中文文字…",
    ariaLabel: "中文輸入文字",
    presetsAria: "示例文字",
    presetsLabel: "示例",
    presetHints: {
      qianziwen: "繁體輸入；讀法經詞組感知處理",
      ambiguity: "繁體輸入；一處讀法需要語境，另有三個未見於《說文》的缺字",
      "shuowen-xu": "繁體輸入；包含數個異體轉寫",
    },
  },
  result: {
    cardAria: "小篆輸出",
    title: "小篆字條",
    summaryEmpty: "字條會隨着輸入即時更新。",
    copyLink: "複製連結",
    copiedLink: "已複製連結 ✓",
    print: "列印／儲存 PDF",
    shareAria: "分享及匯出",
    summary: (glyphs: number, positions: number) =>
      `${glyphs} 個小篆字形，共 ${positions} 個字位。`,
    toggleTitle:
      "暫定字形為自動對齊或尚未審批的開元小篆描摹；未經核驗字形為漢典（zdic）補缺。關閉即可同時隱藏兩者。",
    toggleLabel: "顯示暫定及未經核驗字形",
    copySeal: "複製小篆文字",
    copyReading: "複製讀法",
    copied: "已複製 ✓",
    statusGroupAria: "解析狀態統計",
    tierGroupAria: "字形見證等級統計",
    stripEmpty: "在上方輸入中文，或選擇一則示例以查看小篆字條。",
    legendAria: "圖例",
    legendStatus: "狀態",
    legendTier: "字形見證",
    legendNote:
      "<strong>P</strong> 標示暫定的開元小篆字形，<strong>Z</strong> 標示未經核驗的漢典字形；<strong>!</strong> 標示讀法需要語境。即使字形屬暫定、未經核驗或從缺，字義對應仍可有傳世依據。",
  },
  about: {
    summary: "使用說明 · 等級、標記與授權",
    layers: {
      title: "三個獨立層次",
      body: "<strong>現代文字</strong>是你輸入的內容。<strong>歷史字頭</strong>是一個 Unicode 18.0 篆書碼位，以及它在 <code>SealSources.txt</code> 中的四個 <code>kSEAL_*Src</code> 見證。<strong>字形見證</strong>是該字頭的某一幅字形，另有自己的審核等級。字形不穩或從缺，絕不改變字頭本身。",
    },
    flags: {
      title: "各標記的含義",
      variant:
        "<strong>異體轉寫</strong>：歷史上的現代對應字本身是舊異體字形，須經 OpenCC 的 <code>SealVariants</code> 轉寫。",
      context:
        "<strong>需要語境</strong>：OpenCC 的繁體候選指向不同字頭，或預設候選未見傳世字形而另有候選可用。請查看替代讀法面板。",
      missing:
        "<strong>缺字</strong>：內建資料沒有對應的傳世字頭。《說文》之後才出現的字，如玻、璃，便不會收錄。",
    },
    tiers: {
      title: "字形審核等級",
      lxgw: "<strong>霞鶩篆書</strong>——所鎖定早期版本中的 165 個篆書區塊字形；優先採用的已審核字形。",
      reviewed: "<strong>開元小篆 · 已審批</strong>——人工審批的陳昌治本刻本掃描描摹。",
      provisional:
        "<strong>開元小篆 · 暫定</strong>——自動對齊或尚未審批的描摹。以 <strong>P</strong> 標記及虛線邊框顯示；可予隱藏。",
      zdic: (fills: number) =>
        `<strong>漢典小篆 · 未經核驗</strong>——${fills} 個補缺字形，取自漢典（zdic.net）書法 · 小篆層，經 <code>changweihua/hanzi-glyphs-svg</code> 鏡像。僅在沒有霞鶩篆書或開元小篆字形時加入；以 <strong>Z</strong> 標記及灰藍色點線邊框顯示。並非經審核的見證；CC0 1.0。由同一開關隱藏。`,
      none: "<strong>無字形</strong>——字頭見於 Unicode，但在所鎖定版本中，霞鶩篆書、開元小篆與漢典均無字形。",
    },
    data: {
      title: "資料與授權",
      body: (pin: string) =>
        `Unicode 18.0.0 <code>SealSources.txt</code>（Unicode 授權條款 v3）· OpenCC 小篆詞典，版本 <code>553a897</code>（Apache-2.0）· 霞鶩篆書（SIL OFL 1.1）· 開元小篆字體（SIL OFL 1.1；官方 OFL 全文加上游版權行）· 漢典小篆補缺字形經 <code>changweihua/hanzi-glyphs-svg</code>，版本 <code>${pin}</code>（CC0 1.0）。衍生字體僅作網頁 WOFF2 資源。不收錄任何人工智能生成字形，也不收錄「篆書風格」的近似字形。`,
      licenceLinks: {
        unicode: "Unicode 授權條款 v3",
        opencc: "OpenCC（Apache-2.0）",
        lxgw: "霞鶩篆書 OFL 1.1",
        kaiyuan: "開元小篆 OFL 1.1",
        zdic: "漢典小篆 CC0 1.0",
      },
    },
  },
  detail: {
    panelAria: "字頭詳情",
    eyebrow: "檢視面板",
    title: "字頭詳情",
    empty:
      "輸入中文以解析小篆字形，然後點選字條中的任一字形，查看其歷史字頭、文獻見證與替代讀法。",
    position: (index: number, total: number, isPhrase: boolean) =>
      `碼位 ${index} / ${total}${isPhrase ? " · 詞組匹配" : ""}`,
    charsAria: "輸入至轉寫",
    compatNote: (original: string, normalized: string) =>
      `相容表意文字 <strong>${original}</strong> 在比對前正規化為 <strong>${normalized}</strong>；原來輸入的字仍保留顯示。`,
    phraseNote: (phrase: string) =>
      `已先匹配詞組 <strong>${phrase}</strong>，再逐字比對，因此組內讀法一併解析。`,
    reasonTitle: {
      context: "為何需要語境",
      variant: "為何標示為異體",
      missing: "為何從缺",
    },
    resolutionPath: {
      title: "解析路徑",
      phraseSource: (phrase: string) => `OpenCC STPhrases 最長詞組匹配：「${phrase}」。`,
      charSource: "對應 OpenCC STCharacters 中的單字條目。",
      identitySource: "OpenCC STPhrases／STCharacters 均無條目；直接使用輸入字。",
      chainNote:
        "確定性鏈：STPhrases → STCharacters → SealVariants → 反向 SealCharacters（含 @reverse-prefer）。首個候選為預設；替代讀法絕不靜默合併。",
    },
    candidate: {
      default: "預設",
      alt: "替代",
      noAttested: "未見傳世字形",
      tags: {
        variant: "異體轉寫",
        unattested: "未見傳世字形",
        partial: "部分見傳世字形",
        attested: "已見傳世字形",
      },
    },
    identity: {
      singular: "歷史字頭",
      plural: "歷史字頭",
      witnessCodes:
        "見證代號：THX 藤花榭本 · CCZ 陳昌治本 · QJZ 祁寯藻本《繫傳》 · DYC 段玉裁《説文解字注》。",
      emptyWithAlternatives: (trad: string) =>
        `<strong>預設讀法「${trad}」沒有傳世的字頭對應。</strong> 預設候選未見傳世字形；下方替代讀法可以解析。`,
      emptyNoAlternatives: (trad: string) =>
        `<strong>預設讀法「${trad}」沒有傳世的字頭對應。</strong> 預設讀法與任何替代讀法都無法對應到小篆字頭，不臆造任何字形。`,
      tagPreferred: "此轉寫的首選",
      tagSibling: "亦可讀作此轉寫",
      tagResolved: "已解析字頭",
      variantReached: (
        trad: string,
        tradCode: string,
        transcription: string,
        transcriptionCode: string,
      ) =>
        `經異體轉寫取得：${trad}（${tradCode}）→ ${transcription}（${transcriptionCode}）。此歷史字頭的現代對應字本身是異體字形。`,
      modernReferent: "現代對應字",
      radical: (number: string, code: string) => `部首 ${number} · ${code}`,
      radicalMissing: "部首未記錄",
      glyphWitness: "字形見證",
      bundledData: "內建網頁字體資料",
      noAsset:
        "所鎖定來源（霞鶩篆書、開元小篆或漢典）均無字形。歷史字頭仍有傳世依據，只是欠缺字形。",
      lxgw: "<strong>霞鶩篆書</strong>（早期版本）涵蓋此碼位，提供優先採用的已審核字形。",
      editorialNote: (note: string) => `<strong>編者註。</strong> ${note}`,
    },
    ccz: {
      trace: "CCZ 描摹",
      record: "記錄",
      locator: "出處位置",
      metrics: "量度",
      locatorValue: (juan: string, page: number, side: string) =>
        `${juan} · 第 ${page} 頁，${side}`,
      metricsValue: (score: string, similarity: string) =>
        `對齊 ${score} · 相似度 ${similarity}`,
      commons: "Wikimedia Commons 上的 CCZ 掃描 ↗",
      status: {
        approved: "已審批",
        aligned: "已對齊",
        manual: "手動",
      },
      statusNote: {
        approved: "開元小篆資料集中經人工審批的描摹。",
        aligned: "自動對齊至陳昌治本掃描的描摹，未經人工審批。",
        manual: "人工錄入的描摹，但不在開元小篆的已審批清單內。",
        default: "開元小篆資料集所記錄的描摹。",
      },
      kinds: {
        headword: "字頭",
        recovered: "搜尋補回",
        inline: "行內",
        manual: "手動",
      },
      sides: {
        left: "左",
        right: "右",
      },
    },
    witnesses: {
      title: "文獻見證",
      source: "Unicode SealSources.txt",
    },
    alternatives: {
      title: "替代讀法",
      note: "此字位可經 OpenCC 其他繁體候選得到。此處僅供查閱，不用於主要字條。",
      tag: (chain: string) => `替代 · ${chain}`,
      sourceNote: (source: "phrase" | "char", trad: string, transcription?: string) =>
        `來自${source === "phrase" ? "詞組候選" : "單字候選"}「${trad}」${
          transcription ? `（轉寫為「${transcription}」）` : ""
        }。`,
    },
    zdic: {
      lead: (sourceId: string) =>
        `<strong>漢典小篆 · 未經核驗的補缺字形。</strong>取自漢典（zdic.net）書法 · 小篆層，經 <code>${sourceId}</code> 鏡像。僅因本碼位沒有霞鶩篆書或開元小篆字形而收錄；並非經審核的見證。`,
      source: "來源",
      sourceValue: (sourceId: string, imageId: string) =>
        `<code>${sourceId}</code> · 漢典圖像 <code>${imageId}</code>`,
      form: "字形類別",
      licence: "授權",
      licenceValue: "CC0 1.0 公眾領域貢獻宣告",
      licenceMuted: "（漢典書法作品；不暗示任何第三方權利）",
      captured: "擷取時間",
      sharedImage: "共用圖像",
      sharedIntro: "漢典為以下碼位索引同一幅圖像：",
      sharedTier: (label: string) => `（${label}）`,
      sharedSep: "；",
      svgSha: "SVG SHA-256",
      originalSha: "原始 SHA-256",
      pageLink: "漢典頁面 ↗",
      imageLink: "漢典圖像 ↗",
      mirrorLink: (pin: string) => `鏡像 SVG @ ${pin} ↗`,
      footnote:
        "所謂「原始」是漢典圖像在鏡像移除近白色浮水印元素之前的版本；SVG 雜湊則是清理後轉入內建 <code>Seal Atlas Zdic</code> 字體的檔案。",
      forms: {
        buci: "部次 · 《說文》小篆",
        guwen: "古文 · 《說文》古文",
        zhouwen: "籀文 · 《說文》籀文",
      },
    },
  },
  strip: {
    groupAria: "小篆輸出",
    passthroughTitle: "原文照錄",
    readingAria: "字條所用讀法",
    readingLabel: "讀法",
    missingPlaceholder: "缺",
    noAttestedTitle: "無傳世小篆字形",
    unattestedDefaultTitle: "預設讀法未見傳世字形；請看替代讀法",
    phraseTitle: (phrase: string) => `詞組：${phrase}`,
    srJoin: "，",
    srNoPrimary: "，無主要字形",
  },
  glyph: {
    noAssetAria: (code: string) => `${code}：無字形`,
    noAssetTitle: "字頭有傳世依據，但所鎖定版本沒有內建字形",
    noAssetSr: "無字形",
    placeholderNoAsset: "□",
    hiddenZdicAria: (code: string) => `${code}：未經核驗的漢典字形已隱藏`,
    hiddenProvAria: (code: string) => `${code}：暫定字形已隱藏`,
    hiddenZdicTitle:
      "未經核驗的漢典字形已隱藏（開啟「顯示暫定及未經核驗字形」即可查看）",
    hiddenProvTitle: "暫定字形已隱藏（開啟「顯示暫定及未經核驗字形」即可查看）",
    hiddenZdicSr: "未經核驗的漢典字形已隱藏",
    hiddenProvSr: "暫定字形已隱藏",
    fontFailedAria: (code: string, tier: string) => `${code}：${tier}字體載入失敗`,
    fontFailedTitle: "網頁字體載入失敗；不以系統字體冒充小篆字形",
    fontFailedSr: "字體載入失敗",
    labelAria: (code: string, tier: string) => `${code}（${tier}）`,
    labelTitle: (code: string, tier: string) => `${code} · ${tier}`,
  },
  a11y: {
    skipToContent: "跳至主要內容",
    resultStatus: "小篆解析結果已更新",
  },
  footer: {
    body: "<strong>小篆圖譜</strong>是一個開源參考工具。每一項對應都是查自所鎖定的 Unicode 18.0.0 <code>SealSources.txt</code> 與 OpenCC 小篆詞典（版本 <code>553a897</code>）；每一個字形都是內建字體見證、掃描描摹，或明確標示為未經核驗的漢典補缺字形。此處沒有任何內容由人工智能生成。",
    caveat: (note: string) =>
      `有傳世依據，並不保證書法品質，也不代表屬於正篆。${note}`,
    links: {
      unicode: "Unicode SealSources.txt",
      opencc: "OpenCC",
      kaiyuan: "開元小篆字體",
      lxgw: "霞鶩篆書",
      zdic: "hanzi-glyphs-svg（漢典小篆，CC0）",
      uax: "UAX #60",
    },
  },
};

type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Widen<R>
    : T extends object
      ? { [K in keyof T]: Widen<T[K]> }
      : T;

type UiCopy = Widen<typeof zhCopy>;

const enCopy: UiCopy = {
  document: {
    title: "Seal Script Atlas — Small Seal character atlas",
    description:
      "Seal Script Atlas: deterministically convert Traditional Chinese (or Simplified Chinese via OpenCC phrase-aware conversion) into historically attested Small Seal characters, with Unicode witnesses, glyph provenance, and explicit uncertainty flags.",
  },
  language: {
    groupLabel: "Interface language",
    zh: "中文",
    en: "English",
  },
  loading: {
    loading: "Loading the character data…",
    failed: "Could not load the character data. Check your connection and try again.",
    reload: "Reload",
  },
  fontFailure: {
    body: (tiers: string) =>
      `<strong>Webfont failed to load:</strong> ${tiers}. Affected glyphs are shown as placeholders rather than faked with a system font.`,
    retry: "Retry loading fonts",
  },
  header: {
    eyebrow: "Deterministic · source-linked · no generated glyphs",
    brandMain: "Seal Script",
    brandAccent: "Atlas",
    tagline:
      "Turn Chinese into historically attested Small Seal characters, with the witness behind every form. Traditional Chinese input is recommended; Simplified input is converted with OpenCC’s phrase-aware candidates first.",
    statsAria: "Dataset summary",
    statIdentities: "Seal identities",
    statReferents: "modern referents",
    statUnicode: "Seal block U+3D000–U+3FC3F",
  },
  input: {
    cardAria: "Input text",
    title: "Input text",
    hint: "Traditional Chinese recommended. Simplified input is first converted with OpenCC’s phrase-aware dictionaries, keeping every candidate. Lookup runs live in your browser — no upload, no language model, no invented forms.",
    clear: "Clear",
    placeholder: "Type or paste Chinese text…",
    ariaLabel: "Chinese input text",
    presetsAria: "Example texts",
    presetsLabel: "Examples",
    presetHints: {
      qianziwen: "Traditional input, phrase-aware readings",
      ambiguity:
        "Traditional input with one context-needed reading and three unattested characters",
      "shuowen-xu": "Traditional input with several variant transcriptions",
    },
  },
  result: {
    cardAria: "Seal output",
    title: "Seal strip",
    summaryEmpty: "The strip updates as you type.",
    copyLink: "Copy link",
    copiedLink: "Link copied ✓",
    print: "Print / save PDF",
    shareAria: "Share and export",
    summary: (glyphs: number, positions: number) =>
      `${glyphs} seal glyph${glyphs === 1 ? "" : "s"} for ${positions} character position${
        positions === 1 ? "" : "s"
      }.`,
    toggleTitle:
      "Provisional glyphs are auto-aligned or not-yet-approved Kaiyuan traces; unverified glyphs are Zdic gap fills. Turn off to hide both.",
    toggleLabel: "Show provisional & unverified",
    copySeal: "Copy seal text",
    copyReading: "Copy reading",
    copied: "Copied ✓",
    statusGroupAria: "Resolution status counts",
    tierGroupAria: "Glyph witness tier counts",
    stripEmpty: "Type Chinese text above, or choose an example to see the Seal strip.",
    legendAria: "Legend",
    legendStatus: "Status",
    legendTier: "Glyph witness",
    legendNote:
      "<strong>P</strong> marks a provisional Kaiyuan glyph, <strong>Z</strong> an unverified Zdic glyph; <strong>!</strong> marks a reading that needs context. A mapping can be attested while its glyph is provisional, unverified or absent.",
  },
  about: {
    summary: "How to read this atlas · tiers, flags, and licences",
    layers: {
      title: "Three separate layers",
      body: "<strong>Modern text</strong> is what you type. <strong>Historical identity</strong> is a Unicode 18.0 Seal code point with its four <code>kSEAL_*Src</code> witnesses in <code>SealSources.txt</code>. <strong>Glyph witness</strong> is one drawing of that identity, with its own review tier. A shaky or missing drawing never changes the identity.",
    },
    flags: {
      title: "What the flags mean",
      variant:
        "<strong>Variant reading</strong>: OpenCC’s <code>SealVariants</code> transcription is needed because the historical modern referent is an old variant form.",
      context:
        "<strong>Context needed</strong>: OpenCC’s Traditional candidates lead to different identities, or the default candidate is unattested while alternatives exist. Check the alternatives panel.",
      missing:
        "<strong>Missing</strong>: no attested identity exists in the bundled data. Post-Shuowen characters such as 玻 or 璃 are simply absent.",
    },
    tiers: {
      title: "Glyph review tiers",
      lxgw: "<strong>LXGW Seal</strong> — 165 Seal-block glyphs in the pinned early release; preferred reviewed glyph.",
      reviewed:
        "<strong>Kaiyuan · approved</strong> — manually approved scan traces of the Chen Changzhi woodblock edition.",
      provisional:
        "<strong>Kaiyuan · provisional</strong> — auto-aligned or not-yet-approved traces. Shown with a <strong>P</strong> badge and a dashed edge; can be hidden.",
      zdic: (fills: number) =>
        `<strong>Zdic seal script · unverified</strong> — ${fills} gap fills from the Zdic (zdic.net) calligraphy · small seal layer, mirrored by <code>changweihua/hanzi-glyphs-svg</code>. Added only where no LXGW or Kaiyuan glyph exists; shown with a <strong>Z</strong> badge and a dotted slate edge. Not a reviewed witness; CC0 1.0. Hidden by the same toggle.`,
      none: "<strong>No glyph asset</strong> — identity attested in Unicode, but no bundled drawing in LXGW, Kaiyuan or Zdic at the pinned commits.",
    },
    data: {
      title: "Data & licences",
      body: (pin: string) =>
        `Unicode 18.0.0 <code>SealSources.txt</code> (Unicode License v3) · OpenCC Seal dictionaries at commit <code>553a897</code> (Apache-2.0) · LXGW Seal (SIL OFL 1.1) · Kaiyuan Small Seal Font (SIL OFL 1.1, official OFL text with upstream copyright line) · Zdic seal-script gap fills via <code>changweihua/hanzi-glyphs-svg</code> at commit <code>${pin}</code> (CC0 1.0). Derived fonts are web-only WOFF2 assets. No AI-generated glyphs and no “seal-style” approximations are included.`,
      licenceLinks: {
        unicode: "Unicode License v3",
        opencc: "OpenCC Apache-2.0",
        lxgw: "LXGW Seal OFL 1.1",
        kaiyuan: "Kaiyuan OFL 1.1",
        zdic: "Zdic CC0 1.0",
      },
    },
  },
  detail: {
    panelAria: "Character detail",
    eyebrow: "Inspector",
    title: "Character detail",
    empty:
      "Enter Chinese text to resolve Seal characters, then select any glyph in the strip to inspect its historical identity, witnesses, and alternatives.",
    position: (index: number, total: number, isPhrase: boolean) =>
      `Code point ${index} / ${total}${isPhrase ? " · phrase match" : ""}`,
    charsAria: "Input to transcription",
    compatNote: (original: string, normalized: string) =>
      `Compatibility ideograph <strong>${original}</strong> is normalized to <strong>${normalized}</strong> for lookup; the original character stays in the display.`,
    phraseNote: (phrase: string) =>
      `Phrase <strong>${phrase}</strong> was matched before single-character lookup, so its readings are resolved together.`,
    reasonTitle: {
      context: "Why this needs context",
      variant: "Why this is flagged",
      missing: "Why this is missing",
    },
    resolutionPath: {
      title: "Resolution path",
      phraseSource: (phrase: string) => `Longest phrase match in OpenCC STPhrases: “${phrase}”.`,
      charSource: "Matched character entry in OpenCC STCharacters.",
      identitySource: "No OpenCC STPhrases/STCharacters entry; the input character is used directly.",
      chainNote:
        "Deterministic chain: STPhrases → STCharacters → SealVariants → reverse SealCharacters (with @reverse-prefer). The first candidate is the default; alternatives are never merged silently.",
    },
    candidate: {
      default: "DEFAULT",
      alt: "ALT",
      noAttested: "no attested form",
      tags: {
        variant: "variant transcription",
        unattested: "unattested",
        partial: "partly attested",
        attested: "attested",
      },
    },
    identity: {
      singular: "Historical identity",
      plural: "Historical identities",
      witnessCodes:
        "Witness codes: THX Tenghuaxie edition · CCZ Chen Changzhi edition · QJZ Qi Junzao Xiaoxu Ben edition · DYC Duan Yucai, Shuowen Jiezi Zhu.",
      emptyWithAlternatives: (trad: string) =>
        `<strong>No attested identity for the default reading “${trad}”.</strong> The default candidate is unattested; alternative readings below do resolve.`,
      emptyNoAlternatives: (trad: string) =>
        `<strong>No attested identity for the default reading “${trad}”.</strong> Neither the default reading nor any alternative resolves to a Seal identity. No form is invented.`,
      tagPreferred: "Preferred for this transcription",
      tagSibling: "Also read as this transcription",
      tagResolved: "Resolved identity",
      variantReached: (
        trad: string,
        tradCode: string,
        transcription: string,
        transcriptionCode: string,
      ) =>
        `Reached through a variant transcription: ${trad} (${tradCode}) → ${transcription} (${transcriptionCode}). The historical identity’s modern referent is a variant form.`,
      modernReferent: "Modern referent",
      radical: (number: string, code: string) => `Radical ${number} · ${code}`,
      radicalMissing: "Radical not recorded",
      glyphWitness: "Glyph witness",
      bundledData: "bundled webfont data",
      noAsset:
        "No glyph asset at the pinned sources (LXGW, Kaiyuan, or Zdic). The historical identity is still attested; only its drawing is missing.",
      lxgw: "<strong>LXGW Seal</strong> (early release) covers this code point and supplies the preferred reviewed glyph.",
      editorialNote: (note: string) => `<strong>Editorial note.</strong> ${note}`,
    },
    ccz: {
      trace: "CCZ trace",
      record: "Record",
      locator: "Locator",
      metrics: "Metrics",
      locatorValue: (juan: string, page: number, side: string) =>
        `${juan} · p. ${page}, ${side}`,
      metricsValue: (score: string, similarity: string) =>
        `alignment ${score} · similarity ${similarity}`,
      commons: "CCZ scan on Wikimedia Commons ↗",
      status: {
        approved: "approved",
        aligned: "aligned",
        manual: "manual",
      },
      statusNote: {
        approved: "Manually approved trace in the Kaiyuan dataset.",
        aligned: "Automatically aligned trace to the CCZ scan; not manually approved.",
        manual: "Manually entered trace, but not in Kaiyuan’s approved list.",
        default: "Trace recorded in the Kaiyuan dataset.",
      },
      kinds: {
        headword: "headword",
        recovered: "recovered",
        inline: "inline",
        manual: "manual",
      },
      sides: {
        left: "left",
        right: "right",
      },
    },
    witnesses: {
      title: "Source witnesses",
      source: "Unicode SealSources.txt",
    },
    alternatives: {
      title: "Alternative readings",
      note: "Other OpenCC Traditional candidates for this position. They are listed for inspection and are not used for the primary strip.",
      tag: (chain: string) => `Alternative · ${chain}`,
      sourceNote: (source: "phrase" | "char", trad: string, transcription?: string) =>
        `From ${source === "phrase" ? "the phrase candidate" : "the character candidate"} “${trad}”${
          transcription ? ` (transcribed as “${transcription}”)` : ""
        }.`,
    },
    zdic: {
      lead: (sourceId: string) =>
        `<strong>Zdic seal script · unverified gap fill.</strong> From the calligraphy · small seal layer of Zdic (zdic.net) via the <code>${sourceId}</code> mirror. Bundled only because no LXGW or Kaiyuan glyph exists for this code point; it is not a reviewed witness.`,
      source: "Source",
      sourceValue: (sourceId: string, imageId: string) =>
        `<code>${sourceId}</code> · Zdic image <code>${imageId}</code>`,
      form: "Form",
      licence: "Licence",
      licenceValue: "CC0 1.0 Public Domain Dedication",
      licenceMuted: "(Zdic calligraphy works; third-party rights are not implied)",
      captured: "Captured",
      sharedImage: "Shared image",
      sharedIntro: "Zdic indexes the same image for ",
      sharedTier: (label: string) => `(${label})`,
      sharedSep: "; ",
      svgSha: "SVG sha256",
      originalSha: "Original sha256",
      pageLink: "Zdic page ↗",
      imageLink: "Zdic image ↗",
      mirrorLink: (pin: string) => `Mirror SVG @ ${pin} ↗`,
      footnote:
        "“Original” is the Zdic image before the mirror removed near-white watermark elements; the SVG hash is the cleaned file converted into the bundled <code>Seal Atlas Zdic</code> font.",
      forms: {
        buci: "Buci · regular Shuowen seal form",
        guwen: "Guwen · Shuowen ancient form",
        zhouwen: "Zhouwen · Shuowen Zhou script form",
      },
    },
  },
  strip: {
    groupAria: "Small Seal output",
    passthroughTitle: "Passed through unchanged",
    readingAria: "Reading used for the strip",
    readingLabel: "Reading",
    missingPlaceholder: "∅",
    noAttestedTitle: "no attested Seal form",
    unattestedDefaultTitle: "default reading unattested; see alternatives",
    phraseTitle: (phrase: string) => `phrase: ${phrase}`,
    srJoin: ", ",
    srNoPrimary: ", no primary glyph",
  },
  glyph: {
    noAssetAria: (code: string) => `${code}: no glyph asset`,
    noAssetTitle: "Attested identity, but no bundled glyph asset at the pinned commits",
    noAssetSr: "No glyph asset",
    placeholderNoAsset: "□",
    hiddenZdicAria: (code: string) => `${code}: unverified Zdic glyph hidden`,
    hiddenProvAria: (code: string) => `${code}: provisional glyph hidden`,
    hiddenZdicTitle:
      "Unverified Zdic glyph hidden (toggle “Show provisional & unverified” to view)",
    hiddenProvTitle:
      "Provisional glyph hidden (toggle “Show provisional & unverified” to view)",
    hiddenZdicSr: "Unverified Zdic glyph hidden",
    hiddenProvSr: "Provisional glyph hidden",
    fontFailedAria: (code: string, tier: string) => `${code}: ${tier} webfont failed to load`,
    fontFailedTitle: "Webfont failed to load; no system-font substitute is shown",
    fontFailedSr: "Webfont failed to load",
    labelAria: (code: string, tier: string) => `${code} (${tier})`,
    labelTitle: (code: string, tier: string) => `${code} · ${tier}`,
  },
  a11y: {
    skipToContent: "Skip to main content",
    resultStatus: "Seal resolution updated",
  },
  footer: {
    body: "<strong>Seal Script Atlas</strong> is an open-source reference tool. Every mapping is a lookup in pinned Unicode 18.0.0 <code>SealSources.txt</code> and OpenCC’s Seal dictionaries (commit <code>553a897</code>); every glyph is a bundled font witness, scan trace, or explicitly flagged unverified Zdic gap fill. Nothing here is generated by AI.",
    caveat: (note: string) =>
      `Attestation is not a guarantee of calligraphic quality or of orthodox seal-script (zhengzhuan) status. ${note}`,
    links: {
      unicode: "Unicode SealSources.txt",
      opencc: "OpenCC",
      kaiyuan: "Kaiyuan Small Seal Font",
      lxgw: "LXGW Seal",
      zdic: "hanzi-glyphs-svg (Zdic seal script, CC0)",
      uax: "UAX #60",
    },
  },
};

const UI_COPY: Record<Lang, UiCopy> = { zh: zhCopy, en: enCopy };

export function getCopy(lang: Lang): UiCopy {
  return UI_COPY[lang];
}

export function localizePresetHint(presetId: string, lang: Lang): string {
  const hints = UI_COPY[lang].input.presetHints as Record<string, string>;
  return hints[presetId] ?? "";
}

/* -------------------------------------------------------------------------- */
/* Engine reason rendering                                                    */
/* -------------------------------------------------------------------------- */

function formatVariantPairZh(pair: VariantPair): string {
  return `${pair.trad}（${charCodeLabel(pair.trad)}）→ ${pair.transcription}（${charCodeLabel(
    pair.transcription,
  )}）`;
}

function formatVariantPairEn(pair: VariantPair): string {
  return `${pair.trad} (${charCodeLabel(pair.trad)}) → ${pair.transcription} (${charCodeLabel(
    pair.transcription,
  )})`;
}

export function formatReasonDetail(detail: ReasonDetail, lang: Lang): string {
  if (lang === "zh") {
    switch (detail.code) {
      case "missing":
        return `Unicode 18.0 SealSources／OpenCC 中沒有「${detail.text}」的傳世小篆字形。`;
      case "unattestedDefault":
        return `預設讀法「${detail.trad}」沒有傳世小篆字形，但另有 ${detail.alternativeCount} 個替代讀法可以解析。`;
      case "partlyAttested":
        return `預設讀法「${detail.trad}」只有部分字位有傳世字形。`;
      case "variantReliance":
        return `預設讀法須經異體轉寫：${detail.pairs
          .map(formatVariantPairZh)
          .join("、")}。`;
      case "readingsDisagree":
        return `各候選讀法不一致：${detail.readings
          .map((reading) => {
            const codes = reading.identityCps.map(codePointLabel);
            return `${reading.trad} → ${codes.length > 0 ? codes.join(" ") : "未見傳世字形"}`;
          })
          .join("；")}。`;
      case "variantMapped":
        return `經異體轉寫對應：${detail.pairs
          .map(formatVariantPairZh)
          .join("、")} → ${detail.identityCps.map(codePointLabel).join(" ")}。`;
    }
  }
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
        .map(formatVariantPairEn)
        .join(", ")}.`;
    case "readingsDisagree":
      return `Readings disagree: ${detail.readings
        .map((reading) => {
          const codes = reading.identityCps.map(codePointLabel);
          return `${reading.trad} → ${codes.length > 0 ? codes.join(" ") : "unattested"}`;
        })
        .join("; ")}.`;
    case "variantMapped":
      return `Mapped through a variant transcription: ${detail.pairs
        .map(formatVariantPairEn)
        .join(", ")} → ${detail.identityCps.map(codePointLabel).join(" ")}.`;
  }
}

/**
 * Render a token's explanation in the active language. English uses the
 * pre-rendered `reasons` array so existing strings stay byte-identical;
 * Chinese renders the same structured `reasonDetails`.
 */
export function formatTokenReasons(token: ResolvedToken, lang: Lang): string[] {
  if (lang === "en") return token.reasons;
  return token.reasonDetails.map((detail) => formatReasonDetail(detail, "zh"));
}

export function reasonTitleFor(status: TokenStatus, lang: Lang): string {
  const titles = UI_COPY[lang].detail.reasonTitle;
  if (status === "context") return titles.context;
  if (status === "variant") return titles.variant;
  if (status === "missing") return titles.missing;
  return "";
}

/* -------------------------------------------------------------------------- */
/* Data-origin presentation helpers                                           */
/* -------------------------------------------------------------------------- */

const EN_3D06D_NOTE =
  "OpenCC maps U+3D06D (說文 玉) to 玉; kSEAL_MCJK says 王, which collides with U+3D068.";
const ZH_3D06D_NOTE =
  "OpenCC 把 U+3D06D（《說文》玉）對應為「玉」；kSEAL_MCJK 記作「王」，與 U+3D068 衝突。";

export function localizeEditorialNote(note: string, lang: Lang): string {
  if (!note) return note;
  if (note === EN_3D06D_NOTE || (note.includes("U+3D06D") && note.includes("kSEAL_MCJK"))) {
    return lang === "zh" ? ZH_3D06D_NOTE : EN_3D06D_NOTE;
  }
  return note;
}

export function localizeZdicModification(value: string, lang: Lang): string {
  const match = /^removed (\d+) near-white (?:汉典 |漢典 )?watermark element\(s\)$/.exec(value);
  if (!match) return value;
  const count = Number(match[1]);
  if (lang === "zh") {
    return `移除 ${count} 個近白色的漢典浮水印元素`;
  }
  return `removed ${count} near-white Zdic watermark element${count === 1 ? "" : "s"}`;
}

export function cczStatusLabel(status: string, lang: Lang): string {
  const labels = UI_COPY[lang].detail.ccz.status as Record<string, string>;
  return labels[status] ?? status;
}

export function cczStatusNote(status: string, lang: Lang): string {
  const notes = UI_COPY[lang].detail.ccz.statusNote as Record<string, string>;
  return notes[status] ?? notes.default;
}

export function cczKindLabel(kind: string, lang: Lang): string {
  const labels = UI_COPY[lang].detail.ccz.kinds as Record<string, string>;
  return labels[kind] ?? kind;
}

export function cczSideLabel(side: string, lang: Lang): string {
  const labels = UI_COPY[lang].detail.ccz.sides as Record<string, string>;
  return labels[side] ?? side;
}

const JUAN_NUMERALS: Record<string, number> = {
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
  十: 10,
  十一: 11,
  十二: 12,
  十三: 13,
  十四: 14,
};

/** `卷一上` → `juan 1, upper` in English; Chinese keeps the source locator. */
export function cczJuanLabel(juan: string, lang: Lang): string {
  if (lang === "zh") return juan;
  const match = /^卷([一二三四五六七八九十]+)([上下])$/.exec(juan);
  if (!match) return juan;
  const number = JUAN_NUMERALS[match[1]];
  if (!number) return juan;
  return `juan ${number}, ${match[2] === "上" ? "upper" : "lower"}`;
}

export function localizeZdicForm(form: ZdicForm, lang: Lang): string {
  return UI_COPY[lang].detail.zdic.forms[form];
}

export function localizeZdicBook(book: string, lang: Lang): string {
  if (lang === "zh") return book;
  if (book === "說文古文") return "Shuowen · ancient form";
  const match = /^說文‧(.+)部$/.exec(book);
  if (match) return `Shuowen · ${match[1]} radical`;
  return book;
}
