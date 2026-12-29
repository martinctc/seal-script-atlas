import {
  HUANG,
  OUT,
  clickTile,
  eq as libEq,
  makePage,
  ok as libOk,
  selectPreset,
  switchLang,
} from "./e2e-lib.mjs";

export async function runMobile(browser, report) {
  const ok = (name, pass, detail = "") => libOk(report, name, pass, detail);
  const eq = (name, actual, expected) => libEq(report, name, actual, expected);

  const mobile = await makePage(browser, report, { viewport: { width: 390, height: 844 } });
  const mobileZh = await mobile.evaluate(() => {
    const rect = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        left: Math.round(r.left),
        right: Math.round(r.right),
        top: Math.round(r.top),
        bottom: Math.round(r.bottom),
        w: Math.round(r.width),
        h: Math.round(r.height),
      };
    };
    return {
      title: document.title,
      htmlLang: document.documentElement.lang,
      appLang: document.querySelector(".app")?.getAttribute("data-lang"),
      overflow: {
        doc: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        win: window.innerWidth,
      },
      tiles: document.querySelectorAll(".strip-tile").length,
      fonts: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
      detailTop: Math.round(document.querySelector(".detail-panel")?.getBoundingClientRect().top ?? -1),
      resultTop: Math.round(document.querySelector(".result-card")?.getBoundingClientRect().top ?? -1),
      langGroup: rect(document.querySelector(".lang-toggle")),
      langButtons: [...document.querySelectorAll(".lang-toggle__btn")].map((b) => ({
        text: b.textContent.trim(),
        ...rect(b),
      })),
      topButtons: [...document.querySelectorAll(".result-actions button")].map((b) => ({
        text: b.textContent.trim(),
        ...rect(b),
      })),
      selected: document.querySelector(".strip-tile.is-selected .strip-tile__reading")?.textContent ?? null,
    };
  });
  ok(
    "mobile zh: no horizontal overflow",
    mobileZh.overflow.doc <= mobileZh.overflow.win &&
      mobileZh.overflow.body <= mobileZh.overflow.win,
    JSON.stringify(mobileZh.overflow),
  );
  eq("mobile zh: Chinese title and lang", [mobileZh.title, mobileZh.htmlLang, mobileZh.appLang], [
    "小篆圖譜 — 傳世小篆查字工具",
    "zh-Hant",
    "zh",
  ]);
  eq("mobile zh: renders 32 tiles", mobileZh.tiles, 32);
  ok(
    "mobile zh: loaded webfonts",
    mobileZh.fonts.length >= 2 &&
      mobileZh.fonts.includes("Seal Atlas LXGW") &&
      mobileZh.fonts.includes("Seal Atlas Reviewed") &&
      mobileZh.fonts.includes("Seal Atlas Provisional") &&
      !mobileZh.fonts.includes("Seal Atlas Zdic"),
    JSON.stringify(mobileZh.fonts),
  );
  ok(
    "mobile zh: language toggle fits inside the viewport",
    mobileZh.langGroup &&
      mobileZh.langGroup.left >= 0 &&
      mobileZh.langGroup.right <= mobileZh.overflow.win &&
      mobileZh.langButtons.length === 2 &&
      mobileZh.langButtons.every((b) => b.left >= 0 && b.right <= mobileZh.overflow.win && b.w > 0 && b.h > 0) &&
      mobileZh.langButtons.map((b) => b.text).join("|") === "中文|English",
    JSON.stringify({ group: mobileZh.langGroup, buttons: mobileZh.langButtons }),
  );
  ok(
    "mobile zh: selected default tile is the variant 荒→𮎰",
    mobileZh.selected === "荒→𮎰",
    mobileZh.selected,
  );
  await mobile.screenshot({ path: OUT + "mobile-zh-top.png", fullPage: false });
  await mobile.screenshot({ path: OUT + "mobile-zh-full.png", fullPage: true });

  // zh mobile: 歧義與缺字, select 皇 (zdic), long hashes must not overflow
  await selectPreset(mobile, 1);
  await clickTile(mobile, ".strip-tile", 0);
  const mobileZhHuang = await mobile.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    return {
      tile: document.querySelector(".strip-tile .seal-glyph--zdic")?.textContent ?? null,
      badge: document.querySelector(".strip-tile .tile-badge--zdic")?.textContent ?? null,
      fonts: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
      overflow: {
        doc: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        win: window.innerWidth,
      },
      hashes: [...document.querySelectorAll(".zdic-hash")].map((e) => ({
        text: e.textContent,
        w: Math.round(e.getBoundingClientRect().width),
        sw: e.scrollWidth,
      })),
      hero: document.querySelector(".detail-hero")?.className,
      heroGlyph: document.querySelector(".detail-hero__glyph .seal-glyph")?.textContent ?? null,
      heroChips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => clean(e.textContent)),
      tierChip: clean(document.querySelector(".identity-card .tier-chip")?.textContent),
      detailText: document.querySelector(".detail-panel")?.innerText ?? "",
    };
  });
  ok(
    "mobile zh: loads and renders the 皇 zdic glyph with no horizontal overflow",
    mobileZhHuang.tile === HUANG &&
      mobileZhHuang.badge === "Z" &&
      mobileZhHuang.fonts.includes("Seal Atlas Zdic") &&
      mobileZhHuang.overflow.doc <= mobileZhHuang.overflow.win &&
      mobileZhHuang.overflow.body <= mobileZhHuang.overflow.win &&
      /detail-hero--direct/.test(mobileZhHuang.hero || "") &&
      mobileZhHuang.heroGlyph === HUANG &&
      mobileZhHuang.heroChips.join("|") === "直接對應|U+3D06C" &&
      mobileZhHuang.tierChip === "漢典小篆 · 未經核驗",
    JSON.stringify(mobileZhHuang),
  );
  ok(
    "mobile zh: 漢典 provenance hashes wrap inside the panel",
    mobileZhHuang.hashes.length === 2 &&
      mobileZhHuang.hashes.every((h) => h.sw <= Math.ceil(h.w) + 1),
    JSON.stringify(mobileZhHuang.hashes),
  );
  await mobile.screenshot({ path: OUT + "mobile-zh-huang.png", fullPage: true });

  // zh mobile: context tile 了
  await mobile.locator(".strip-tile--context").first().click();
  await mobile.waitForTimeout(260);
  const mobileZhContext = await mobile.evaluate(() => ({
    overflow: { doc: document.documentElement.scrollWidth, win: window.innerWidth },
    hero: document.querySelector(".detail-hero")?.className,
    heroChips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => e.textContent.replace(/\s+/g, " ").trim()),
    detailTop: Math.round(document.querySelector(".detail-panel")?.getBoundingClientRect().top ?? -1),
    scrollY: Math.round(window.scrollY),
  }));
  ok(
    "mobile zh: detail for 了 is context and no overflow after selection",
    /detail-hero--context/.test(mobileZhContext.hero || "") &&
      mobileZhContext.overflow.doc <= mobileZhContext.overflow.win &&
      mobileZhContext.heroChips.join("|") === "需要語境|U+3FBC4",
    JSON.stringify(mobileZhContext),
  );
  await mobile.screenshot({ path: OUT + "mobile-zh-context.png", fullPage: true });

  // Switch to English on mobile while the context cell is selected.
  await switchLang(mobile, "en");
  const mobileEnContext = await mobile.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const rect = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) };
    };
    return {
      title: document.title,
      htmlLang: document.documentElement.lang,
      appLang: document.querySelector(".app")?.getAttribute("data-lang"),
      overflow: { doc: document.documentElement.scrollWidth, body: document.body.scrollWidth, win: window.innerWidth },
      switchLabel: clean(document.querySelector(".switch__label")?.textContent),
      summary: clean(document.querySelector(".result-card .result-head .card__hint")?.textContent),
      hero: document.querySelector(".detail-hero")?.className,
      heroChips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => clean(e.textContent)),
      langGroup: rect(document.querySelector(".lang-toggle")),
      langButtons: [...document.querySelectorAll(".lang-toggle__btn")].map((b) => ({
        text: clean(b.textContent),
        ...rect(b),
      })),
      body: document.body.innerText,
    };
  });
  ok(
    "mobile en: live switch to English updates title/toggle/context detail without overflow",
    mobileEnContext.title === "Seal Script Atlas — Small Seal character atlas" &&
      mobileEnContext.htmlLang === "en" &&
      mobileEnContext.appLang === "en" &&
      mobileEnContext.overflow.doc <= mobileEnContext.overflow.win &&
      mobileEnContext.overflow.body <= mobileEnContext.overflow.win &&
      mobileEnContext.switchLabel === "Show provisional & unverified" &&
      mobileEnContext.summary === "11 seal glyphs for 14 character positions." &&
      /detail-hero--context/.test(mobileEnContext.hero || "") &&
      mobileEnContext.heroChips.join("|") === "Context needed|U+3FBC4" &&
      mobileEnContext.langButtons.map((b) => b.text).join("|") === "中文|English" &&
      mobileEnContext.langGroup &&
      mobileEnContext.langGroup.left >= 0 &&
      mobileEnContext.langGroup.right <= mobileEnContext.overflow.win &&
      mobileEnContext.langButtons.every((b) => b.left >= 0 && b.right <= mobileEnContext.overflow.win && b.w > 0 && b.h > 0) &&
      !mobileEnContext.body.includes("漢典") &&
      !mobileEnContext.body.includes("汉典"),
    JSON.stringify({ ...mobileEnContext, body: undefined }),
  );
  await mobile.screenshot({ path: OUT + "mobile-en-context.png", fullPage: true });

  // English mobile default preset
  await selectPreset(mobile, 0);
  const mobileEn = await mobile.evaluate(() => ({
    overflow: { doc: document.documentElement.scrollWidth, body: document.body.scrollWidth, win: window.innerWidth },
    tiles: document.querySelectorAll(".strip-tile").length,
    fonts: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
    title: document.title,
    selected: document.querySelector(".strip-tile.is-selected .strip-tile__reading")?.textContent ?? null,
    firstTitle: document.querySelector(".strip-tile")?.getAttribute("title") ?? null,
    summary: (document.querySelector(".result-card .result-head .card__hint")?.textContent || "").replace(/\s+/g, " ").trim(),
  }));
  ok(
    "mobile en: default preset has no overflow, 32 tiles and English labels",
    mobileEn.overflow.doc <= mobileEn.overflow.win &&
      mobileEn.overflow.body <= mobileEn.overflow.win &&
      mobileEn.tiles === 32 &&
      mobileEn.title === "Seal Script Atlas — Small Seal character atlas" &&
      mobileEn.selected === "荒→𮎰" &&
      mobileEn.firstTitle === "天 → 天 · Direct match · U+3D003 · LXGW Seal" &&
      mobileEn.summary === "32 seal glyphs for 32 character positions." &&
      mobileEn.fonts.includes("Seal Atlas LXGW") &&
      mobileEn.fonts.includes("Seal Atlas Reviewed") &&
      mobileEn.fonts.includes("Seal Atlas Provisional"),
    JSON.stringify(mobileEn),
  );
  await mobile.screenshot({ path: OUT + "mobile-en-top.png", fullPage: false });
  await mobile.screenshot({ path: OUT + "mobile-en-full.png", fullPage: true });

  // English mobile: ambiguity + 皇 zdic, then context tile
  await selectPreset(mobile, 1);
  await clickTile(mobile, ".strip-tile", 0);
  const mobileEnHuang = await mobile.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    return {
      tile: document.querySelector(".strip-tile .seal-glyph--zdic")?.textContent ?? null,
      badge: document.querySelector(".strip-tile .tile-badge--zdic")?.textContent ?? null,
      fonts: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
      overflow: { doc: document.documentElement.scrollWidth, body: document.body.scrollWidth, win: window.innerWidth },
      hashes: [...document.querySelectorAll(".zdic-hash")].map((e) => ({
        text: e.textContent,
        w: Math.round(e.getBoundingClientRect().width),
        sw: e.scrollWidth,
      })),
      hero: document.querySelector(".detail-hero")?.className,
      heroChips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => clean(e.textContent)),
      tierChip: clean(document.querySelector(".identity-card .tier-chip")?.textContent),
      detailText: document.querySelector(".detail-panel")?.innerText ?? "",
      missingPlaceholder: document.querySelector(".strip-tile--missing .strip-placeholder")?.textContent ?? null,
      zdicTitle: document.querySelector(".strip-tile")?.getAttribute("title") ?? null,
    };
  });
  ok(
    "mobile en: loads and renders 皇 zdic glyph, ∅ missing placeholder, no overflow",
    mobileEnHuang.tile === HUANG &&
      mobileEnHuang.badge === "Z" &&
      mobileEnHuang.fonts.includes("Seal Atlas Zdic") &&
      mobileEnHuang.overflow.doc <= mobileEnHuang.overflow.win &&
      mobileEnHuang.overflow.body <= mobileEnHuang.overflow.win &&
      /detail-hero--direct/.test(mobileEnHuang.hero || "") &&
      mobileEnHuang.heroChips.join("|") === "Direct match|U+3D06C" &&
      mobileEnHuang.tierChip === "Zdic · unverified" &&
      mobileEnHuang.missingPlaceholder === "∅" &&
      mobileEnHuang.zdicTitle === "皇 → 皇 · Direct match · U+3D06C · Zdic · unverified · phrase: 皇后" &&
      !mobileEnHuang.detailText.includes("漢典") &&
      !mobileEnHuang.detailText.includes("汉典"),
    JSON.stringify(mobileEnHuang),
  );
  ok(
    "mobile en: Zdic provenance hashes wrap inside the panel",
    mobileEnHuang.hashes.length === 2 &&
      mobileEnHuang.hashes.every((h) => h.sw <= Math.ceil(h.w) + 1),
    JSON.stringify(mobileEnHuang.hashes),
  );
  await mobile.screenshot({ path: OUT + "mobile-en-huang.png", fullPage: true });

  await mobile.locator(".strip-tile--context").first().click();
  await mobile.waitForTimeout(260);
  const mobileEnContext2 = await mobile.evaluate(() => ({
    overflow: { doc: document.documentElement.scrollWidth, win: window.innerWidth },
    hero: document.querySelector(".detail-hero")?.className,
    heroChips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => e.textContent.replace(/\s+/g, " ").trim()),
  }));
  ok(
    "mobile en: detail for 了 is context and no overflow after selection",
    /detail-hero--context/.test(mobileEnContext2.hero || "") &&
      mobileEnContext2.overflow.doc <= mobileEnContext2.overflow.win &&
      mobileEnContext2.heroChips.join("|") === "Context needed|U+3FBC4",
    JSON.stringify(mobileEnContext2),
  );

  await mobile.context().close();
}
