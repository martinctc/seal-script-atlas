import {
  YU_SEAL,
  OUT,
  clickTile,
  eq as libEq,
  fillInput,
  ok as libOk,
  selectPreset,
} from "./e2e-lib.mjs";

async function detailSnapshot(page) {
  return page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const text = (sel) => clean(document.querySelector(sel)?.textContent);
    return {
      heroClass: document.querySelector(".detail-hero")?.className,
      heroChips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => clean(e.textContent)),
      heroPlaceholder: document.querySelector(".detail-hero__placeholder")?.textContent ?? null,
      heroGlyphText: document.querySelector(".detail-hero__glyph .seal-glyph")?.textContent ?? null,
      heroGlyphClass: document.querySelector(".detail-hero__glyph .seal-glyph")?.className ?? null,
      position: text(".detail-position"),
      statusDescription: text(".detail-status-description"),
      reasonTitle: text(".reason-box__title"),
      reasons: [...document.querySelectorAll(".reason-box li")].map((e) => clean(e.textContent)),
      candidates: [...document.querySelectorAll(".candidate")].map((c) => ({
        cls: c.className,
        rank: clean(c.querySelector(".candidate__rank")?.textContent),
        head: clean(c.querySelector(".candidate__head")?.textContent),
        codes: clean(c.querySelector(".candidate__codes")?.textContent),
        tags: [...c.querySelectorAll(".mini-tag")].map((t) => clean(t.textContent)),
      })),
      footnote: text(".detail-footnote"),
      altCards: [...document.querySelectorAll(".identity-card--alternative")].map((c) => ({
        tag: clean(c.querySelector(".identity-tag")?.textContent),
        code: clean(c.querySelector(".identity-code__cp")?.textContent),
        modern: clean(c.querySelector(".identity-modern")?.textContent),
        glyph: c.querySelector(".seal-glyph")?.textContent ?? null,
        extra: clean(c.querySelector(".identity-extra")?.textContent),
      })),
      emptyNote: text(".empty-note"),
      editorialNote: text(".identity-note"),
      cardTierChip: text(".identity-card .tier-chip"),
      cardClass: document.querySelector(".identity-card")?.className ?? null,
      tierDescription: text(".identity-card .tier-description"),
      provenanceEmpty: text(".identity-card .provenance-empty"),
      cczCount: document.querySelectorAll(".detail-panel .ccz-status").length,
      dts: [...document.querySelectorAll(".detail-panel .provenance-list dt")].map((e) => clean(e.textContent)),
      candidateCodes: [...document.querySelectorAll(".candidate__codes")].map((e) => clean(e.textContent)),
      detailText: document.querySelector(".detail-panel")?.innerText ?? "",
    };
  });
}

