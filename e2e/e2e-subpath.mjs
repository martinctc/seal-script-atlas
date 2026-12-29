import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import {
  DIST,
  HUANG,
  eq as libEq,
  makePage,
  ok as libOk,
  selectPreset,
  switchLang,
} from "./e2e-lib.mjs";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json",
};

export async function runSubpath(browser, report) {
  const ok = (name, pass, detail = "") => libOk(report, name, pass, detail);
  const eq = (name, actual, expected) => libEq(report, name, actual, expected);

  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (!urlPath.startsWith("/atlas/")) {
      res.writeHead(404);
      res.end("not under /atlas/");
      return;
    }
    const rel = urlPath.slice("/atlas/".length) || "index.html";
    const root = path.resolve(DIST);
    const file = path.resolve(root, rel);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      res.end("missing " + rel);
      return;
    }
    res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const subUrl = `http://127.0.0.1:${port}/atlas/`;
  let subPage;
  try {
    subPage = await makePage(browser, report, { viewport: { width: 1280, height: 900 }, url: subUrl });
    const subInfo = await subPage.evaluate((base) => {
      const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
      const icon = document.querySelector("link[rel=icon]");
      return {
        title: document.title,
        htmlLang: document.documentElement.lang,
        appLang: document.querySelector(".app")?.getAttribute("data-lang"),
        tiles: document.querySelectorAll(".strip-tile").length,
        glyph: document.querySelector(".strip-tile .seal-glyph")?.textContent ?? null,
        fonts: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
        iconHrefAttr: icon?.getAttribute("href") ?? null,
        iconResolved: icon?.href ?? null,
        iconUnderBase: (icon?.href ?? "").startsWith(base),
        langButtons: [...document.querySelectorAll(".lang-toggle__btn")].map((b) => clean(b.textContent)),
        overflow: { doc: document.documentElement.scrollWidth, win: window.innerWidth },
      };
    }, subUrl);
    ok(
      "subpath zh: loads Chinese default, 32 tiles, webfonts and icon under /atlas/",
      subInfo.title === "小篆圖譜 — 傳世小篆查字工具" &&
        subInfo.htmlLang === "zh-Hant" &&
        subInfo.appLang === "zh" &&
        subInfo.tiles === 32 &&
        Boolean(subInfo.glyph) &&
        subInfo.fonts.includes("Seal Atlas LXGW") &&
        subInfo.fonts.includes("Seal Atlas Reviewed") &&
        subInfo.iconHrefAttr === "./favicon.svg" &&
        subInfo.iconUnderBase &&
        subInfo.iconResolved.startsWith(subUrl) &&
        subInfo.langButtons.join("|") === "中文|English" &&
        subInfo.overflow.doc <= subInfo.overflow.win,
      JSON.stringify(subInfo),
    );
    const subZhLicence = await subPage.evaluate(async () => {
      const link = document.querySelector(".about-links a");
      const res = await fetch(link.href);
      return { label: link.textContent, href: link.getAttribute("href"), resolved: link.href, status: res.status };
    });
    ok(
      "subpath zh: licence links resolve under /atlas/",
      subZhLicence.href === "./licenses/Unicode-LICENSE-v3.txt" &&
        subZhLicence.resolved.startsWith(subUrl) &&
        subZhLicence.status === 200 &&
        subZhLicence.label === "Unicode 授權條款 v3",
      JSON.stringify(subZhLicence),
    );

    await selectPreset(subPage, 1);
    const subZ = await subPage.evaluate(async () => {
      const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
      const glyph = document.querySelector(".strip-tile .seal-glyph--zdic");
      const tile = document.querySelector(".strip-tile");
      const link = [...document.querySelectorAll(".about-links a")].find((a) =>
        /Zdic|漢典/.test(a.getAttribute("href") || ""),
      );
      let status = 0;
      if (link) status = (await fetch(link.href)).status;
      return {
        text: glyph?.textContent ?? null,
        font: glyph ? getComputedStyle(glyph).fontFamily : null,
        fonts: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
        badge: tile?.querySelector(".tile-badge--zdic")?.textContent ?? null,
        tileTitle: tile?.getAttribute("title") ?? null,
        licenceLabel: clean(link?.textContent),
        licenceHref: link?.getAttribute("href") ?? null,
        licenceResolved: link?.href ?? null,
        licenceStatus: status,
        detailText: document.querySelector(".detail-panel")?.innerText ?? "",
      };
    });
    ok(
      "subpath zh: loads the 漢典 webfont and resolves the Zdic licence under /atlas/",
      subZ.text === HUANG &&
        /Seal Atlas Zdic/.test(subZ.font || "") &&
        subZ.fonts.includes("Seal Atlas Zdic") &&
        subZ.badge === "Z" &&
        subZ.tileTitle === "皇 → 皇 · 直接對應 · U+3D06C · 漢典小篆 · 未經核驗 · 詞組：皇后" &&
        subZ.licenceLabel === "漢典小篆 CC0 1.0" &&
        subZ.licenceHref === "./licenses/Zdic-CC0.txt" &&
        (subZ.licenceResolved || "").startsWith(subUrl) &&
        subZ.licenceStatus === 200,
      JSON.stringify(subZ),
    );

    // Switch to English under the sub-path; keep focus on 皇 and verify relative assets + labels.
    await subPage.locator(".strip-tile").first().click();
    await subPage.waitForTimeout(250);
    await switchLang(subPage, "en");
    const subEn = await subPage.evaluate(async (base) => {
      const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
      const glyph = document.querySelector(".strip-tile .seal-glyph--zdic");
      const tile = document.querySelector(".strip-tile");
      const links = [...document.querySelectorAll(".about-links a")];
      const fetched = [];
      for (const link of links) {
        const res = await fetch(link.href);
        fetched.push({
          label: clean(link.textContent),
          href: link.getAttribute("href"),
          resolved: link.href,
          underBase: link.href.startsWith(base),
          status: res.status,
        });
      }
      return {
        title: document.title,
        htmlLang: document.documentElement.lang,
        appLang: document.querySelector(".app")?.getAttribute("data-lang"),
        langButtons: [...document.querySelectorAll(".lang-toggle__btn")].map((b) => clean(b.textContent)),
        text: glyph?.textContent ?? null,
        font: glyph ? getComputedStyle(glyph).fontFamily : null,
        fonts: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
        badge: tile?.querySelector(".tile-badge--zdic")?.textContent ?? null,
        tileTitle: tile?.getAttribute("title") ?? null,
        heroChips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => clean(e.textContent)),
        tierChip: clean(document.querySelector(".identity-card .tier-chip")?.textContent),
        detailText: document.querySelector(".detail-panel")?.innerText ?? "",
        links: fetched,
      };
    }, subUrl);
    ok(
      "subpath en: live switch keeps 皇 zdic glyph, updates English title/toggle/labels",
      subEn.title === "Seal Script Atlas — Small Seal character atlas" &&
        subEn.htmlLang === "en" &&
        subEn.appLang === "en" &&
        subEn.langButtons.join("|") === "中文|English" &&
        subEn.text === HUANG &&
        /Seal Atlas Zdic/.test(subEn.font || "") &&
        subEn.fonts.includes("Seal Atlas Zdic") &&
        subEn.badge === "Z" &&
        subEn.tileTitle === "皇 → 皇 · Direct match · U+3D06C · Zdic · unverified · phrase: 皇后" &&
        subEn.heroChips.join("|") === "Direct match|U+3D06C" &&
        subEn.tierChip === "Zdic · unverified" &&
        !subEn.detailText.includes("漢典") &&
        !subEn.detailText.includes("汉典"),
      JSON.stringify({ ...subEn, detailText: undefined }),
    );
    eq(
      "subpath en: English licence labels",
      subEn.links.map((l) => l.label),
      ["Unicode License v3", "OpenCC Apache-2.0", "LXGW Seal OFL 1.1", "Kaiyuan OFL 1.1", "Zdic CC0 1.0"],
    );
    ok(
      "subpath en: all licence links resolve under /atlas/ with status 200",
      subEn.links.length === 5 &&
        subEn.links.every((l) => l.underBase && l.status === 200 && (l.resolved || "").startsWith(subUrl)) &&
        subEn.links[4].href === "./licenses/Zdic-CC0.txt",
      JSON.stringify(subEn.links),
    );

    await selectPreset(subPage, 0);
    const subEnDefault = await subPage.evaluate(() => ({
      tiles: document.querySelectorAll(".strip-tile").length,
      summary: (document.querySelector(".result-card .result-head .card__hint")?.textContent || "").replace(/\s+/g, " ").trim(),
      firstTitle: document.querySelector(".strip-tile")?.getAttribute("title") ?? null,
      overflow: { doc: document.documentElement.scrollWidth, win: window.innerWidth },
      fonts: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
    }));
    ok(
      "subpath en: default preset loads 32 tiles and fonts under /atlas/",
      subEnDefault.tiles === 32 &&
        subEnDefault.summary === "32 seal glyphs for 32 character positions." &&
        subEnDefault.firstTitle === "天 → 天 · Direct match · U+3D003 · LXGW Seal" &&
        subEnDefault.overflow.doc <= subEnDefault.overflow.win &&
        subEnDefault.fonts.includes("Seal Atlas LXGW"),
      JSON.stringify(subEnDefault),
    );
  } finally {
    if (subPage) await subPage.context().close().catch(() => {});
    await new Promise((resolve) => server.close(resolve));
  }
}
