import {
  HUANG,
  OUT,
  clickTile,
  eq as libEq,
  ok as libOk,
  selectPreset,
  toggleProvisional,
} from "./e2e-lib.mjs";

const ZH_UI_LABELS = [
  "直接對應",
  "異體轉寫",
  "需要語境",
  "缺字",
  "原文保留",
  "無字形",
  "中文",
  "English",
  "小篆圖譜",
  "小篆字條",
  "輸入文字",
  "示例",
  "清除",
  "複製小篆文字",
  "複製讀法",
  "顯示暫定及未經核驗字形",
  "檢視面板",
  "字頭詳情",
  "解析路徑",
  "歷史字頭",
  "替代讀法",
  "為何需要語境",
  "為何標示為異體",
  "為何從缺",
  "使用說明",
  "字形見證",
  "字形類別",
  "擷取時間",
  "共用圖像",
  "字形審核等級",
  "資料與授權",
  "已審批",
  "已對齊",
  "出處位置",
  "量度",
  "文獻見證",
  "現代對應字",
  "內建網頁字體資料",
  "來源",
  "授權",
  "記錄",
  "介面語言",
  "三個獨立層次",
  "各標記的含義",
  "開元小篆 · 已審批",
  "開元小篆 · 暫定",
  "漢典小篆 · 未經核驗",
  "霞鶩篆書",
];

const ENGLISH_UI_LEAKS = [
  "Direct match",
  "Variant reading",
  "Context needed",
  "Missing",
  "No glyph asset",
  "Unwritten",
  "Input text",
  "Seal strip",
  "Show provisional & unverified",
  "Copy seal text",
  "Copy reading",
  "How to read this atlas",
  "Character detail",
  "Inspector",
  "Resolution path",
  "Historical identity",
  "Alternative readings",
  "Source witnesses",
  "Modern referent",
  "Glyph witness",
  "Glyph review tiers",
  "Data & licences",
  "Interface language",
  "Examples",
  "Clear",
  "Why this needs context",
  "Why this is missing",
  "Seal Script Atlas",
  "Seal identities",
  "modern referents",
  "Small Seal character atlas",
  "Traditional Chinese recommended",
];

