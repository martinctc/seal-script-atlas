import {
  APP_URL,
  eq as libEq,
  fillInput,
  makePage,
  ok as libOk,
  switchLang,
  toggleProvisional,
} from "./e2e-lib.mjs";

function shareUrl(params) {
  const url = new URL(APP_URL);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) url.searchParams.set(key, value);
  }
  return url.toString();
}

export async function runExtras(browser, report) {
  const ok = (name, pass, detail = "") => libOk(report, name, pass, detail);
  const eq = (name, actual, expected) => libEq(report, name, actual, expected);

  // --- Shareable URL state, copy link and print -----------------------------
  const page = await makePage(browser, report, {
    url: shareUrl({ text: "玉", lang: "en", prov: "0", cell: "t0:0" }),
  });
  const shared = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const switchInput = document.querySelector(".switch input");
    return {
      title: document.title,
      htmlLang: document.documentElement.lang,
      appLang: document.querySelector(".app")?.getAttribute("data-lang"),
      textarea: document.querySelector("textarea")?.value,
      toggleChecked: switchInput?.checked ?? null,
      toggleLabel: clean(document.querySelector(".switch__label")?.textContent),
      selected: clean(document.querySelector(".strip-tile.is-selected .strip-tile__reading")?.textContent),
      heroChips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => clean(e.textContent)),
      url: window.location.href,
    };
  });
  ok(
    "share: URL restores text, language and provisional toggle",
    shared.title === "Seal Script Atlas — Small Seal character atlas" &&
      shared.htmlLang === "en" &&
      shared.appLang === "en" &&
      shared.textarea === "玉" &&
      shared.toggleChecked === false &&
      shared.toggleLabel === "Show provisional & unverified" &&
      shared.selected === "玉" &&
      shared.heroChips.join("|") === "Direct match|U+3D06D",
    JSON.stringify(shared),
  );

  // Edit input and toggle provisional back on: URL updates via replaceState,
  // selection clears and default toggle state drops out of the query string.
  await switchLang(page, "zh");
  await toggleProvisional(page);
  await fillInput(page, "天地");
  const afterEdit = await page.evaluate(() => ({
    url: window.location.href,
    search: window.location.search,
    textarea: document.querySelector("textarea")?.value,
    selected: document.querySelector(".strip-tile.is-selected .strip-tile__reading")?.textContent ?? null,
  }));
  const afterParams = new URL(afterEdit.url).searchParams;
  ok(
    "share: editing updates the shareable URL and clears transient selection",
    afterEdit.textarea === "天地" &&
      afterParams.get("text") === "天地" &&
      afterParams.get("lang") === null &&
      afterParams.get("cell") === null &&
      afterParams.get("prov") === null &&
      afterEdit.selected === "天",
    JSON.stringify(afterEdit),
  );

  await page.getByRole("button", { name: "複製連結" }).click();
  await page.waitForTimeout(180);
  const copiedLink = await page.evaluate(async () => ({
    clipboard: await navigator.clipboard.readText(),
    button: [...document.querySelectorAll(".result-actions button")].map((b) => b.textContent.trim()),
  }));
  ok(
    "share: Copy link copies the current URL and shows localized feedback",
    copiedLink.clipboard === afterEdit.url &&
      copiedLink.button.includes("已複製連結 ✓"),
    JSON.stringify(copiedLink),
  );

  await page.evaluate(() => {
    window.__printCalls = 0;
    window.print = () => {
      window.__printCalls += 1;
    };
  });
  await page.getByRole("button", { name: "列印／儲存 PDF" }).click();
  eq("share: Print button invokes the browser print dialog", await page.evaluate(() => window.__printCalls), 1);

  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  const reloaded = await page.evaluate(() => ({
    textarea: document.querySelector("textarea")?.value,
    appLang: document.querySelector(".app")?.getAttribute("data-lang"),
    selected: document.querySelector(".strip-tile.is-selected .strip-tile__reading")?.textContent ?? null,
  }));
  ok(
    "share: reload restores the edited input from the URL",
    reloaded.textarea === "天地" && reloaded.appLang === "zh" && reloaded.selected === "天",
    JSON.stringify(reloaded),
  );

  // Malformed share parameters fall back to defaults without throwing.
  const bad = await makePage(browser, report, {
    url: shareUrl({ lang: "fr", cell: "bogus", prov: "zz", text: undefined }),
  });
  const badState = await bad.evaluate(() => ({
    title: document.title,
    appLang: document.querySelector(".app")?.getAttribute("data-lang"),
    textarea: document.querySelector("textarea")?.value,
    tiles: document.querySelectorAll(".strip-tile").length,
  }));
  ok(
    "share: invalid URL parameters fall back to the Chinese default state",
    badState.title === "小篆圖譜 — 傳世小篆查字工具" &&
      badState.appLang === "zh" &&
      badState.tiles === 32 &&
      badState.textarea.startsWith("天地玄黃，宇宙洪荒。"),
    JSON.stringify(badState),
  );
  await bad.context().close();
  await page.context().close();

  // --- Accessibility: skip link, focus target and live regions --------------
  const a11y = await makePage(browser, report, { viewport: { width: 1280, height: 900 } });
  await a11y.keyboard.press("Tab");
  const firstFocus = await a11y.evaluate(() => ({
    className: document.activeElement?.className ?? "",
    text: document.activeElement?.textContent?.trim() ?? "",
  }));
  await a11y.keyboard.press("Enter");
  await a11y.waitForTimeout(120);
  const skipped = await a11y.evaluate(() => ({
    hash: window.location.hash,
    activeId: document.activeElement?.id ?? "",
    liveSummary: document.querySelector(".result-head .card__hint")?.getAttribute("aria-live") ?? null,
    liveStatus: document.querySelector(".result-card [role=status]")?.getAttribute("aria-live") ?? null,
  }));
  ok(
    "a11y: skip link is the first Tab stop and moves focus to the main workspace",
    firstFocus.className === "skip-link" &&
      firstFocus.text === "跳至主要內容" &&
      skipped.hash === "#workspace" &&
      skipped.activeId === "workspace" &&
      skipped.liveSummary === "polite" &&
      skipped.liveStatus === "polite",
    JSON.stringify({ firstFocus, skipped }),
  );
  await a11y.context().close();
}