export async function runZhFlows(page, report) {
  const ok = (name, pass, detail = "") => libOk(report, name, pass, detail);
  const eq = (name, actual, expected) => libEq(report, name, actual, expected);
  // --- Simplified input through OpenCC: 干杯 phrase candidate ---------------
  await fillInput(page, "干杯");
  await clickTile(page, ".strip-tile", 0);
  const ganCup = await detailSnapshot(page);
  eq("zh: 干 (in 干杯) hero shows 需要語境 + U+3FB91", ganCup.heroChips, ["需要語境", "U+3FB91"]);
  eq("zh: 干杯 has a single phrase candidate", ganCup.candidates.length, 1);
  ok(
    "zh: 干杯 candidate is partly attested with localized labels",
    /candidate--default/.test(ganCup.candidates[0].cls) &&
      ganCup.candidates[0].rank === "預設" &&
      ganCup.candidates[0].head.includes("乾杯") &&
      ganCup.candidates[0].codes === "干 U+3FB91 · 杯 未見傳世字形" &&
      ganCup.candidates[0].tags.join(",") === "部分見傳世字形",
    JSON.stringify(ganCup.candidates[0]),
  );
  eq("zh: 干杯 reason title is 為何需要語境", ganCup.reasonTitle, "為何需要語境");
  ok(
    "zh: 干杯 reason explains partly attested phrase in Chinese",
    ganCup.reasons.includes("預設讀法「乾杯」只有部分字位有傳世字形。"),
    JSON.stringify(ganCup.reasons),
  );
  ok(
    "zh: 干杯 has no alternative cards or empty note",
    ganCup.altCards.length === 0 && ganCup.emptyNote === "",
    JSON.stringify({ alt: ganCup.altCards.length, empty: ganCup.emptyNote }),
  );
  eq(
    "zh: 干杯 phrase footnote is localized",
    ganCup.footnote,
    "已先匹配詞組 干杯，再逐字比對，因此組內讀法一併解析。",
  );

  // --- Lone 干: unattested default with alternatives ------------------------
  await fillInput(page, "干");
  const gan = await detailSnapshot(page);
  eq("zh: lone 干 status chip is 需要語境 with no primary code", gan.heroChips, ["需要語境"]);
  eq("zh: lone 干 hero placeholder is ?", gan.heroPlaceholder, "?");
  eq("zh: lone 干 has one default + three alternative candidates", gan.candidates.length, 4);
  ok(
    "zh: lone 干 default reading 幹 is unattested with localized labels",
    gan.candidates[0].rank === "預設" &&
      gan.candidates[0].head === "預設幹" &&
      gan.candidates[0].tags.join(",") === "未見傳世字形" &&
      gan.candidates[0].codes === "未見傳世字形",
    JSON.stringify(gan.candidates[0]),
  );
  ok(
    "zh: lone 干 alternatives are 乾, 干 and 榦→𣘒 with localized tags",
    gan.candidates[1].rank === "替代" &&
      gan.candidates[1].head === "替代乾" &&
      gan.candidates[1].codes === "U+3FB91" &&
      gan.candidates[1].tags.join(",") === "已見傳世字形" &&
      gan.candidates[2].head === "替代干" &&
      gan.candidates[2].codes === "U+3D664" &&
      gan.candidates[2].tags.join(",") === "已見傳世字形" &&
      gan.candidates[3].head === "替代榦→𣘒" &&
      gan.candidates[3].codes === "榦 U+69A6 → 𣘒 U+23612 → U+3E08A" &&
      gan.candidates[3].tags.join(",") === "異體轉寫",
    JSON.stringify(gan.candidates.slice(1)),
  );
  eq("zh: lone 干 has 3 alternative identity cards", gan.altCards.length, 3);
  ok(
    "zh: lone 干 alternative cards match U+3FB91 U+3D664 U+3E08A with localized tags/notes",
    gan.altCards.map((c) => c.code).join(",") === "U+3FB91,U+3D664,U+3E08A" &&
      gan.altCards[0].tag === "替代 · 乾" &&
      gan.altCards[0].extra === "來自單字候選「乾」。" &&
      gan.altCards[1].tag === "替代 · 干" &&
      gan.altCards[2].tag === "替代 · 榦 → 𣘒" &&
      gan.altCards[2].extra === "來自單字候選「榦」（轉寫為「𣘒」）。" &&
      gan.altCards.every((c) => c.code && c.modern && c.glyph),
    JSON.stringify(gan.altCards),
  );
  eq(
    "zh: lone 干 reasons are localized",
    gan.reasons,
    [
      "預設讀法「幹」沒有傳世小篆字形，但另有 3 個替代讀法可以解析。",
      "各候選讀法不一致：幹 → 未見傳世字形；乾 → U+3FB91；干 → U+3D664；榦 → U+3E08A。",
    ],
  );
  eq("zh: lone 干 reason title", gan.reasonTitle, "為何需要語境");
  ok(
    "zh: lone 干 empty-note is localized",
    /預設讀法「幹」沒有傳世的字頭對應。/.test(gan.emptyNote || "") &&
      /預設候選未見傳世字形；下方替代讀法可以解析。/.test(gan.emptyNote || ""),
    gan.emptyNote,
  );
  await page.locator(".detail-panel").screenshot({ path: OUT + "zh-detail-gan.png" });

  // Chinese copy buttons and copied feedback.
  await page.getByRole("button", { name: "複製讀法" }).click();
  await page.waitForTimeout(200);
  const copiedReading = await page.evaluate(() => navigator.clipboard.readText());
  eq("zh: copy reading for 干", copiedReading, "幹");
  ok(
    "zh: copied state uses localized 已複製 ✓",
    (await page.locator(".result-actions .btn").nth(1).textContent()).trim() === "已複製 ✓",
    await page.locator(".result-actions .btn").nth(1).textContent(),
  );
  await page.getByRole("button", { name: "複製小篆文字" }).click();
  await page.waitForTimeout(200);
  const copiedSeal = await page.evaluate(() => navigator.clipboard.readText());
  eq("zh: copy seal text keeps unattested 干 as original input", copiedSeal, "干");

  // --- Missing characters ---------------------------------------------------
  await fillInput(page, "玻璃");
  const missing = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    return {
      tiles: [...document.querySelectorAll(".strip-tile")].map((b) => ({
        cls: b.className,
        placeholder: b.querySelector(".strip-placeholder")?.textContent ?? null,
        label: clean(b.querySelector(".strip-tile__reading")?.textContent),
        title: b.getAttribute("title"),
        sr: clean(b.querySelector(".sr-only")?.textContent),
      })),
      summary: clean(document.querySelector(".result-card .result-head .card__hint")?.textContent),
      chips: [...document.querySelectorAll(".summary-row .count-chip")].map((c) => clean(c.textContent)),
      detailEmpty: clean(document.querySelector(".detail-panel .empty-note")?.textContent),
      heroClass: document.querySelector(".detail-hero")?.className,
      heroPlaceholder: document.querySelector(".detail-hero__placeholder")?.textContent ?? null,
      reasonTitle: clean(document.querySelector(".reason-box__title")?.textContent),
      reasons: [...document.querySelectorAll(".reason-box li")].map((e) => clean(e.textContent)),
      statusDescription: clean(document.querySelector(".detail-status-description")?.textContent),
    };
  });
  eq("zh: 玻璃 yields two 缺 placeholders", missing.tiles.map((t) => t.placeholder), ["缺", "缺"]);
  ok(
    "zh: 玻璃 tiles have missing class and localized labels",
    missing.tiles.every((t) => /strip-tile--missing/.test(t.cls)) &&
      missing.tiles[0].label === "玻" &&
      missing.tiles[0].title === "玻 → 玻 · 缺字 · 無傳世小篆字形" &&
      missing.tiles[0].sr === "缺字，無主要字形" &&
      missing.tiles[1].label === "璃",
    JSON.stringify(missing.tiles),
  );
  eq("zh: 玻璃 summary line counts 2 positions", missing.summary, "0 個小篆字形，共 2 個字位。");
  ok(
    "zh: 玻璃 summary chip shows 缺字 2",
    missing.chips.some((c) => c.includes("缺字") && c.includes("2")) &&
      !missing.chips.some((c) => c.includes("直接對應")),
    JSON.stringify(missing.chips),
  );
  ok(
    "zh: 玻璃 detail explains no attested identity and invents nothing",
    /預設讀法「玻」沒有傳世的字頭對應。/.test(missing.detailEmpty || "") &&
      /不臆造任何字形。/.test(missing.detailEmpty || ""),
    missing.detailEmpty,
  );
  ok("zh: 玻璃 detail hero is missing with 缺 placeholder", /detail-hero--missing/.test(missing.heroClass || "") && missing.heroPlaceholder === "缺", JSON.stringify([missing.heroClass, missing.heroPlaceholder]));
  eq("zh: 玻璃 reason title is 為何從缺", missing.reasonTitle, "為何從缺");
  eq(
    "zh: 玻璃 reason cites Unicode 18.0 / OpenCC in Chinese",
    missing.reasons,
    ["Unicode 18.0 SealSources／OpenCC 中沒有「玻」的傳世小篆字形。"],
  );
  eq(
    "zh: 玻璃 missing status description",
    missing.statusDescription,
    "內建詞典中沒有傳世的小篆字頭，不臆造任何字形。",
  );
  await page.locator(".result-card").screenshot({ path: OUT + "zh-missing-result.png" });

  // --- Compatibility normalization & U+3D06D note ----------------------------
  await fillInput(page, "玉");
  const yu = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    return {
      tabs: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => clean(e.textContent)),
      heroGlyph: document.querySelector(".detail-hero__glyph .seal-glyph")?.textContent ?? null,
      editorialNote: clean(document.querySelector(".identity-note")?.textContent),
      footer: clean(document.querySelector(".site-footer")?.textContent),
      footerText: document.querySelector(".site-footer")?.innerText ?? "",
    };
  });
  eq("zh: 玉 hero shows 直接對應 + U+3D06D", yu.tabs, ["直接對應", "U+3D06D"]);
  eq("zh: 玉 hero renders U+3D06D", yu.heroGlyph, YU_SEAL);
  eq(
    "zh: 玉 editorial note is localized",
    yu.editorialNote,
    "編者註。 OpenCC 把 U+3D06D（《說文》玉）對應為「玉」；kSEAL_MCJK 記作「王」，與 U+3D068 衝突。",
  );
  ok(
    "zh: footer caveat and U+3D06D note are localized",
    /小篆圖譜是一個開源參考工具/.test(yu.footer || "") &&
      /有傳世依據，並不保證書法品質，也不代表屬於正篆。/.test(yu.footer || "") &&
      /OpenCC 把 U\+3D06D（《說文》玉）對應為「玉」；kSEAL_MCJK 記作「王」，與 U\+3D068 衝突。/.test(yu.footer || ""),
    yu.footer?.slice(0, 260),
  );
  await page.locator(".detail-panel").screenshot({ path: OUT + "zh-detail-yu.png" });

  await fillInput(page, "王");
  const wangChips = await page.evaluate(() =>
    [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => e.textContent.replace(/\s+/g, " ").trim()),
  );
  eq("zh: 王 resolves to 直接對應 + U+3D068", wangChips, ["直接對應", "U+3D068"]);

  await fillInput(page, "萬");
  const wan = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    return {
      label: clean(document.querySelector(".strip-tile__reading")?.textContent),
      status: document.querySelector(".detail-hero")?.className,
      chips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => clean(e.textContent)),
      reasonTitle: clean(document.querySelector(".reason-box__title")?.textContent),
      reasons: [...document.querySelectorAll(".reason-box li")].map((e) => clean(e.textContent)),
      codes: [...document.querySelectorAll(".candidate__codes")].map((e) => clean(e.textContent)),
      tag: clean(document.querySelector(".candidate .mini-tag")?.textContent),
      extraNote: clean(document.querySelector(".identity-extra")?.textContent),
    };
  });
  ok(
    "zh: 萬 is flagged as variant via 𥝅 with localized labels",
    /detail-hero--variant/.test(wan.status || "") &&
      wan.label === "萬→𥝅" &&
      wan.chips.join("|") === "異體轉寫|U+3FB84" &&
      wan.codes[0] === "萬 U+842C → 𥝅 U+25745 → U+3FB84" &&
      wan.tag === "異體轉寫",
    JSON.stringify(wan),
  );
  eq("zh: 萬 variant reason is localized", wan.reasons, ["經異體轉寫對應：萬（U+842C）→ 𥝅（U+25745） → U+3FB84。"]);
  eq(
    "zh: 萬 variant note is localized",
    wan.extraNote,
    "經異體轉寫取得：萬（U+842C）→ 𥝅（U+25745）。此歷史字頭的現代對應字本身是異體字形。",
  );

  await fillInput(page, "\uF900");
  const compat = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    return {
      label: clean(document.querySelector(".strip-tile__reading")?.textContent),
      footnote: clean(document.querySelector(".detail-footnote")?.textContent),
      chips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => clean(e.textContent)),
      glyph: document.querySelector(".detail-hero__glyph .seal-glyph")?.textContent ?? null,
    };
  });
  ok(
    "zh: compat ideograph U+F900 normalizes to 豈 (U+3DE11) with localized footnote",
    compat.chips.join("|") === "直接對應|U+3DE11" &&
      /相容表意文字/.test(compat.footnote || "") &&
      /正規化為 豈/.test(compat.footnote || "") &&
      /原來輸入的字仍保留顯示/.test(compat.footnote || "") &&
      Boolean(compat.glyph),
    JSON.stringify(compat),
  );
  eq("zh: compat tile reading keeps original U+F900 input", compat.label, "\uF900→豈");

  // --- No glyph asset at the pinned sources: 玊 → U+3D087 --------------------
  await fillInput(page, "玊");
  const noAsset = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const tile = document.querySelector(".strip-tile");
    const tileGlyph = tile?.querySelector(".seal-glyph");
    const heroGlyph = document.querySelector(".detail-hero__glyph .seal-glyph");
    return {
      tileClass: tile?.className ?? null,
      tileTitle: tile?.getAttribute("title") ?? null,
      tileSr: clean(tile?.querySelector(":scope > .sr-only")?.textContent),
      tileLabel: clean(tile?.querySelector(".strip-tile__reading")?.textContent),
      tileGlyphClass: tileGlyph?.className ?? null,
      tileGlyphAria: tileGlyph?.getAttribute("aria-label") ?? null,
      tileGlyphTitle: tileGlyph?.getAttribute("title") ?? null,
      tileGlyphPlaceholder: tileGlyph?.querySelector(".seal-glyph__placeholder")?.textContent ?? null,
      tileGlyphSr: clean(tileGlyph?.querySelector(".sr-only")?.textContent),
      heroChips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => clean(e.textContent)),
      heroGlyphClass: heroGlyph?.className ?? null,
      heroGlyphAria: heroGlyph?.getAttribute("aria-label") ?? null,
      heroGlyphTitle: heroGlyph?.getAttribute("title") ?? null,
      heroGlyphPlaceholder: heroGlyph?.querySelector(".seal-glyph__placeholder")?.textContent ?? null,
      chips: [...document.querySelectorAll(".summary-row .count-chip")].map((c) => clean(c.textContent)),
      cardClass: document.querySelector(".identity-card")?.className ?? null,
      tierChip: clean(document.querySelector(".identity-card .tier-chip")?.textContent),
      tierDescription: clean(document.querySelector(".identity-card .tier-description")?.textContent),
      provenanceLine: clean(document.querySelector(".identity-card .provenance-line")?.textContent),
      provenanceEmpty: clean(document.querySelector(".identity-card .provenance-empty")?.textContent),
      cczCount: document.querySelectorAll(".detail-panel .ccz-status").length,
      statusDescription: clean(document.querySelector(".detail-status-description")?.textContent),
    };
  });
  ok(
    "zh: 玊 tile is tier none with □ placeholder and localized aria/title",
    /strip-tile--tier-none/.test(noAsset.tileClass || "") &&
      noAsset.tileLabel === "玊" &&
      noAsset.tileTitle === "玊 → 玊 · 直接對應 · U+3D087 · 無字形" &&
      noAsset.tileSr === "直接對應，U+3D087，無字形" &&
      /seal-glyph--none/.test(noAsset.tileGlyphClass || "") &&
      noAsset.tileGlyphPlaceholder === "□" &&
      noAsset.tileGlyphAria === "U+3D087：無字形" &&
      noAsset.tileGlyphTitle === "字頭有傳世依據，但所鎖定版本沒有內建字形" &&
      noAsset.tileGlyphSr === "無字形",
    JSON.stringify(noAsset),
  );
  ok(
    "zh: 玊 summary and hero reflect no glyph asset",
    noAsset.chips.some((c) => c.includes("直接對應") && c.includes("1")) &&
      noAsset.chips.some((c) => c.includes("無字形") && c.includes("1")) &&
      noAsset.heroChips.join("|") === "直接對應|U+3D087" &&
      /seal-glyph--none/.test(noAsset.heroGlyphClass || "") &&
      noAsset.heroGlyphPlaceholder === "□" &&
      noAsset.heroGlyphAria === "U+3D087：無字形" &&
      noAsset.heroGlyphTitle === "字頭有傳世依據，但所鎖定版本沒有內建字形",
    JSON.stringify(noAsset),
  );
  ok(
    "zh: 玊 detail explains the missing glyph asset without inventing one",
    /identity-card--tier-none/.test(noAsset.cardClass || "") &&
      noAsset.tierChip === "無字形" &&
      noAsset.tierDescription === "歷史字頭見於 Unicode SealSources，但所鎖定來源（霞鶩篆書、開元小篆或漢典）均無內建字形。" &&
      noAsset.provenanceEmpty === "所鎖定來源（霞鶩篆書、開元小篆或漢典）均無字形。歷史字頭仍有傳世依據，只是欠缺字形。" &&
      noAsset.provenanceLine === "" &&
      noAsset.cczCount === 0 &&
      noAsset.statusDescription === "預設讀法直接對應到有傳世依據的小篆字頭。",
    JSON.stringify(noAsset),
  );
  await page.locator(".detail-panel").screenshot({ path: OUT + "zh-detail-noasset.png" });

  // --- About card & licence links (Chinese) ---------------------------------
  if (!(await page.locator(".about-card").evaluate((el) => el.hasAttribute("open")))) {
    await page.locator(".about-card summary").click();
    await page.waitForTimeout(180);
  }
  const about = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    return {
      open: document.querySelector(".about-card")?.hasAttribute("open"),
      headings: [...document.querySelectorAll(".about-grid > div > h3")].map((e) => clean(e.textContent)),
      text: clean(document.querySelector(".about-card")?.textContent),
      links: [...document.querySelectorAll(".about-links a")].map((a) => ({
        label: clean(a.textContent),
        href: a.getAttribute("href"),
      })),
      tiers: [...document.querySelectorAll(".about-grid > div:nth-child(3) li")].map((e) => clean(e.textContent)),
      dataText: clean(document.querySelector(".about-grid > div:nth-child(4) p")?.textContent),
    };
  });
  ok("zh: about card opens", about.open === true);
  eq(
    "zh: about headings are localized",
    about.headings,
    ["三個獨立層次", "各標記的含義", "字形審核等級", "資料與授權"],
  );
  ok(
    "zh: about content is localized and explains tiers/licences",
    /霞鶩篆書——所鎖定早期版本中的 165 個篆書區塊字形/.test(about.text || "") &&
      /開元小篆 · 暫定——自動對齊或尚未審批的描摹/.test(about.text || "") &&
      /漢典小篆 · 未經核驗——151 個補缺字形/.test(about.text || "") &&
      /不收錄任何人工智能生成字形/.test(about.text || "") &&
      about.tiers.some((t) => /151 個補缺字形/.test(t) && /漢典（zdic\.net）/.test(t)),
    JSON.stringify({ headings: about.headings, tiers: about.tiers }),
  );
  ok(
    "zh: about data paragraph is localized",
    /Unicode 授權條款 v3/.test(about.dataText || "") &&
      /OpenCC 小篆詞典，版本 553a897/.test(about.dataText || "") &&
      /霞鶩篆書（SIL OFL 1\.1）/.test(about.dataText || "") &&
      /開元小篆字體（SIL OFL 1\.1/.test(about.dataText || "") &&
      /漢典小篆補缺字形經/.test(about.dataText || "") &&
      /不收錄任何人工智能生成字形/.test(about.dataText || ""),
    about.dataText,
  );
  eq(
    "zh: licence link labels are localized",
    about.links.map((l) => l.label),
    ["Unicode 授權條款 v3", "OpenCC（Apache-2.0）", "霞鶩篆書 OFL 1.1", "開元小篆 OFL 1.1", "漢典小篆 CC0 1.0"],
  );
  const licenceChecks = await page.evaluate(async () => {
    const links = [...document.querySelectorAll(".about-links a")];
    const out = [];
    for (const link of links) {
      try {
        const res = await fetch(link.href);
        out.push({ label: link.textContent, href: link.getAttribute("href"), status: res.status, text: await res.text() });
      } catch (error) {
        out.push({ label: link.textContent, href: link.getAttribute("href"), error: String(error) });
      }
    }
    return out;
  });
  ok(
    "zh: five licence links return 200",
    licenceChecks.length === 5 && licenceChecks.every((l) => l.status === 200),
    JSON.stringify(licenceChecks.map((l) => [l.label, l.status])),
  );
  ok(
    "zh: licence link contents match",
    /UNICODE LICENSE V3/.test(licenceChecks[0]?.text || "") &&
      /Apache License/.test(licenceChecks[1]?.text || "") &&
      /SIL Open Font License/i.test(licenceChecks[2]?.text || "") &&
      /SIL Open Font License/i.test(licenceChecks[3]?.text || "") &&
      /CC0 1\.0 Universal/.test(licenceChecks[4]?.text || ""),
    JSON.stringify(licenceChecks.map((l) => l.text?.slice(0, 30))),
  );
  const kaiyuanText = licenceChecks[3]?.text || "";
  ok(
    "zh: Kaiyuan licence is official OFL 1.1 with upstream copyright line and addendum",
    kaiyuanText.startsWith(
      "Copyright (c) 2026 Kaiyuan Small Seal Font Contributors\n(https://github.com/frankslin/kaiyuan-small-seal-font)\n\nThis Font Software is licensed under the SIL Open Font License, Version 1.1.",
    ) &&
      kaiyuanText.includes("SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007") &&
      kaiyuanText.includes("PERMISSION & CONDITIONS") &&
      kaiyuanText.includes("TERMINATION") &&
      kaiyuanText.includes("Addendum — Seal Atlas (2026-12-25)") &&
      kaiyuanText.includes("1d361a8f8e8ce6e68457dcd93fb56e162e6baa3bbb7e7573a290d44399f6b57e") &&
      !kaiyuanText.includes("<copyright holder>"),
    JSON.stringify({ head: kaiyuanText.slice(0, 80), len: kaiyuanText.length }),
  );
  const zdicText = licenceChecks[4]?.text || "";
  ok(
    "zh: Zdic licence file records CC0 terms, mirror pin and scope",
    zdicText.includes("CC0 1.0 Universal") &&
      zdicText.includes("changweihua/hanzi-glyphs-svg") &&
      zdicText.includes("0760adbb5ec94dca127dcffbdafcc94321e026dd") &&
      zdicText.includes("only the 151 glyphs/seal/<cp>.svg files listed in") &&
      zdicText.includes("seal-atlas-zdic.woff2") &&
      zdicText.includes("https://www.zdic.net/terms/"),
    JSON.stringify({ head: zdicText.slice(0, 80), len: zdicText.length }),
  );
  await page.locator(".about-card").screenshot({ path: OUT + "zh-about.png" });
  await page.locator(".about-card summary").click();
  await page.waitForTimeout(150);

  // --- Empty input state (Chinese) ------------------------------------------
  await page.locator(".input-card .btn--ghost").click();
  await page.waitForTimeout(220);
  const empty = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    return {
      textarea: document.querySelector("textarea")?.value,
      stripEmpty: clean(document.querySelector(".strip-empty p")?.textContent),
      summary: clean(document.querySelector(".result-card .result-head .card__hint")?.textContent),
      detailEmpty: clean(document.querySelector(".detail-empty p")?.textContent),
      detailEyebrow: clean(document.querySelector(".detail-panel__title .eyebrow")?.textContent),
      detailTitle: clean(document.querySelector(".detail-panel__title h2")?.textContent),
      tiles: document.querySelectorAll(".strip-tile").length,
      chips: document.querySelectorAll(".summary-row .count-chip").length,
      copyDisabled: [...document.querySelectorAll(".result-actions button")].slice(0, 2).every((b) => b.disabled),
      copyLabels: [...document.querySelectorAll(".result-actions button")].map((b) => clean(b.textContent)),
    };
  });
  ok(
    "zh: empty input state shows localized strip/detail guidance",
    empty.textarea === "" &&
      empty.stripEmpty === "在上方輸入中文，或選擇一則示例以查看小篆字條。" &&
      empty.summary === "字條會隨着輸入即時更新。" &&
      empty.detailEmpty === "輸入中文以解析小篆字形，然後點選字條中的任一字形，查看其歷史字頭、文獻見證與替代讀法。" &&
      empty.detailEyebrow === "檢視面板" &&
      empty.detailTitle === "字頭詳情" &&
      empty.tiles === 0 &&
      empty.chips === 0 &&
      empty.copyDisabled &&
      empty.copyLabels.join("|") === "複製小篆文字|複製讀法|複製連結|列印／儲存 PDF",
    JSON.stringify(empty),
  );

  // Restore default preset for the English suite.
  await selectPreset(page, 0);
  await page.waitForTimeout(100);
}