export async function runZh(page, report) {
  const ok = (name, pass, detail = "") => libOk(report, name, pass, detail);
  const eq = (name, actual, expected) => libEq(report, name, actual, expected);
  const initial = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const text = (sel) => clean(document.querySelector(sel)?.textContent);
    const attr = (sel, name) => document.querySelector(sel)?.getAttribute(name) ?? null;
    const buttons = [...document.querySelectorAll(".result-actions button")].map((b) => ({
      text: clean(b.textContent),
      width: b.getBoundingClientRect().width,
    }));
    return {
      htmlLang: document.documentElement.lang,
      title: document.title,
      metaDesc: document.querySelector('meta[name="description"]')?.getAttribute("content"),
      appLang: document.querySelector(".app")?.getAttribute("data-lang"),
      eyebrow: text(".site-header .eyebrow"),
      brand: text(".site-header h1"),
      tagline: text(".site-header .tagline"),
      statsAria: attr(".header-stats", "aria-label"),
      stats: [...document.querySelectorAll(".header-stat")].map((e) => ({
        value: clean(e.querySelector("strong")?.textContent),
        label: clean(e.querySelector("span")?.textContent),
      })),
      langGroupLabel: attr(".lang-toggle", "aria-label"),
      langGroupRole: attr(".lang-toggle", "role"),
      activeLang: attr(".lang-toggle", "data-active-lang"),
      langButtons: [...document.querySelectorAll(".lang-toggle__btn")].map((b) => ({
        lang: b.getAttribute("data-lang"),
        text: clean(b.textContent),
        pressed: b.getAttribute("aria-pressed"),
        active: b.classList.contains("is-active"),
      })),
      inputAria: attr(".input-card", "aria-label"),
      inputTitle: text(".input-card .card__title"),
      inputHint: text(".input-card .card__hint"),
      clearText: text(".input-card .btn--ghost"),
      textareaValue: document.querySelector("textarea")?.value,
      textareaPlaceholder: attr("textarea", "placeholder"),
      textareaAria: attr("textarea", "aria-label"),
      presetsAria: attr(".preset-row", "aria-label"),
      presetsLabel: text(".preset-row__label"),
      presets: [...document.querySelectorAll(".preset")].map((b) => ({
        text: clean(b.textContent),
        title: b.getAttribute("title"),
        active: b.classList.contains("is-active"),
      })),
      resultAria: attr(".result-card", "aria-label"),
      resultTitle: text(".result-card .result-head .card__title"),
      summary: text(".result-card .result-head .card__hint"),
      toggleLabel: text(".switch__label"),
      toggleTitle: attr(".switch", "title"),
      actionButtons: buttons,
      statusGroupAria: attr(".summary-group", "aria-label"),
      tierGroupAria: attr(".summary-group:nth-child(2)", "aria-label"),
      chips: [...document.querySelectorAll(".summary-row .count-chip")].map((c) => clean(c.textContent)),
      tiles: [...document.querySelectorAll(".strip-tile")].map((b) => {
        const glyph = b.querySelector(".seal-glyph");
        return {
          label: clean(b.querySelector(".strip-tile__reading")?.textContent),
          cls: b.className,
          pressed: b.getAttribute("aria-pressed"),
          title: b.getAttribute("title"),
          sr: clean(b.querySelector(":scope > .sr-only")?.textContent),
          placeholder: b.querySelector(".strip-placeholder")?.textContent ?? null,
          glyphClass: glyph?.className ?? null,
          glyphTitle: glyph?.getAttribute("title") ?? null,
          glyphAria: glyph?.getAttribute("aria-label") ?? null,
          provBadge: b.querySelector(".tile-badge--prov")?.textContent ?? null,
          zdicBadge: b.querySelector(".tile-badge--zdic")?.textContent ?? null,
          contextBadge: b.querySelector(".tile-badge--context")?.textContent ?? null,
        };
      }),
      breaks: document.querySelectorAll(".strip-break").length,
      passthrough: [...document.querySelectorAll(".strip-passthrough")].map((s) => s.textContent),
      readingAria: attr(".strip-reading", "aria-label"),
      readingLabel: text(".strip-reading__label"),
      reading: document.querySelector(".strip-reading__text")?.textContent,
      legendAria: attr(".legend", "aria-label"),
      legendTitles: [...document.querySelectorAll(".legend__title")].map((e) => clean(e.textContent)),
      legendItems: [...document.querySelectorAll(".legend__item")].map((e) => clean(e.textContent)),
      legendNote: text(".legend__note"),
      aboutSummary: text(".about-card summary"),
      aboutOpen: document.querySelector(".about-card")?.hasAttribute("open") ?? false,
      footerText: text(".site-footer"),
      footerLinks: [...document.querySelectorAll(".site-footer__links a")].map((a) => clean(a.textContent)),
      detailAria: attr(".detail-panel", "aria-label"),
      detailEyebrow: text(".detail-panel__title .eyebrow"),
      detailTitle: text(".detail-panel__title h2"),
      fonts: [...document.fonts].map((f) => ({ family: f.family, status: f.status })),
      overflow: { doc: document.documentElement.scrollWidth, win: window.innerWidth },
      bodyText: document.body.innerText,
    };
  });

  eq("zh: default title", initial.title, "小篆圖譜 — 傳世小篆查字工具");
  eq("zh: html lang is zh-Hant", initial.htmlLang, "zh-Hant");
  ok(
    "zh: meta description is Chinese",
    /^小篆圖譜：/.test(initial.metaDesc || "") && /OpenCC/.test(initial.metaDesc || ""),
    initial.metaDesc,
  );
  eq("zh: app data-lang is zh", initial.appLang, "zh");
  eq("zh: header eyebrow is localized", initial.eyebrow, "確定性比對 · 逐字溯源 · 不生成字形");
  eq("zh: header brand is 小篆圖譜", initial.brand, "小篆圖譜");
  ok(
    "zh: tagline recommends Traditional input and mentions OpenCC",
    /建議輸入繁體中文/.test(initial.tagline || "") &&
      /OpenCC/.test(initial.tagline || "") &&
      /詞組感知/.test(initial.tagline || ""),
    initial.tagline,
  );
  eq("zh: stats aria is localized", initial.statsAria, "資料集摘要");
  eq(
    "zh: header stats are localized with localized numerals",
    initial.stats,
    [
      { value: "11,328", label: "小篆字頭" },
      { value: "11,231", label: "現代對應字" },
      { value: "Unicode 18.0.0", label: "篆書區塊 U+3D000–U+3FC3F" },
    ],
  );
  eq("zh: language group role", initial.langGroupRole, "group");
  eq("zh: language group aria-label", initial.langGroupLabel, "介面語言");
  eq("zh: active language attribute", initial.activeLang, "zh");
  eq(
    "zh: toggle always shows native labels 中文 / English with 中文 active",
    initial.langButtons,
    [
      { lang: "zh", text: "中文", pressed: "true", active: true },
      { lang: "en", text: "English", pressed: "false", active: false },
    ],
  );
  eq("zh: input card aria", initial.inputAria, "輸入文字");
  eq("zh: input title", initial.inputTitle, "輸入文字");
  ok(
    "zh: input hint recommends Traditional Chinese and explains OpenCC candidates",
    /建議輸入繁體中文/.test(initial.inputHint || "") &&
      /OpenCC/.test(initial.inputHint || "") &&
      /詞組感知/.test(initial.inputHint || "") &&
      /保留所有候選讀法/.test(initial.inputHint || "") &&
      /不上傳/.test(initial.inputHint || ""),
    initial.inputHint,
  );
  eq("zh: clear button", initial.clearText, "清除");
  eq(
    "zh: default textarea uses Traditional 千字文",
    initial.textareaValue,
    "天地玄黃，宇宙洪荒。\n日月盈昃，辰宿列張。\n寒來暑往，秋收冬藏。\n閏餘成歲，律呂調陽。",
  );
  eq("zh: textarea placeholder", initial.textareaPlaceholder, "輸入或貼上中文文字…");
  eq("zh: textarea aria-label", initial.textareaAria, "中文輸入文字");
  eq("zh: preset row aria-label", initial.presetsAria, "示例文字");
  eq("zh: preset row label", initial.presetsLabel, "示例");
  eq(
    "zh: three Traditional presets with localized titles",
    initial.presets.map((p) => [p.text, p.title]),
    [
      ["千字文 · 開篇", "繁體輸入；讀法經詞組感知處理"],
      ["歧義與缺字", "繁體輸入；一處讀法需要語境，另有三個未見於《說文》的缺字"],
      ["說文解字 · 序", "繁體輸入；包含數個異體轉寫"],
    ],
  );
  ok("zh: default preset button is active", initial.presets[0]?.active === true, JSON.stringify(initial.presets[0]));
  eq("zh: result card aria", initial.resultAria, "小篆輸出");
  eq("zh: result title", initial.resultTitle, "小篆字條");
  eq("zh: summary line", initial.summary, "32 個小篆字形，共 32 個字位。");
  eq("zh: toggle label", initial.toggleLabel, "顯示暫定及未經核驗字形");
  ok(
    "zh: toggle tooltip explains provisional and unverified tiers",
    /暫定字形/.test(initial.toggleTitle || "") &&
      /未經核驗字形/.test(initial.toggleTitle || "") &&
      /開元小篆/.test(initial.toggleTitle || "") &&
      /漢典/.test(initial.toggleTitle || ""),
    initial.toggleTitle,
  );
  eq(
    "zh: action button labels",
    initial.actionButtons.map((b) => b.text),
    ["複製小篆文字", "複製讀法", "複製連結", "列印／儲存 PDF"],
  );
  eq("zh: status group aria", initial.statusGroupAria, "解析狀態統計");
  eq("zh: tier group aria", initial.tierGroupAria, "字形見證等級統計");
  ok(
    "zh: status chips show 直接對應 23 and 異體轉寫 9 only",
    initial.chips.some((c) => c.includes("直接對應") && c.includes("23")) &&
      initial.chips.some((c) => c.includes("異體轉寫") && c.includes("9")) &&
      !initial.chips.some((c) => c.includes("需要語境") || c.includes("缺字")),
    JSON.stringify(initial.chips),
  );
  ok(
    "zh: tier chips show 霞鶩 12, 已審批 5, 暫定 15 only",
    initial.chips.some((c) => c.includes("霞鶩") && c.includes("12")) &&
      initial.chips.some((c) => c.includes("已審批") && c.includes("5")) &&
      initial.chips.some((c) => c.includes("暫定") && c.includes("15")) &&
      !initial.chips.some((c) => c.includes("漢典") || c.includes("無字形")),
    JSON.stringify(initial.chips),
  );
  eq("zh: default preset tile count", initial.tiles.length, 32);
  eq("zh: default preset newline breaks", initial.breaks, 3);
  eq("zh: punctuation passthrough", initial.passthrough.join(""), "，。，。，。，。");
  eq("zh: reading aria-label", initial.readingAria, "字條所用讀法");
  eq("zh: reading label", initial.readingLabel, "讀法");
  ok("zh: reading starts 天地玄黃，宇宙洪𮎰。", initial.reading.startsWith("天地玄黃，宇宙洪𮎰。"), initial.reading.slice(0, 20));
  eq("zh: reading line count", initial.reading.split("\n").length, 4);
  const selected = initial.tiles.find((t) => t.pressed === "true");
  ok(
    "zh: selected default tile is the variant 荒→𮎰",
    selected?.label === "荒→𮎰" && /strip-tile--variant/.test(selected.cls),
    JSON.stringify(selected),
  );
  ok(
    "zh: default tile title uses localized status and tier",
    initial.tiles[0]?.title === "天 → 天 · 直接對應 · U+3D003 · 霞鶩篆書" &&
      initial.tiles[2]?.title === "玄 → 玄 · 直接對應 · U+3DB5D · 開元小篆 · 暫定",
    JSON.stringify(initial.tiles.slice(0, 3).map((t) => t.title)),
  );
  ok(
    "zh: default tile screen-reader text is localized",
    initial.tiles[0]?.sr === "直接對應，U+3D003，霞鶩篆書",
    initial.tiles[0]?.sr,
  );
  ok(
    "zh: glyph aria/title are localized",
    initial.tiles[0]?.glyphAria === "U+3D003（霞鶩篆書）" &&
      initial.tiles[0]?.glyphTitle === "U+3D003 · 霞鶩篆書",
    JSON.stringify([initial.tiles[0]?.glyphAria, initial.tiles[0]?.glyphTitle]),
  );
  const zhLoadedFamilies = new Set(
    initial.fonts.filter((f) => f.status === "loaded").map((f) => f.family),
  );
  ok(
    "zh: three reviewed/provisional webfont families loaded on default preset",
    ["Seal Atlas LXGW", "Seal Atlas Reviewed", "Seal Atlas Provisional"].every((f) =>
      zhLoadedFamilies.has(f),
    ),
    JSON.stringify([...zhLoadedFamilies]),
  );
  ok(
    "zh: zdic webfont is not loaded until a zdic glyph is shown",
    !zhLoadedFamilies.has("Seal Atlas Zdic"),
    JSON.stringify([...zhLoadedFamilies]),
  );
  ok("zh: no horizontal overflow desktop", initial.overflow.doc <= initial.overflow.win, JSON.stringify(initial.overflow));
  eq("zh: legend aria", initial.legendAria, "圖例");
  eq("zh: legend titles", initial.legendTitles, ["狀態", "字形見證"]);
  eq(
    "zh: legend status and tier items",
    initial.legendItems,
    ["直接對應", "異體轉寫", "需要語境", "缺字", "霞鶩篆書", "開元小篆 · 已審批", "開元小篆 · 暫定", "漢典小篆 · 未經核驗", "無字形"],
  );
  ok(
    "zh: legend note localized",
    /P 標示暫定的開元小篆字形/.test(initial.legendNote || "") &&
      /Z 標示未經核驗的漢典字形/.test(initial.legendNote || "") &&
      /字義對應仍可有傳世依據/.test(initial.legendNote || ""),
    initial.legendNote,
  );
  eq("zh: about summary", initial.aboutSummary, "使用說明 · 等級、標記與授權");
  ok("zh: about card is collapsed by default", initial.aboutOpen === false);
  eq("zh: detail panel aria", initial.detailAria, "字頭詳情");
  eq("zh: detail eyebrow", initial.detailEyebrow, "檢視面板");
  eq("zh: detail heading", initial.detailTitle, "字頭詳情");
  const leakedEnglish = ENGLISH_UI_LEAKS.filter((label) => initial.bodyText.includes(label));
  ok("zh: no English UI labels leak into the Chinese interface", leakedEnglish.length === 0, JSON.stringify(leakedEnglish));
  ok(
    "zh: footer is localized and links are localized",
    /小篆圖譜是一個開源參考工具/.test(initial.footerText || "") &&
      /有傳世依據，並不保證書法品質/.test(initial.footerText || "") &&
      initial.footerLinks.includes("開元小篆字體") &&
      initial.footerLinks.includes("霞鶩篆書") &&
      initial.footerLinks.includes("hanzi-glyphs-svg（漢典小篆，CC0）"),
    JSON.stringify({ links: initial.footerLinks, text: initial.footerText?.slice(0, 160) }),
  );

  // Inspector for the default selected cell (荒, variant via 𮎰)
  const defaultDetail = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const text = (sel) => clean(document.querySelector(sel)?.textContent);
    const dds = [...document.querySelectorAll(".detail-panel .provenance-list > div")].map((d) => ({
      dt: clean(d.querySelector("dt")?.textContent),
      dd: clean(d.querySelector("dd")?.textContent),
      ddClass: d.querySelector("dd")?.className ?? "",
      statusClass: d.querySelector(".ccz-status")?.className ?? "",
    }));
    const witnesses = [...document.querySelectorAll(".witness")].map((w) => ({
      text: clean(w.textContent),
      title: w.getAttribute("title"),
    }));
    const card = document.querySelector(".detail-panel .identity-card");
    return {
      heroClass: document.querySelector(".detail-hero")?.className,
      heroChips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => clean(e.textContent)),
      heroGlyphText: document.querySelector(".detail-hero__glyph .seal-glyph")?.textContent ?? null,
      heroGlyphClass: document.querySelector(".detail-hero__glyph .seal-glyph")?.className ?? null,
      heroGlyphFont: (() => {
        const el = document.querySelector(".detail-hero__glyph .seal-glyph");
        return el ? getComputedStyle(el).fontFamily : null;
      })(),
      position: text(".detail-position"),
      chars: [...document.querySelectorAll(".detail-chars__step")].map((e) => clean(e.textContent)),
      statusDescription: text(".detail-status-description"),
      reasonTitle: text(".reason-box__title"),
      reasons: [...document.querySelectorAll(".reason-box li")].map((e) => clean(e.textContent)),
      notes: [...document.querySelectorAll(".panel-section .section-note")].map((e) => clean(e.textContent)),
      candidates: [...document.querySelectorAll(".candidate")].map((c) => ({
        cls: c.className,
        rank: clean(c.querySelector(".candidate__rank")?.textContent),
        head: clean(c.querySelector(".candidate__head")?.textContent),
        codes: clean(c.querySelector(".candidate__codes")?.textContent),
        tags: [...c.querySelectorAll(".mini-tag")].map((t) => clean(t.textContent)),
      })),
      sectionTitles: [...document.querySelectorAll(".panel-section .section-title")].map((e) => clean(e.textContent)),
      cardClass: card?.className ?? null,
      tag: clean(card?.querySelector(".identity-tag")?.textContent),
      codeCp: clean(card?.querySelector(".identity-code__cp")?.textContent),
      modern: clean(card?.querySelector(".identity-modern")?.textContent),
      radical: clean(card?.querySelector(".identity-radical")?.textContent),
      tierChip: clean(card?.querySelector(".tier-chip")?.textContent),
      tierChipClass: card?.querySelector(".tier-chip")?.className ?? null,
      tierDescription: clean(card?.querySelector(".tier-description")?.textContent),
      extraNote: clean(card?.querySelector(".identity-extra")?.textContent),
      subheads: [...(card?.querySelectorAll(".identity-subhead") ?? [])].map((e) => clean(e.textContent)),
      dts: dds.map((d) => d.dt),
      dds,
      commonsLink: clean(card?.querySelector(".text-link")?.textContent),
      witnesses,
      footnote: text(".detail-footnote"),
      editorialNote: clean(card?.querySelector(".identity-note")?.textContent),
    };
  });
  ok("zh: default detail is variant status", /detail-hero--variant/.test(defaultDetail.heroClass || ""), defaultDetail.heroClass);
  eq("zh: default detail hero chips", defaultDetail.heroChips, ["異體轉寫", "U+3D272"]);
  ok(
    "zh: default detail hero renders reviewed glyph",
    Boolean(defaultDetail.heroGlyphText) &&
      /seal-glyph--reviewed/.test(defaultDetail.heroGlyphClass || "") &&
      /Seal Atlas Reviewed/.test(defaultDetail.heroGlyphFont || ""),
    JSON.stringify([defaultDetail.heroGlyphClass, defaultDetail.heroGlyphFont]),
  );
  eq("zh: default detail position", defaultDetail.position, "碼位 9 / 43");
  eq("zh: default detail variant reason title", defaultDetail.reasonTitle, "為何標示為異體");
  eq(
    "zh: default detail variant reason is localized",
    defaultDetail.reasons,
    ["經異體轉寫對應：荒（U+8352）→ 𮎰（U+2E3B0） → U+3D272。"],
  );
  eq(
    "zh: default detail status description is localized",
    defaultDetail.statusDescription,
    "預設讀法經 OpenCC 的異體轉寫對應；歷史上的現代對應字本身是舊異體字形。",
  );
  ok(
    "zh: default detail resolution path notes are localized",
    defaultDetail.notes.some((n) => n === "OpenCC STPhrases／STCharacters 均無條目；直接使用輸入字。") &&
      defaultDetail.notes.some((n) =>
        /確定性鏈：STPhrases → STCharacters → SealVariants → 反向 SealCharacters（含 @reverse-prefer）。首個候選為預設；替代讀法絕不靜默合併。/.test(n),
      ),
    JSON.stringify(defaultDetail.notes),
  );
  ok(
    "zh: default candidate row is localized variant",
    /candidate--default/.test(defaultDetail.candidates[0]?.cls || "") &&
      defaultDetail.candidates[0]?.rank === "預設" &&
      defaultDetail.candidates[0]?.head === "預設荒→𮎰" &&
      defaultDetail.candidates[0]?.codes === "荒 U+8352 → 𮎰 U+2E3B0 → U+3D272" &&
      defaultDetail.candidates[0]?.tags.join(",") === "異體轉寫",
    JSON.stringify(defaultDetail.candidates),
  );
  ok(
    "zh: default detail identity headings are localized",
    defaultDetail.sectionTitles.includes("解析路徑") &&
      defaultDetail.sectionTitles.includes("歷史字頭1") &&
      defaultDetail.notes.some((n) => n.startsWith("見證代號：THX 藤花榭本")),
    JSON.stringify({ titles: defaultDetail.sectionTitles, notes: defaultDetail.notes }),
  );
  ok(
    "zh: default identity card metadata is localized",
    defaultDetail.tag === "已解析字頭" &&
      defaultDetail.codeCp === "U+3D272" &&
      defaultDetail.modern === "現代對應字 𮎰" &&
      defaultDetail.radical === "部首 12 · U+3D128" &&
      defaultDetail.tierChip === "開元小篆 · 已審批" &&
      /tier-chip--reviewed/.test(defaultDetail.tierChipClass || "") &&
      defaultDetail.tierDescription === "開元小篆字體中經人工審批的掃描描摹，取自陳昌治本刻本。SIL OFL 1.1。" &&
      defaultDetail.extraNote === "經異體轉寫取得：荒（U+8352）→ 𮎰（U+2E3B0）。此歷史字頭的現代對應字本身是異體字形。",
    JSON.stringify(defaultDetail),
  );
  ok(
    "zh: default identity card subheads are localized",
    defaultDetail.subheads.includes("字形見證 內建網頁字體資料") &&
      defaultDetail.subheads.includes("文獻見證 Unicode SealSources.txt"),
    JSON.stringify(defaultDetail.subheads),
  );
  ok(
    "zh: default CCZ provenance labels are localized",
    defaultDetail.dts.join("|") === "CCZ 描摹|記錄|出處位置|量度",
    JSON.stringify(defaultDetail.dts),
  );
  eq(
    "zh: default CCZ provenance values are localized",
    defaultDetail.dds.map((d) => d.dd),
    [
      "已審批 開元小篆資料集中經人工審批的描摹。",
      "C-00611 · 字頭",
      "卷一下 · 第 49 頁，右",
      "對齊 0.999 · 相似度 0.651",
    ],
  );
  ok(
    "zh: default CCZ status class and Commons link",
    /ccz-status--approved/.test(defaultDetail.dds[0]?.statusClass || "") &&
      defaultDetail.commonsLink === "Wikimedia Commons 上的 CCZ 掃描 ↗",
    JSON.stringify([defaultDetail.dds[0], defaultDetail.commonsLink]),
  );
  ok(
    "zh: default witness tooltips are localized",
    defaultDetail.witnesses.length === 4 &&
      defaultDetail.witnesses[0]?.text === "THXTH-00593" &&
      defaultDetail.witnesses[0]?.title === "藤花榭本《説文解字》：規範性來源見證；用於全部已編碼的小篆字頭。" &&
      defaultDetail.witnesses[1]?.title === "陳昌治單行本《説文解字》：規範性來源見證；內建的掃描描摹字形出自此本。",
    JSON.stringify(defaultDetail.witnesses),
  );
  await page.screenshot({ path: OUT + "zh-default-top.png", fullPage: false });
  await page.screenshot({ path: OUT + "zh-default-full.png", fullPage: true });

  // --- Chinese provisional toggle -------------------------------------------
  const beforeToggle = await page.evaluate(() => ({
    badges: document.querySelectorAll(".strip-tile .tile-badge--prov").length,
    glyphs: document.querySelectorAll(".strip-tile .seal-glyph--provisional").length,
    zdicBadges: document.querySelectorAll(".strip-tile .tile-badge--zdic").length,
    zdicGlyphs: document.querySelectorAll(".strip-tile .seal-glyph--zdic").length,
  }));
  ok(
    "zh: provisional tiles carry P badges and dashed classes",
    beforeToggle.badges > 0 && beforeToggle.badges === beforeToggle.glyphs,
    JSON.stringify(beforeToggle),
  );
  ok(
    "zh: default preset has no zdic tiles",
    beforeToggle.zdicBadges === 0 && beforeToggle.zdicGlyphs === 0,
    JSON.stringify(beforeToggle),
  );
  await toggleProvisional(page);
  const afterToggleOff = await page.evaluate(() => {
    const hidden = [...document.querySelectorAll(".strip-tile .seal-glyph--hidden")];
    const first = hidden[0];
    return {
      badges: document.querySelectorAll(".strip-tile .tile-badge--prov").length,
      hidden: document.querySelectorAll(".strip-tile .seal-glyph--hidden-provisional").length,
      hiddenZ: document.querySelectorAll(".strip-tile .seal-glyph--hidden-zdic").length,
      provisionalGlyphs: document.querySelectorAll(".strip-tile .seal-glyph--provisional").length,
      tiles: document.querySelectorAll(".strip-tile").length,
      allP: hidden.every((g) => g.querySelector(".seal-glyph__placeholder")?.textContent === "P"),
      firstAria: first?.getAttribute("aria-label") ?? null,
      firstTitle: first?.getAttribute("title") ?? null,
      firstSr: first?.querySelector(".sr-only")?.textContent ?? null,
    };
  });
  ok(
    "zh: hiding provisional glyphs swaps them for P placeholders with localized labels",
    afterToggleOff.badges === 0 &&
      afterToggleOff.hidden === beforeToggle.badges &&
      afterToggleOff.hiddenZ === 0 &&
      afterToggleOff.provisionalGlyphs === 0 &&
      afterToggleOff.tiles === 32 &&
      afterToggleOff.allP &&
      /：暫定字形已隱藏$/.test(afterToggleOff.firstAria || "") &&
      afterToggleOff.firstTitle === "暫定字形已隱藏（開啟「顯示暫定及未經核驗字形」即可查看）" &&
      afterToggleOff.firstSr === "暫定字形已隱藏",
    JSON.stringify(afterToggleOff),
  );
  await toggleProvisional(page);
  const afterToggleOn = await page.evaluate(() => document.querySelectorAll(".strip-tile .tile-badge--prov").length);
  eq("zh: provisional glyphs return when toggled back", afterToggleOn, beforeToggle.badges);

  // --- Chinese ambiguity preset + 漢典 tier ----------------------------------
  await selectPreset(page, 1);
  const ambiguity = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    return {
      tiles: [...document.querySelectorAll(".strip-tile")].map((b) => {
        const glyph = b.querySelector(".seal-glyph");
        return {
          label: clean(b.querySelector(".strip-tile__reading")?.textContent),
          cls: b.className,
          title: b.getAttribute("title"),
          sr: clean(b.querySelector(":scope > .sr-only")?.textContent),
          placeholder: b.querySelector(".strip-placeholder")?.textContent ?? null,
          glyph: glyph?.textContent ?? null,
          glyphClass: glyph?.className ?? null,
          glyphFont: glyph ? getComputedStyle(glyph).fontFamily : null,
          glyphAria: glyph?.getAttribute("aria-label") ?? null,
          glyphTitle: glyph?.getAttribute("title") ?? null,
          badgeZ: b.querySelector(".tile-badge--zdic")?.textContent ?? null,
          badgeContext: b.querySelector(".tile-badge--context")?.textContent ?? null,
        };
      }),
      chips: [...document.querySelectorAll(".summary-row .count-chip")].map((c) => clean(c.textContent)),
      summary: clean(document.querySelector(".result-card .result-head .card__hint")?.textContent),
      reading: document.querySelector(".strip-reading__text")?.textContent,
      fonts: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
    };
  });
  eq(
    "zh: ambiguity preset reading labels",
    ambiguity.tiles.map((t) => t.label),
    ["皇", "后", "在", "後", "宮", "梳", "頭", "髮", "乾", "杯", "玻", "璃", "碎", "了"],
  );
  eq(
    "zh: ambiguity preset statuses",
    ambiguity.tiles.map((t) => t.cls.split(" ").find((c) => c.startsWith("strip-tile--") && !c.startsWith("strip-tile--tier") && !["strip-tile--no-primary", "strip-tile--variant-only", "strip-tile--provisional", "strip-tile--zdic"].includes(c))),
    ["direct", "direct", "direct", "direct", "direct", "direct", "direct", "direct", "direct", "missing", "missing", "missing", "direct", "context"].map(
      (s) => `strip-tile--${s}`,
    ),
  );
  eq("zh: ambiguity summary line", ambiguity.summary, "11 個小篆字形，共 14 個字位。");
  ok(
    "zh: ambiguity summary chips show localized counts",
    ambiguity.chips.some((c) => c.includes("直接對應") && c.includes("10")) &&
      ambiguity.chips.some((c) => c.includes("需要語境") && c.includes("1")) &&
      ambiguity.chips.some((c) => c.includes("缺字") && c.includes("3")) &&
      ambiguity.chips.some((c) => c.includes("已審批") && c.includes("1")) &&
      ambiguity.chips.some((c) => c.includes("暫定") && c.includes("9")) &&
      ambiguity.chips.some((c) => c.includes("漢典") && c.includes("1")) &&
      !ambiguity.chips.some((c) => c.includes("無字形") || c.includes("異體轉寫")),
    JSON.stringify(ambiguity.chips),
  );
  eq(
    "zh: missing tiles show 缺 placeholders",
    ambiguity.tiles.filter((t) => t.placeholder === "缺").length,
    3,
  );
  ok(
    "zh: 杯 tile is missing with a 缺 placeholder, localized title and sr",
    ambiguity.tiles[9].placeholder === "缺" &&
      ambiguity.tiles[9].glyph === null &&
      /strip-tile--missing/.test(ambiguity.tiles[9].cls) &&
      ambiguity.tiles[9].title === "杯 → 杯 · 缺字 · 無傳世小篆字形" &&
      ambiguity.tiles[9].sr === "缺字，無主要字形",
    JSON.stringify(ambiguity.tiles[9]),
  );
  ok(
    "zh: 了 tile is context with a primary glyph, ! badge and localized title",
    ambiguity.tiles[13].label === "了" &&
      /strip-tile--context/.test(ambiguity.tiles[13].cls) &&
      ambiguity.tiles[13].glyph !== null &&
      ambiguity.tiles[13].badgeContext === "!" &&
      ambiguity.tiles[13].title === "了 → 了 · 需要語境 · U+3FBC4 · 開元小篆 · 暫定",
    JSON.stringify(ambiguity.tiles[13]),
  );
  ok(
    "zh: ambiguity preset loads the 漢典 webfont",
    ambiguity.fonts.includes("Seal Atlas Zdic"),
    JSON.stringify(ambiguity.fonts),
  );
  const huangTile = ambiguity.tiles[0];
  ok(
    "zh: 皇 is the only zdic tile with Z badge, dotted slate class and localized labels",
    huangTile.label === "皇" &&
      /strip-tile--zdic/.test(huangTile.cls) &&
      /strip-tile--tier-zdic/.test(huangTile.cls) &&
      huangTile.badgeZ === "Z" &&
      ambiguity.tiles.filter((t) => /strip-tile--tier-zdic/.test(t.cls)).length === 1 &&
      /Seal Atlas Zdic/.test(huangTile.glyphFont || "") &&
      huangTile.title === "皇 → 皇 · 直接對應 · U+3D06C · 漢典小篆 · 未經核驗 · 詞組：皇后" &&
      huangTile.glyphAria === "U+3D06C（漢典小篆 · 未經核驗）" &&
      huangTile.glyphTitle === "U+3D06C · 漢典小篆 · 未經核驗",
    JSON.stringify(huangTile),
  );
  ok(
    "zh: 皇 renders its U+3D06C seal glyph from the zdic font",
    huangTile.glyph === HUANG,
    String(huangTile.glyph?.codePointAt(0)?.toString(16)),
  );

  // Chinese inspector for 皇: localized zdic provenance, no CCZ record.
  await clickTile(page, ".strip-tile", 0);
  const huang = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const text = (sel) => clean(document.querySelector(sel)?.textContent);
    const dds = [...document.querySelectorAll(".detail-panel .provenance-list > div")].map((d) => [
      clean(d.querySelector("dt")?.textContent),
      clean(d.querySelector("dd")?.textContent),
    ]);
    const heroGlyph = document.querySelector(".detail-hero__glyph .seal-glyph");
    return {
      heroClass: document.querySelector(".detail-hero")?.className,
      chips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => clean(e.textContent)),
      heroGlyphClass: heroGlyph?.className,
      heroGlyphFont: heroGlyph ? getComputedStyle(heroGlyph).fontFamily : null,
      heroGlyphText: heroGlyph?.textContent,
      position: text(".detail-position"),
      footnote: text(".detail-footnote"),
      statusDescription: text(".detail-status-description"),
      cardClass: document.querySelector(".identity-card")?.className,
      tierChip: text(".identity-card .tier-chip"),
      tierChipClass: clean(document.querySelector(".identity-card .tier-chip")?.className),
      provenanceLine: text(".identity-card .provenance-box .provenance-line"),
      dds,
      links: [...document.querySelectorAll(".zdic-links a")].map((a) => ({
        text: clean(a.textContent),
        href: a.getAttribute("href"),
      })),
      zdicFootnote: text(".zdic-footnote"),
      cczStatusCount: document.querySelectorAll(".detail-panel .ccz-status").length,
      cczLinks: document.querySelectorAll(".detail-panel .identity-card .provenance-box > a.text-link").length,
      candidateCards: document.querySelectorAll(".candidate").length,
      detailText: document.querySelector(".detail-panel")?.innerText ?? "",
    };
  });
  ok(
    "zh: 皇 hero shows 直接對應 + U+3D06C rendered from the zdic font",
    /detail-hero--direct/.test(huang.heroClass || "") &&
      huang.chips.join("|") === "直接對應|U+3D06C" &&
      huang.heroGlyphText === HUANG &&
      /seal-glyph--zdic/.test(huang.heroGlyphClass || "") &&
      /Seal Atlas Zdic/.test(huang.heroGlyphFont || ""),
    JSON.stringify({ hero: huang.heroClass, chips: huang.chips, cls: huang.heroGlyphClass, font: huang.heroGlyphFont }),
  );
  eq("zh: 皇 detail position includes phrase match", huang.position, "碼位 1 / 17 · 詞組匹配");
  eq(
    "zh: 皇 phrase footnote is localized",
    huang.footnote,
    "已先匹配詞組 皇后，再逐字比對，因此組內讀法一併解析。",
  );
  eq(
    "zh: 皇 direct status description is localized",
    huang.statusDescription,
    "預設讀法直接對應到有傳世依據的小篆字頭。",
  );
  ok(
    "zh: 皇 identity card is labelled 漢典小篆 · 未經核驗 with zdic styling",
    /identity-card--tier-zdic/.test(huang.cardClass || "") &&
      /tier-chip--zdic/.test(huang.tierChipClass || "") &&
      huang.tierChip === "漢典小篆 · 未經核驗",
    JSON.stringify({ card: huang.cardClass, chip: huang.tierChip, chipClass: huang.tierChipClass }),
  );
  ok(
    "zh: 皇 provenance box introduces the unverified gap fill in Chinese",
    /漢典小篆 · 未經核驗的補缺字形。/.test(huang.provenanceLine || "") &&
      /changweihua\/hanzi-glyphs-svg/.test(huang.provenanceLine || "") &&
      /並非經審核的見證/.test(huang.provenanceLine || ""),
    huang.provenanceLine,
  );
  ok(
    "zh: 皇 carries no CCZ provenance record",
    huang.cczStatusCount === 0 &&
      huang.cczLinks === 0 &&
      !huang.dds.some(([dt]) => /^(Status|Sequence|Page|Side|Kind|Juan|Score|Similarity|CCZ 描摹|記錄|出處位置|量度)$/i.test(dt || "")),
    JSON.stringify({ dts: huang.dds.map(([dt]) => dt), ccz: huang.cczStatusCount, links: huang.cczLinks }),
  );
  const huangDd = Object.fromEntries(huang.dds);
  ok(
    "zh: 皇 zdic provenance labels are localized",
    huang.dds.map(([dt]) => dt).join("|") === "來源|字形類別|授權|擷取時間|共用圖像|SVG SHA-256|原始 SHA-256",
    JSON.stringify(huang.dds.map(([dt]) => dt)),
  );
  ok(
    "zh: 皇 provenance: mirrored source/image, 部次 form, 說文‧王部, CC0 licence, capture + localized watermark note",
    /changweihua\/hanzi-glyphs-svg/.test(huangDd["來源"] || "") &&
      /漢典圖像 27_7687/.test(huangDd["來源"] || "") &&
      /部次 · 《說文》小篆/.test(huangDd["字形類別"] || "") &&
      /說文‧王部/.test(huangDd["字形類別"] || "") &&
      /CC0 1\.0 公眾領域貢獻宣告/.test(huangDd["授權"] || "") &&
      /漢典書法作品；不暗示任何第三方權利/.test(huangDd["授權"] || "") &&
      /2026-10-22T17:15:13Z/.test(huangDd["擷取時間"] || "") &&
      /移除 1 個近白色的漢典浮水印元素/.test(huangDd["擷取時間"] || ""),
    JSON.stringify(huangDd),
  );
  ok(
    "zh: 皇 shared image lists 𦤃 U+3D06B with its reviewed tier in Chinese",
    /漢典為以下碼位索引同一幅圖像/.test(huangDd["共用圖像"] || "") &&
      /𦤃/.test(huangDd["共用圖像"] || "") &&
      /U\+3D06B/.test(huangDd["共用圖像"] || "") &&
      /開元小篆 · 已審批/.test(huangDd["共用圖像"] || ""),
    huangDd["共用圖像"],
  );
  ok(
    "zh: 皇 provenance shows both SHA-256 hashes",
    huangDd["SVG SHA-256"] === "1a93608f66ff915c22c0bc8280e0a03ddb46b685794966504bb6ed6694105663" &&
      huangDd["原始 SHA-256"] === "e1a01cbdb8ea6dcdccfef79b545095fc8fd42515c6ccfd73215fe2ea5cb8cccf",
    JSON.stringify([huangDd["SVG SHA-256"], huangDd["原始 SHA-256"]]),
  );
  ok(
    "zh: 皇 provenance links are localized with unchanged targets",
    huang.links.length === 3 &&
      huang.links[0].text === "漢典頁面 ↗" &&
      huang.links[0].href === "https://www.zdic.net/hans/%E7%9A%87/xiaozhuan" &&
      huang.links[1].text === "漢典圖像 ↗" &&
      huang.links[1].href === "https://img.zdic.net/zy/xiaozhuan/27_7687.svg" &&
      huang.links[2].text === "鏡像 SVG @ 0760adb ↗" &&
      huang.links[2].href === "https://github.com/changweihua/hanzi-glyphs-svg/blob/0760adbb5ec94dca127dcffbdafcc94321e026dd/glyphs/seal/3D06C.svg",
    JSON.stringify(huang.links),
  );
  ok(
    "zh: 皇 zdic footnote is localized and keeps the Seal Atlas Zdic font name",
    /所謂「原始」是漢典圖像在鏡像移除近白色浮水印元素之前的版本/.test(huang.zdicFootnote || "") &&
      /Seal Atlas Zdic/.test(huang.zdicFootnote || ""),
    huang.zdicFootnote,
  );
  await page.locator(".detail-panel").screenshot({ path: OUT + "zh-detail-huang.png" });

  // Toggle off on 皇: zdic and provisional glyphs become Z/P placeholders, provenance stays.
  await toggleProvisional(page);
  const zdicHidden = await page.evaluate(() => {
    const tileGlyph = document.querySelector(".strip-tile .seal-glyph");
    const hero = document.querySelector(".detail-hero__glyph .seal-glyph");
    const card = document.querySelector(".identity-card__glyph .seal-glyph");
    const hiddenZ = [...document.querySelectorAll(".seal-glyph--hidden-zdic")];
    const hiddenP = [...document.querySelectorAll(".seal-glyph--hidden-provisional")];
    return {
      tileGlyphCls: tileGlyph?.className,
      tilePlaceholder: tileGlyph?.querySelector(".seal-glyph__placeholder")?.textContent ?? null,
      tileGlyphText: tileGlyph?.textContent ?? null,
      tileZBadge: document.querySelectorAll(".strip-tile .tile-badge--zdic").length,
      heroCls: hero?.className,
      heroPlaceholder: hero?.querySelector(".seal-glyph__placeholder")?.textContent ?? null,
      cardCls: card?.className,
      cardPlaceholder: card?.querySelector(".seal-glyph__placeholder")?.textContent ?? null,
      hiddenZCount: hiddenZ.length,
      hiddenPCount: hiddenP.length,
      firstZAria: hiddenZ[0]?.getAttribute("aria-label") ?? null,
      firstZTitle: hiddenZ[0]?.getAttribute("title") ?? null,
      firstZSr: hiddenZ[0]?.querySelector(".sr-only")?.textContent ?? null,
      firstPAria: hiddenP[0]?.getAttribute("aria-label") ?? null,
      firstPTitle: hiddenP[0]?.getAttribute("title") ?? null,
      visibleProv: document.querySelectorAll(".strip-tile .seal-glyph--provisional").length,
      visibleZ: document.querySelectorAll(".strip-tile .seal-glyph--zdic").length,
      heroChips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => e.textContent.replace(/\s+/g, " ").trim()),
      provenanceStill: /27_7687/.test(document.querySelector(".identity-card .provenance-box")?.textContent || ""),
    };
  });
  ok(
    "zh: toggle off swaps the 皇 tile for a Z placeholder with localized hidden labels",
    /seal-glyph--hidden-zdic/.test(zdicHidden.tileGlyphCls || "") &&
      zdicHidden.tilePlaceholder === "Z" &&
      zdicHidden.tileGlyphText.startsWith("Z") &&
      zdicHidden.tileZBadge === 0 &&
      zdicHidden.hiddenZCount >= 3 &&
      zdicHidden.firstZAria === "U+3D06C：未經核驗的漢典字形已隱藏" &&
      zdicHidden.firstZTitle === "未經核驗的漢典字形已隱藏（開啟「顯示暫定及未經核驗字形」即可查看）" &&
      zdicHidden.firstZSr === "未經核驗的漢典字形已隱藏",
    JSON.stringify(zdicHidden),
  );
  ok(
    "zh: toggle off hides 皇 in hero and identity card with Z placeholders, keeping mapping and provenance",
    /seal-glyph--hidden-zdic/.test(zdicHidden.heroCls || "") &&
      /seal-glyph--hidden-zdic/.test(zdicHidden.cardCls || "") &&
      zdicHidden.heroPlaceholder === "Z" &&
      zdicHidden.cardPlaceholder === "Z" &&
      zdicHidden.heroChips.join("|") === "直接對應|U+3D06C" &&
      zdicHidden.provenanceStill,
    JSON.stringify(zdicHidden),
  );
  ok(
    "zh: toggle off hides provisional Kaiyuan tiles with localized P labels too",
    zdicHidden.hiddenPCount > 0 &&
      zdicHidden.visibleProv === 0 &&
      zdicHidden.visibleZ === 0 &&
      /：暫定字形已隱藏$/.test(zdicHidden.firstPAria || "") &&
      zdicHidden.firstPTitle === "暫定字形已隱藏（開啟「顯示暫定及未經核驗字形」即可查看）",
    JSON.stringify({ hiddenP: zdicHidden.hiddenPCount, visibleProv: zdicHidden.visibleProv, visibleZ: zdicHidden.visibleZ, aria: zdicHidden.firstPAria, title: zdicHidden.firstPTitle }),
  );
  await page.locator(".detail-panel").screenshot({ path: OUT + "zh-detail-huang-hidden.png" });

  await toggleProvisional(page);
  const zdicBack = await page.evaluate(() => {
    const tileGlyph = document.querySelector(".strip-tile .seal-glyph");
    return {
      tileGlyphCls: tileGlyph?.className,
      tileGlyphText: tileGlyph?.textContent ?? null,
      tileZBadge: document.querySelectorAll(".strip-tile .tile-badge--zdic").length,
      heroCls: document.querySelector(".detail-hero__glyph .seal-glyph")?.className,
      heroText: document.querySelector(".detail-hero__glyph .seal-glyph")?.textContent ?? null,
    };
  });
  ok(
    "zh: toggle on restores the 皇 zdic glyph, hero and Z badge",
    /seal-glyph--zdic/.test(zdicBack.tileGlyphCls || "") &&
      zdicBack.tileGlyphText === HUANG &&
      zdicBack.tileZBadge === 1 &&
      /seal-glyph--zdic/.test(zdicBack.heroCls || "") &&
      zdicBack.heroText === HUANG,
    JSON.stringify(zdicBack),
  );
}