/**
 * Simulate a broken webfont deployment: the browser receives a 200 response
 * with an invalid font body. The app must show an explicit alert and labelled
 * placeholders instead of passing a system-font lookalike off as seal script.
 */
export async function runFontFailure(browser, report) {
  const ok = (name, pass, detail = "") => libOk(report, name, pass, detail);
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const brokenFonts = /\/fonts\/[^/]+\.woff2/;
  await context.route(brokenFonts, (route) =>
    route.fulfill({
      status: 200,
      contentType: "font/woff2",
      headers: { "cache-control": "no-store" },
      body: "not a valid woff2 font",
    }),
  );
  const page = await context.newPage();
  try {
    await page.goto(APP_URL, { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
    const broken = await page.evaluate(() => {
      const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
      const errors = [...document.querySelectorAll(".strip-tile .seal-glyph--font-error")];
      const normal = [...document.querySelectorAll(".strip-tile .seal-glyph")].filter(
        (el) => !el.classList.contains("seal-glyph--font-error"),
      );
      const alert = document.querySelector(".font-alert");
      return {
        alertText: clean(alert?.textContent),
        alertRole: alert?.getAttribute("role") ?? null,
        alertButtons: [...(alert?.querySelectorAll("button") ?? [])].map((b) => clean(b.textContent)),
        errorCount: errors.length,
        normalCount: normal.length,
        placeholders: errors.map((e) => clean(e.querySelector(".seal-glyph__placeholder")?.textContent)),
        aria: errors[0]?.getAttribute("aria-label") ?? null,
        title: errors[0]?.getAttribute("title") ?? null,
        sr: clean(errors[0]?.querySelector(".sr-only")?.textContent),
        tileTitles: [...document.querySelectorAll(".strip-tile")].slice(0, 3).map((t) => t.getAttribute("title")),
      };
    });
    ok(
      "font failure: shows an explicit alert with retry instead of silent fallback",
      broken.alertRole === "alert" &&
        /網頁字體載入失敗/.test(broken.alertText || "") &&
        /霞鶩篆書/.test(broken.alertText || "") &&
        broken.alertButtons.join("|") === "重試載入字體",
      JSON.stringify({ alertText: broken.alertText, role: broken.alertRole, buttons: broken.alertButtons }),
    );
    ok(
      "font failure: affected glyphs become labelled placeholders, never system-font impostors",
      broken.errorCount === 32 &&
        broken.normalCount === 0 &&
        broken.placeholders.every((p) => ["L", "R", "Z", "P"].includes(p)) &&
        broken.placeholders.filter((p) => p === "L").length === 12 &&
        broken.placeholders.filter((p) => p === "R").length === 5 &&
        broken.placeholders.filter((p) => p === "P").length === 15 &&
        /字體載入失敗/.test(broken.aria || "") &&
        broken.title === "網頁字體載入失敗；不以系統字體冒充小篆字形" &&
        broken.sr === "字體載入失敗" &&
        broken.tileTitles.every((t) => /霞鶩篆書|開元小篆/.test(t || "")),
      JSON.stringify(broken),
    );

    await page.getByRole("button", { name: "重試載入字體" }).click();
    await page.waitForTimeout(1000);
    const retried = await page.evaluate(() => ({
      alertPresent: Boolean(document.querySelector(".font-alert")),
      errorCount: document.querySelectorAll(".strip-tile .seal-glyph--font-error").length,
      fonts: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
      firstGlyphClass: document.querySelector(".strip-tile .seal-glyph")?.className ?? null,
    }));
    ok(
      "font failure: retry only clears placeholders when fonts genuinely load again",
      retried.alertPresent === true && retried.errorCount === 32 && retried.fonts.length === 0,
      JSON.stringify(retried),
    );

    // Remove the fault injection and retry again: real fonts should now load.
    await context.unroute(brokenFonts);
    await page.getByRole("button", { name: "重試載入字體" }).click();
    await page.waitForTimeout(1200);
    await page.evaluate(() => document.fonts.ready);
    const recovered = await page.evaluate(() => ({
      alertPresent: Boolean(document.querySelector(".font-alert")),
      errorCount: document.querySelectorAll(".strip-tile .seal-glyph--font-error").length,
      fonts: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
      firstGlyphClass: document.querySelector(".strip-tile .seal-glyph")?.className ?? null,
    }));
    const recoveredFamilies = recovered.fonts.map((f) => f.replace(/^"|"$/g, ""));
    ok(
      "font failure: after the network recovers, Retry restores normal glyph rendering",
      recovered.alertPresent === false &&
        recovered.errorCount === 0 &&
        recovered.firstGlyphClass === "seal-glyph seal-glyph--lg seal-glyph--lxgw" &&
        ["Seal Atlas LXGW", "Seal Atlas Reviewed", "Seal Atlas Provisional"].every((f) =>
          recoveredFamilies.includes(f),
        ),
      JSON.stringify(recovered),
    );
  } finally {
    await context.close().catch(() => {});
  }
}
