import {
  HUANG,
  OUT,
  clickTile,
  eq as libEq,
  localStorageValue,
  ok as libOk,
  selectPreset,
  switchLang,
  toggleProvisional,
} from "./e2e-lib.mjs";

const ZH_UI_ONLY = [
  "直接對應",
  "異體轉寫",
  "需要語境",
  "缺字",
  "原文保留",
  "無字形",
  "小篆圖譜",
  "小篆字條",
  "輸入文字",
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
  "介面語言",
  "三個獨立層次",
  "各標記的含義",
  "開元小篆 · 已審批",
  "開元小篆 · 暫定",
  "漢典小篆 · 未經核驗",
  "霞鶩篆書",
];

export async function runEn(page, report) {
  const ok = (name, pass, detail = "") => libOk(report, name, pass, detail);
  const eq = (name, actual, expected) => libEq(report, name, actual, expected);

  await switchLang(page, "en");
  await selectPreset(page, 0);
  eq("en: switching language persists en in localStorage", await localStorageValue(page), "en");

  const initial = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const text = (sel) => clean(document.querySelector(sel)?.textContent);
    const attr = (sel, name) => document.querySelector(sel)?.getAttribute(name) ?? null;
    const chromeSelectors = [
      ".site-header",
      ".input-card .card__head",
      ".result-card",
      ".detail-panel",
      ".about-card",
      ".site-footer",
    ];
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
      textareaPlaceholder: attr("textarea", "placeholder"),
      textareaAria: attr("textarea", "aria-label"),
      textareaValue: document.querySelector("textarea")?.value,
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
      actionButtons: [...document.querySelectorAll(".result-actions button")].map((b) => clean(b.textContent)),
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
      chromeText: chromeSelectors.map((sel) => document.querySelector(sel)?.innerText ?? "").join("\n"),
    };
  });

  eq("en: title", initial.title, "Seal Script Atlas — Small Seal character atlas");
  eq("en: html lang", initial.htmlLang, "en");
  ok(
    "en: meta description is English",
    /^Seal Script Atlas: deterministically convert Traditional Chinese/.test(initial.metaDesc || "") &&
      /OpenCC/.test(initial.metaDesc || ""),
    initial.metaDesc,
  );
  eq("en: app data-lang", initial.appLang, "en");
  eq("en: header eyebrow", initial.eyebrow, "Deterministic · source-linked · no generated glyphs");
  eq("en: header brand", initial.brand, "Seal Script Atlas");
  ok(
    "en: tagline recommends Traditional input and mentions OpenCC",
    /Traditional Chinese input is recommended/.test(initial.tagline || "") &&
      /OpenCC’s phrase-aware candidates/.test(initial.tagline || ""),
    initial.tagline,
  );
  eq("en: stats aria", initial.statsAria, "Dataset summary");
  eq(
    "en: header stats labels are English",
    initial.stats,
    [
      { value: "11,328", label: "Seal identities" },
      { value: "11,231", label: "modern referents" },
      { value: "Unicode 18.0.0", label: "Seal block U+3D000–U+3FC3F" },
    ],
  );
  eq("en: language group role", initial.langGroupRole, "group");
  eq("en: language group aria-label", initial.langGroupLabel, "Interface language");
  eq("en: active language attribute", initial.activeLang, "en");
  eq(
    "en: toggle always shows native labels 中文 / English with English active",
    initial.langButtons,
    [
      { lang: "zh", text: "中文", pressed: "false", active: false },
      { lang: "en", text: "English", pressed: "true", active: true },
    ],
  );
  eq("en: input card aria", initial.inputAria, "Input text");
  eq("en: input title", initial.inputTitle, "Input text");
  ok(
    "en: input hint recommends Traditional Chinese and explains OpenCC candidates",
    /Traditional Chinese recommended/.test(initial.inputHint || "") &&
      /OpenCC’s phrase-aware dictionaries/.test(initial.inputHint || "") &&
      /keeping every candidate/.test(initial.inputHint || "") &&
      /no upload, no language model, no invented forms/.test(initial.inputHint || ""),
    initial.inputHint,
  );
  eq("en: clear button", initial.clearText, "Clear");
  eq("en: textarea placeholder", initial.textareaPlaceholder, "Type or paste Chinese text…");
  eq("en: textarea aria-label", initial.textareaAria, "Chinese input text");
  ok(
    "en: default textarea keeps the Traditional 千字文 example",
    initial.textareaValue.startsWith("天地玄黃，宇宙洪荒。") && initial.textareaValue.split("\n").length === 4,
    initial.textareaValue,
  );
  eq("en: preset row aria-label", initial.presetsAria, "Example texts");
  eq("en: preset row label", initial.presetsLabel, "Examples");
  eq(
    "en: presets keep Chinese example text with English hints",
    initial.presets.map((p) => [p.text, p.title]),
    [
      ["千字文 · 開篇", "Traditional input, phrase-aware readings"],
      ["歧義與缺字", "Traditional input with one context-needed reading and three unattested characters"],
      ["說文解字 · 序", "Traditional input with several variant transcriptions"],
    ],
  );
  ok("en: default preset button is active", initial.presets[0]?.active === true);
  eq("en: result card aria", initial.resultAria, "Seal output");
  eq("en: result title", initial.resultTitle, "Seal strip");
  eq("en: summary line", initial.summary, "32 seal glyphs for 32 character positions.");
  eq("en: toggle label", initial.toggleLabel, "Show provisional & unverified");
  ok(
    "en: toggle tooltip explains provisional and unverified",
    /Provisional glyphs are auto-aligned or not-yet-approved Kaiyuan traces/.test(initial.toggleTitle || "") &&
      /unverified glyphs are Zdic gap fills/.test(initial.toggleTitle || "") &&
      /Turn off to hide both/.test(initial.toggleTitle || ""),
    initial.toggleTitle,
  );
  eq("en: action button labels", initial.actionButtons, [
    "Copy seal text",
    "Copy reading",
    "Copy link",
    "Print / save PDF",
  ]);
  eq("en: status group aria", initial.statusGroupAria, "Resolution status counts");
  eq("en: tier group aria", initial.tierGroupAria, "Glyph witness tier counts");
  ok(
    "en: default preset summary shows Direct 23 and Variant 9 only",
    initial.chips.some((c) => c.includes("Direct") && c.includes("23")) &&
      initial.chips.some((c) => c.includes("Variant") && c.includes("9")) &&
      !initial.chips.some((c) => c.includes("Context") || c.includes("Missing")),
    JSON.stringify(initial.chips),
  );
  ok(
    "en: default tier chips show LXGW 12, Approved 5, Provisional 15 only",
    initial.chips.some((c) => c.includes("LXGW") && c.includes("12")) &&
      initial.chips.some((c) => c.includes("Approved") && c.includes("5")) &&
      initial.chips.some((c) => c.includes("Provisional") && c.includes("15")) &&
      !initial.chips.some((c) => c.includes("Zdic") || c.includes("None")),
    JSON.stringify(initial.chips),
  );
  eq("en: default preset tile count", initial.tiles.length, 32);
  eq("en: default preset newline breaks", initial.breaks, 3);
  eq("en: default preset punctuation passthrough", initial.passthrough.join(""), "，。，。，。，。");
  eq("en: reading aria-label", initial.readingAria, "Reading used for the strip");
  eq("en: reading label", initial.readingLabel, "Reading");
  ok("en: reading starts 天地玄黃，宇宙洪𮎰。", initial.reading.startsWith("天地玄黃，宇宙洪𮎰。"), initial.reading.slice(0, 20));
  eq("en: reading line count", initial.reading.split("\n").length, 4);
  const selected = initial.tiles.find((t) => t.pressed === "true");
  ok(
    "en: selected default tile is the variant 荒→𮎰",
    selected?.label === "荒→𮎰" && /strip-tile--variant/.test(selected.cls),
    JSON.stringify(selected),
  );
  ok(
    "en: default tile title uses English status and tier",
    initial.tiles[0]?.title === "天 → 天 · Direct match · U+3D003 · LXGW Seal" &&
      initial.tiles[2]?.title === "玄 → 玄 · Direct match · U+3DB5D · Kaiyuan · provisional" &&
      initial.tiles[0]?.sr === "Direct match, U+3D003, LXGW Seal",
    JSON.stringify(initial.tiles.slice(0, 3)),
  );
  ok(
    "en: glyph aria/title are English",
    initial.tiles[0]?.glyphAria === "U+3D003 (LXGW Seal)" &&
      initial.tiles[0]?.glyphTitle === "U+3D003 · LXGW Seal",
    JSON.stringify([initial.tiles[0]?.glyphAria, initial.tiles[0]?.glyphTitle]),
  );
  const loadedFamilies = new Set(
    initial.fonts.filter((f) => f.status === "loaded").map((f) => f.family),
  );
  ok(
    "en: three reviewed/provisional webfont families loaded on default preset",
    ["Seal Atlas LXGW", "Seal Atlas Reviewed", "Seal Atlas Provisional"].every((f) =>
      loadedFamilies.has(f),
    ),
    JSON.stringify([...loadedFamilies]),
  );
  ok("en: no horizontal overflow desktop", initial.overflow.doc <= initial.overflow.win, JSON.stringify(initial.overflow));
  eq("en: legend aria", initial.legendAria, "Legend");
  eq("en: legend titles", initial.legendTitles, ["Status", "Glyph witness"]);
  eq(
    "en: legend items",
    initial.legendItems,
    ["Direct match", "Variant reading", "Context needed", "Missing", "LXGW Seal", "Kaiyuan · approved", "Kaiyuan · provisional", "Zdic · unverified", "No glyph asset"],
  );
  ok(
    "en: legend note is English",
    /P marks a provisional Kaiyuan glyph/.test(initial.legendNote || "") &&
      /Z an unverified Zdic glyph/.test(initial.legendNote || "") &&
      /A mapping can be attested while its glyph is provisional, unverified or absent/.test(initial.legendNote || ""),
    initial.legendNote,
  );
  eq("en: about summary", initial.aboutSummary, "How to read this atlas · tiers, flags, and licences");
  ok("en: about card is collapsed by default", initial.aboutOpen === false);
  eq("en: detail panel aria", initial.detailAria, "Character detail");
  eq("en: detail eyebrow", initial.detailEyebrow, "Inspector");
  eq("en: detail heading", initial.detailTitle, "Character detail");
  ok(
    "en: no raw 漢典/汉典 anywhere in English body",
    !initial.bodyText.includes("漢典") && !initial.bodyText.includes("汉典"),
    JSON.stringify({ han: initial.bodyText.includes("漢典"), hanSimp: initial.bodyText.includes("汉典") }),
  );
  const chineseLeaks = ZH_UI_ONLY.filter((label) => initial.chromeText.includes(label));
  ok(
    "en: no Chinese UI labels leak into English chrome",
    chineseLeaks.length === 0,
    JSON.stringify(chineseLeaks),
  );
  ok(
    "en: footer is English with English links and source-data note",
    /Seal Script Atlas is an open-source reference tool/.test(initial.footerText || "") &&
      /Attestation is not a guarantee of calligraphic quality or of orthodox seal-script \(zhengzhuan\) status/.test(initial.footerText || "") &&
      initial.footerLinks.includes("Kaiyuan Small Seal Font") &&
      initial.footerLinks.includes("LXGW Seal") &&
      initial.footerLinks.includes("hanzi-glyphs-svg (Zdic seal script, CC0)"),
    JSON.stringify({ links: initial.footerLinks, text: initial.footerText?.slice(0, 200) }),
  );

  const defaultDetail = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const text = (sel) => clean(document.querySelector(sel)?.textContent);
    const dds = [...document.querySelectorAll(".detail-panel .provenance-list > div")].map((d) => ({
      dt: clean(d.querySelector("dt")?.textContent),
      dd: clean(d.querySelector("dd")?.textContent),
      statusClass: d.querySelector(".ccz-status")?.className ?? "",
    }));
    const card = document.querySelector(".detail-panel .identity-card");
    return {
      heroClass: document.querySelector(".detail-hero")?.className,
      heroChips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => clean(e.textContent)),
      heroGlyphText: document.querySelector(".detail-hero__glyph .seal-glyph")?.textContent ?? null,
      heroGlyphClass: document.querySelector(".detail-hero__glyph .seal-glyph")?.className ?? null,
      position: text(".detail-position"),
      statusDescription: text(".detail-status-description"),
      reasonTitle: text(".reason-box__title"),
      reasons: [...document.querySelectorAll(".reason-box li")].map((e) => clean(e.textContent)),
      notes: [...document.querySelectorAll(".panel-section .section-note")].map((e) => clean(e.textContent)),
      candidates: [...document.querySelectorAll(".candidate")].map((c) => ({
        cls: c.className,
        rank: clean(c.querySelector(".candidate__rank")?.textContent),
        codes: clean(c.querySelector(".candidate__codes")?.textContent),
        tags: [...c.querySelectorAll(".mini-tag")].map((t) => clean(t.textContent)),
      })),
      sectionTitles: [...document.querySelectorAll(".panel-section .section-title")].map((e) => clean(e.textContent)),
      tag: clean(card?.querySelector(".identity-tag")?.textContent),
      cp: clean(card?.querySelector(".identity-code__cp")?.textContent),
      modern: clean(card?.querySelector(".identity-modern")?.textContent),
      tierChip: clean(card?.querySelector(".tier-chip")?.textContent),
      tierDescription: clean(card?.querySelector(".tier-description")?.textContent),
      extraNote: clean(card?.querySelector(".identity-extra")?.textContent),
      dts: dds.map((d) => d.dt),
      dds,
      commonsLink: clean(card?.querySelector(".text-link")?.textContent),
      witnesses: [...document.querySelectorAll(".witness")].map((w) => ({
        text: clean(w.textContent),
        title: w.getAttribute("title"),
      })),
    };
  });
  ok("en: default detail is variant status", /detail-hero--variant/.test(defaultDetail.heroClass || ""), defaultDetail.heroClass);
  eq("en: default detail hero chips are English", defaultDetail.heroChips, ["Variant reading", "U+3D272"]);
  ok(
    "en: default detail hero renders reviewed glyph",
    Boolean(defaultDetail.heroGlyphText) && /seal-glyph--reviewed/.test(defaultDetail.heroGlyphClass || ""),
    JSON.stringify([defaultDetail.heroGlyphText, defaultDetail.heroGlyphClass]),
  );
  eq("en: default detail position", defaultDetail.position, "Code point 9 / 43");
  eq("en: default detail reason title", defaultDetail.reasonTitle, "Why this is flagged");
  eq(
    "en: default detail reason is byte-identical legacy English",
    defaultDetail.reasons,
    ["Mapped through a variant transcription: 荒 (U+8352) → 𮎰 (U+2E3B0) → U+3D272."],
  );
  eq(
    "en: default detail status description",
    defaultDetail.statusDescription,
    "The default reading maps through OpenCC’s variant transcription; the historical equivalent is an old variant form.",
  );
  ok(
    "en: default detail notes are English",
    defaultDetail.notes.includes("No OpenCC STPhrases/STCharacters entry; the input character is used directly.") &&
      defaultDetail.notes.some((n) =>
        /Deterministic chain: STPhrases → STCharacters → SealVariants → reverse SealCharacters \(with @reverse-prefer\)\./.test(n),
      ),
    JSON.stringify(defaultDetail.notes),
  );
  ok(
    "en: default candidate row is English",
    /candidate--default/.test(defaultDetail.candidates[0]?.cls || "") &&
      defaultDetail.candidates[0]?.rank === "DEFAULT" &&
      defaultDetail.candidates[0]?.codes === "荒 U+8352 → 𮎰 U+2E3B0 → U+3D272" &&
      defaultDetail.candidates[0]?.tags.join(",") === "variant transcription",
    JSON.stringify(defaultDetail.candidates),
  );
  eq("en: default section titles", defaultDetail.sectionTitles, ["Resolution path", "Historical identity1"]);
  ok(
    "en: default identity card metadata is English",
    defaultDetail.tag === "Resolved identity" &&
      defaultDetail.cp === "U+3D272" &&
      defaultDetail.modern === "Modern referent 𮎰" &&
      defaultDetail.tierChip === "Kaiyuan · approved" &&
      /Kaiyuan Small Seal Font, traced from the Chen Changzhi woodblock edition/.test(defaultDetail.tierDescription || "") &&
      defaultDetail.extraNote === "Reached through a variant transcription: 荒 (U+8352) → 𮎰 (U+2E3B0). The historical identity’s modern referent is a variant form.",
    JSON.stringify(defaultDetail),
  );
  ok(
    "en: default CCZ provenance is English with localized juan/side/kind",
    defaultDetail.dts.join("|") === "CCZ trace|Record|Locator|Metrics" &&
      defaultDetail.dds[0].dd === "approved Manually approved trace in the Kaiyuan dataset." &&
      /ccz-status--approved/.test(defaultDetail.dds[0].statusClass || "") &&
      defaultDetail.dds[1].dd === "C-00611 · headword" &&
      defaultDetail.dds[2].dd === "juan 1, lower · p. 49, right" &&
      defaultDetail.dds[3].dd === "alignment 0.999 · similarity 0.651" &&
      defaultDetail.commonsLink === "CCZ scan on Wikimedia Commons ↗",
    JSON.stringify(defaultDetail.dds),
  );
  ok(
    "en: default witness tooltips are English",
    defaultDetail.witnesses.length === 4 &&
      defaultDetail.witnesses[0]?.text === "THXTH-00593" &&
      defaultDetail.witnesses[0]?.title === "Tenghuaxie Daxu Ben — Normative source witness; used for the full encoded Seal repertoire." &&
      defaultDetail.witnesses[1]?.title === "Chen Changzhi Daxu Ben — Normative source witness; the bundled scan-trace glyphs come from this edition.",
    JSON.stringify(defaultDetail.witnesses),
  );
  await page.screenshot({ path: OUT + "en-default-top.png", fullPage: false });
  await page.screenshot({ path: OUT + "en-default-full.png", fullPage: true });

  // --- English provisional toggle -------------------------------------------
  const beforeToggle = await page.evaluate(() => ({
    badges: document.querySelectorAll(".strip-tile .tile-badge--prov").length,
    glyphs: document.querySelectorAll(".strip-tile .seal-glyph--provisional").length,
    zdicBadges: document.querySelectorAll(".strip-tile .tile-badge--zdic").length,
    zdicGlyphs: document.querySelectorAll(".strip-tile .seal-glyph--zdic").length,
  }));
  ok(
    "en: provisional tiles carry P badges and dashed classes",
    beforeToggle.badges > 0 && beforeToggle.badges === beforeToggle.glyphs,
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
    "en: hiding provisional glyphs swaps them for P placeholders with English labels",
    afterToggleOff.badges === 0 &&
      afterToggleOff.hidden === beforeToggle.badges &&
      afterToggleOff.hiddenZ === 0 &&
      afterToggleOff.provisionalGlyphs === 0 &&
      afterToggleOff.tiles === 32 &&
      afterToggleOff.allP &&
      /: provisional glyph hidden$/.test(afterToggleOff.firstAria || "") &&
      afterToggleOff.firstTitle === "Provisional glyph hidden (toggle “Show provisional & unverified” to view)" &&
      afterToggleOff.firstSr === "Provisional glyph hidden",
    JSON.stringify(afterToggleOff),
  );
  await toggleProvisional(page);
  const afterToggleOn = await page.evaluate(() => document.querySelectorAll(".strip-tile .tile-badge--prov").length);
  eq("en: provisional glyphs return when toggled back", afterToggleOn, beforeToggle.badges);

  // --- English ambiguity preset + Zdic tier ---------------------------------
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
    "en: ambiguity preset reading labels",
    ambiguity.tiles.map((t) => t.label),
    ["皇", "后", "在", "後", "宮", "梳", "頭", "髮", "乾", "杯", "玻", "璃", "碎", "了"],
  );
  eq(
    "en: ambiguity preset statuses",
    ambiguity.tiles.map((t) => t.cls.split(" ").find((c) => c.startsWith("strip-tile--") && !c.startsWith("strip-tile--tier") && !["strip-tile--no-primary", "strip-tile--variant-only", "strip-tile--provisional", "strip-tile--zdic"].includes(c))),
    ["direct", "direct", "direct", "direct", "direct", "direct", "direct", "direct", "direct", "missing", "missing", "missing", "direct", "context"].map(
      (s) => `strip-tile--${s}`,
    ),
  );
  eq("en: ambiguity summary line", ambiguity.summary, "11 seal glyphs for 14 character positions.");
  ok(
    "en: ambiguity summary chips show context/missing/direct/tier counts",
    ambiguity.chips.some((c) => c.includes("Direct") && c.includes("10")) &&
      ambiguity.chips.some((c) => c.includes("Context") && c.includes("1")) &&
      ambiguity.chips.some((c) => c.includes("Missing") && c.includes("3")) &&
      ambiguity.chips.some((c) => c.includes("Approved") && c.includes("1")) &&
      ambiguity.chips.some((c) => c.includes("Provisional") && c.includes("9")) &&
      ambiguity.chips.some((c) => c.includes("Zdic") && c.includes("1")) &&
      !ambiguity.chips.some((c) => c.includes("Variant") || c.includes("None")),
    JSON.stringify(ambiguity.chips),
  );
  eq(
    "en: missing tiles show ∅ placeholders (not 缺)",
    ambiguity.tiles.filter((t) => t.placeholder === "∅").length,
    3,
  );
  ok(
    "en: 杯 tile is missing with ∅ placeholder and English title/sr",
    ambiguity.tiles[9].placeholder === "∅" &&
      ambiguity.tiles[9].glyph === null &&
      /strip-tile--missing/.test(ambiguity.tiles[9].cls) &&
      ambiguity.tiles[9].title === "杯 → 杯 · Missing · no attested Seal form" &&
      ambiguity.tiles[9].sr === "Missing, no primary glyph",
    JSON.stringify(ambiguity.tiles[9]),
  );
  ok(
    "en: 了 tile is context with primary glyph, ! badge and English title",
    ambiguity.tiles[13].label === "了" &&
      /strip-tile--context/.test(ambiguity.tiles[13].cls) &&
      ambiguity.tiles[13].glyph !== null &&
      ambiguity.tiles[13].badgeContext === "!" &&
      ambiguity.tiles[13].title === "了 → 了 · Context needed · U+3FBC4 · Kaiyuan · provisional",
    JSON.stringify(ambiguity.tiles[13]),
  );
  ok(
    "en: ambiguity preset loads the Zdic webfont",
    ambiguity.fonts.includes("Seal Atlas Zdic"),
    JSON.stringify(ambiguity.fonts),
  );
  const huangTile = ambiguity.tiles[0];
  ok(
    "en: 皇 is the only zdic tile with Z badge, dotted slate class and English labels",
    huangTile.label === "皇" &&
      /strip-tile--zdic/.test(huangTile.cls) &&
      /strip-tile--tier-zdic/.test(huangTile.cls) &&
      huangTile.badgeZ === "Z" &&
      ambiguity.tiles.filter((t) => /strip-tile--tier-zdic/.test(t.cls)).length === 1 &&
      /Seal Atlas Zdic/.test(huangTile.glyphFont || "") &&
      huangTile.glyph === HUANG &&
      huangTile.title === "皇 → 皇 · Direct match · U+3D06C · Zdic · unverified · phrase: 皇后" &&
      huangTile.glyphAria === "U+3D06C (Zdic · unverified)" &&
      huangTile.glyphTitle === "U+3D06C · Zdic · unverified",
    JSON.stringify(huangTile),
  );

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
      detailText: document.querySelector(".detail-panel")?.innerText ?? "",
    };
  });
  ok(
    "en: 皇 hero shows Direct match + U+3D06C rendered from the zdic font",
    /detail-hero--direct/.test(huang.heroClass || "") &&
      huang.chips.join("|") === "Direct match|U+3D06C" &&
      huang.heroGlyphText === HUANG &&
      /seal-glyph--zdic/.test(huang.heroGlyphClass || "") &&
      /Seal Atlas Zdic/.test(huang.heroGlyphFont || ""),
    JSON.stringify({ hero: huang.heroClass, chips: huang.chips, cls: huang.heroGlyphClass, font: huang.heroGlyphFont }),
  );
  eq("en: 皇 detail position includes phrase match", huang.position, "Code point 1 / 17 · phrase match");
  eq(
    "en: 皇 phrase footnote",
    huang.footnote,
    "Phrase 皇后 was matched before single-character lookup, so its readings are resolved together.",
  );
  eq(
    "en: 皇 direct status description",
    huang.statusDescription,
    "The default reading maps straight to an attested Seal identity.",
  );
  ok(
    "en: 皇 identity card is labelled Zdic · unverified with zdic styling",
    /identity-card--tier-zdic/.test(huang.cardClass || "") &&
      /tier-chip--zdic/.test(huang.tierChipClass || "") &&
      huang.tierChip === "Zdic · unverified",
    JSON.stringify({ card: huang.cardClass, chip: huang.tierChip, chipClass: huang.tierChipClass }),
  );
  ok(
    "en: 皇 provenance box introduces the unverified gap fill in English",
    /Zdic seal script · unverified gap fill\./.test(huang.provenanceLine || "") &&
      /changweihua\/hanzi-glyphs-svg/.test(huang.provenanceLine || "") &&
      /not a reviewed witness/.test(huang.provenanceLine || ""),
    huang.provenanceLine,
  );
  ok(
    "en: 皇 carries no CCZ provenance record",
    huang.cczStatusCount === 0 &&
      huang.cczLinks === 0 &&
      !huang.dds.some(([dt]) => /^(Status|Sequence|Page|Side|Kind|Juan|Score|Similarity|CCZ trace|Record|Locator|Metrics)$/i.test(dt || "")),
    JSON.stringify({ dts: huang.dds.map(([dt]) => dt), ccz: huang.cczStatusCount, links: huang.cczLinks }),
  );
  const huangDd = Object.fromEntries(huang.dds);
  eq(
    "en: 皇 zdic provenance labels are English",
    huang.dds.map(([dt]) => dt),
    ["Source", "Form", "Licence", "Captured", "Shared image", "SVG sha256", "Original sha256"],
  );
  ok(
    "en: 皇 provenance values are English: source/image, form, licence, capture + localized watermark",
    huangDd["Source"] === "changweihua/hanzi-glyphs-svg · Zdic image 27_7687" &&
      huangDd["Form"] === "Buci · regular Shuowen seal form · Shuowen · 王 radical" &&
      huangDd["Licence"] === "CC0 1.0 Public Domain Dedication (Zdic calligraphy works; third-party rights are not implied)" &&
      huangDd["Captured"] === "2026-10-22T17:15:13Z · removed 1 near-white Zdic watermark element" &&
      huangDd["Shared image"] === "Zdic indexes the same image for 𦤃 U+3D06B (Kaiyuan · approved)" &&
      huangDd["SVG sha256"] === "1a93608f66ff915c22c0bc8280e0a03ddb46b685794966504bb6ed6694105663" &&
      huangDd["Original sha256"] === "e1a01cbdb8ea6dcdccfef79b545095fc8fd42515c6ccfd73215fe2ea5cb8cccf",
    JSON.stringify(huangDd),
  );
  ok(
    "en: 皇 provenance links are English with unchanged targets",
    huang.links.length === 3 &&
      huang.links[0].text === "Zdic page ↗" &&
      huang.links[0].href === "https://www.zdic.net/hans/%E7%9A%87/xiaozhuan" &&
      huang.links[1].text === "Zdic image ↗" &&
      huang.links[1].href === "https://img.zdic.net/zy/xiaozhuan/27_7687.svg" &&
      huang.links[2].text === "Mirror SVG @ 0760adb ↗" &&
      huang.links[2].href === "https://github.com/changweihua/hanzi-glyphs-svg/blob/0760adbb5ec94dca127dcffbdafcc94321e026dd/glyphs/seal/3D06C.svg",
    JSON.stringify(huang.links),
  );
  ok(
    "en: 皇 zdic footnote is English and keeps the Seal Atlas Zdic font name",
    /“Original” is the Zdic image before the mirror removed near-white watermark elements/.test(huang.zdicFootnote || "") &&
      /Seal Atlas Zdic/.test(huang.zdicFootnote || ""),
    huang.zdicFootnote,
  );
  ok(
    "en: 皇 detail view contains no raw 漢典/汉典",
    !huang.detailText.includes("漢典") && !huang.detailText.includes("汉典"),
    JSON.stringify({ han: huang.detailText.includes("漢典"), hanSimp: huang.detailText.includes("汉典") }),
  );
  await page.locator(".detail-panel").screenshot({ path: OUT + "en-detail-huang.png" });

  // Toggle off on 皇 in English.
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
    "en: toggle off swaps 皇 for Z placeholder with English hidden labels",
    /seal-glyph--hidden-zdic/.test(zdicHidden.tileGlyphCls || "") &&
      zdicHidden.tilePlaceholder === "Z" &&
      zdicHidden.tileGlyphText.startsWith("Z") &&
      zdicHidden.tileZBadge === 0 &&
      zdicHidden.hiddenZCount >= 3 &&
      zdicHidden.firstZAria === "U+3D06C: unverified Zdic glyph hidden" &&
      zdicHidden.firstZTitle === "Unverified Zdic glyph hidden (toggle “Show provisional & unverified” to view)" &&
      zdicHidden.firstZSr === "Unverified Zdic glyph hidden",
    JSON.stringify(zdicHidden),
  );
  ok(
    "en: toggle off hides 皇 in hero/card with Z placeholders, keeping mapping and provenance",
    /seal-glyph--hidden-zdic/.test(zdicHidden.heroCls || "") &&
      /seal-glyph--hidden-zdic/.test(zdicHidden.cardCls || "") &&
      zdicHidden.heroPlaceholder === "Z" &&
      zdicHidden.cardPlaceholder === "Z" &&
      zdicHidden.heroChips.join("|") === "Direct match|U+3D06C" &&
      zdicHidden.provenanceStill,
    JSON.stringify(zdicHidden),
  );
  ok(
    "en: toggle off hides provisional Kaiyuan tiles with English P labels too",
    zdicHidden.hiddenPCount > 0 &&
      zdicHidden.visibleProv === 0 &&
      zdicHidden.visibleZ === 0 &&
      /: provisional glyph hidden$/.test(zdicHidden.firstPAria || "") &&
      zdicHidden.firstPTitle === "Provisional glyph hidden (toggle “Show provisional & unverified” to view)",
    JSON.stringify({ hiddenP: zdicHidden.hiddenPCount, visibleProv: zdicHidden.visibleProv, visibleZ: zdicHidden.visibleZ, aria: zdicHidden.firstPAria, title: zdicHidden.firstPTitle }),
  );
  await page.locator(".detail-panel").screenshot({ path: OUT + "en-detail-huang-hidden.png" });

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
    "en: toggle on restores the 皇 zdic glyph, hero and Z badge",
    /seal-glyph--zdic/.test(zdicBack.tileGlyphCls || "") &&
      zdicBack.tileGlyphText === HUANG &&
      zdicBack.tileZBadge === 1 &&
      /seal-glyph--zdic/.test(zdicBack.heroCls || "") &&
      zdicBack.heroText === HUANG,
    JSON.stringify(zdicBack),
  );
}
