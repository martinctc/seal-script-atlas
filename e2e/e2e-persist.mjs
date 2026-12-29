import {
  OUT,
  eq as libEq,
  fillInput,
  localStorageValue,
  makePage,
  ok as libOk,
  switchLang,
} from "./e2e-lib.mjs";

async function reload(page) {
  await page.reload({ waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
}

async function langSnapshot(page) {
  return page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    return {
      htmlLang: document.documentElement.lang,
      title: document.title,
      appLang: document.querySelector(".app")?.getAttribute("data-lang"),
      activeLang: document.querySelector(".lang-toggle")?.getAttribute("data-active-lang"),
      buttons: [...document.querySelectorAll(".lang-toggle__btn")].map((b) => ({
        lang: b.getAttribute("data-lang"),
        text: clean(b.textContent),
        pressed: b.getAttribute("aria-pressed"),
        active: b.classList.contains("is-active"),
      })),
      tiles: document.querySelectorAll(".strip-tile").length,
      textarea: document.querySelector("textarea")?.value,
      tileTitle: document.querySelector(".strip-tile")?.getAttribute("title") ?? null,
      heroChips: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => clean(e.textContent)),
      editorial: clean(document.querySelector(".identity-note")?.textContent),
      reason: clean(document.querySelector(".reason-box li")?.textContent),
      fonts: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
      body: document.body.innerText,
    };
  });
}

export async function runPersistence(browser, report) {
  const ok = (name, pass, detail = "") => libOk(report, name, pass, detail);
  const eq = (name, actual, expected) => libEq(report, name, actual, expected);

  // --- Fresh startup from persisted English ---------------------------------
  const page = await makePage(browser, report, { storedLang: "en" });
  const freshEn = await langSnapshot(page);
  eq("persist: stored en starts with English title", freshEn.title, "Seal Script Atlas — Small Seal character atlas");
  eq("persist: stored en sets html lang=en", freshEn.htmlLang, "en");
  eq("persist: stored en sets app data-lang=en", freshEn.appLang, "en");
  eq("persist: stored en active language is en", freshEn.activeLang, "en");
  eq(
    "persist: stored en renders native toggle labels",
    freshEn.buttons,
    [
      { lang: "zh", text: "中文", pressed: "false", active: false },
      { lang: "en", text: "English", pressed: "true", active: true },
    ],
  );
  ok(
    "persist: stored en keeps 32 tiles and does not preload Zdic",
    freshEn.tiles === 32 &&
      freshEn.textarea.startsWith("天地玄黃，宇宙洪荒。") &&
      !freshEn.fonts.includes("Seal Atlas Zdic") &&
      freshEn.fonts.includes("Seal Atlas LXGW"),
    JSON.stringify({ tiles: freshEn.tiles, fonts: freshEn.fonts }),
  );
  eq("persist: stored en value is still en", await localStorageValue(page), "en");

  // Switch to Chinese, reload, and verify persistence.
  await switchLang(page, "zh");
  eq("persist: switching to zh stores zh", await localStorageValue(page), "zh");
  const afterZh = await langSnapshot(page);
  ok(
    "persist: immediate switch to zh updates document and visible copy",
    afterZh.title === "小篆圖譜 — 傳世小篆查字工具" &&
      afterZh.htmlLang === "zh-Hant" &&
      afterZh.appLang === "zh" &&
      afterZh.activeLang === "zh" &&
      afterZh.buttons[0].text === "中文" &&
      afterZh.buttons[1].text === "English" &&
      afterZh.reason === "經異體轉寫對應：荒（U+8352）→ 𮎰（U+2E3B0） → U+3D272。",
    JSON.stringify({ title: afterZh.title, htmlLang: afterZh.htmlLang, buttons: afterZh.buttons, reason: afterZh.reason }),
  );
  await reload(page);
  const reloadedZh = await langSnapshot(page);
  ok(
    "persist: zh survives reload (title, html lang, toggle, tiles)",
    reloadedZh.title === "小篆圖譜 — 傳世小篆查字工具" &&
      reloadedZh.htmlLang === "zh-Hant" &&
      reloadedZh.appLang === "zh" &&
      reloadedZh.activeLang === "zh" &&
      reloadedZh.buttons[0].pressed === "true" &&
      reloadedZh.buttons[1].pressed === "false" &&
      reloadedZh.buttons[0].text === "中文" &&
      reloadedZh.buttons[1].text === "English" &&
      reloadedZh.tiles === 32 &&
      reloadedZh.reason === "經異體轉寫對應：荒（U+8352）→ 𮎰（U+2E3B0） → U+3D272。",
    JSON.stringify(reloadedZh),
  );
  eq("persist: reloaded zh storage remains zh", await localStorageValue(page), "zh");

  // Switch back to English, reload, and verify persistence.
  await switchLang(page, "en");
  eq("persist: switching back to en stores en", await localStorageValue(page), "en");
  await reload(page);
  const reloadedEn = await langSnapshot(page);
  ok(
    "persist: en survives reload (title, html lang, toggle, tiles)",
    reloadedEn.title === "Seal Script Atlas — Small Seal character atlas" &&
      reloadedEn.htmlLang === "en" &&
      reloadedEn.appLang === "en" &&
      reloadedEn.activeLang === "en" &&
      reloadedEn.buttons[0].text === "中文" &&
      reloadedEn.buttons[1].text === "English" &&
      reloadedEn.buttons[0].pressed === "false" &&
      reloadedEn.buttons[1].pressed === "true" &&
      reloadedEn.tiles === 32 &&
      reloadedEn.reason === "Mapped through a variant transcription: 荒 (U+8352) → 𮎰 (U+2E3B0) → U+3D272.",
    JSON.stringify(reloadedEn),
  );
  eq("persist: reloaded en storage remains en", await localStorageValue(page), "en");

  // Live language switch re-localizes the selected cell and whitelabel without resetting input.
  await fillInput(page, "玉");
  const yuEn = await langSnapshot(page);
  ok(
    "persist: English 玉 shows localized editorial note",
    yuEn.editorial === "Editorial note. OpenCC maps U+3D06D (說文 玉) to 玉; kSEAL_MCJK says 王, which collides with U+3D068." &&
      yuEn.textarea === "玉",
    JSON.stringify({ editorial: yuEn.editorial, textarea: yuEn.textarea }),
  );
  await switchLang(page, "zh");
  const yuZh = await langSnapshot(page);
  ok(
    "persist: switching to zh keeps 玉 input and re-localizes the note/detail",
    yuZh.textarea === "玉" &&
      yuZh.title === "小篆圖譜 — 傳世小篆查字工具" &&
      yuZh.htmlLang === "zh-Hant" &&
      yuZh.editorial === "編者註。 OpenCC 把 U+3D06D（《說文》玉）對應為「玉」；kSEAL_MCJK 記作「王」，與 U+3D068 衝突。" &&
      yuZh.tileTitle === "玉 → 玉 · 直接對應 · U+3D06D · 霞鶩篆書" &&
      yuZh.heroChips.join("|") === "直接對應|U+3D06D",
    JSON.stringify({ textarea: yuZh.textarea, title: yuZh.title, editorial: yuZh.editorial, tileTitle: yuZh.tileTitle }),
  );
  await switchLang(page, "en");
  const yuEnAgain = await langSnapshot(page);
  ok(
    "persist: switching back to en keeps 玉 input and re-localizes again",
    yuEnAgain.textarea === "玉" &&
      yuEnAgain.title === "Seal Script Atlas — Small Seal character atlas" &&
      yuEnAgain.editorial === "Editorial note. OpenCC maps U+3D06D (說文 玉) to 玉; kSEAL_MCJK says 王, which collides with U+3D068." &&
      yuEnAgain.tileTitle === "玉 → 玉 · Direct match · U+3D06D · LXGW Seal" &&
      yuEnAgain.heroChips.join("|") === "Direct match|U+3D06D",
    JSON.stringify({ textarea: yuEnAgain.textarea, title: yuEnAgain.title, editorial: yuEnAgain.editorial, tileTitle: yuEnAgain.tileTitle }),
  );
  await page.screenshot({ path: OUT + "persist-en-yu.png", fullPage: false });
  await page.context().close();

  // --- Invalid stored value falls back to Chinese ---------------------------
  const bad = await makePage(browser, report, { storedLang: "fr" });
  const badInit = await langSnapshot(bad);
  ok(
    "persist: invalid stored language falls back to Chinese",
    badInit.title === "小篆圖譜 — 傳世小篆查字工具" &&
      badInit.htmlLang === "zh-Hant" &&
      badInit.appLang === "zh" &&
      badInit.activeLang === "zh" &&
      badInit.buttons[0].text === "中文" &&
      badInit.buttons[0].pressed === "true" &&
      badInit.buttons[1].text === "English" &&
      badInit.buttons[1].pressed === "false" &&
      badInit.tiles === 32 &&
      !badInit.body.includes("Direct match"),
    JSON.stringify({ title: badInit.title, htmlLang: badInit.htmlLang, buttons: badInit.buttons }),
  );
  eq("persist: invalid stored value is left untouched until user chooses", await localStorageValue(bad), "fr");
  await switchLang(bad, "en");
  eq("persist: choosing English overwrites invalid stored value", await localStorageValue(bad), "en");
  await reload(bad);
  const badReload = await langSnapshot(bad);
  ok(
    "persist: after invalid value, chosen English survives reload",
    badReload.title === "Seal Script Atlas — Small Seal character atlas" &&
      badReload.htmlLang === "en" &&
      badReload.activeLang === "en" &&
      badReload.buttons[1].text === "English" &&
      badReload.buttons[1].pressed === "true" &&
      badReload.tiles === 32,
    JSON.stringify({ title: badReload.title, htmlLang: badReload.htmlLang, buttons: badReload.buttons }),
  );
  await bad.context().close();

  // --- A second invalid value (empty string) still defaults to Chinese ------
  const blank = await makePage(browser, report, { storedLang: "" });
  const blankInit = await langSnapshot(blank);
  ok(
    "persist: empty stored language falls back to Chinese",
    blankInit.appLang === "zh" &&
      blankInit.htmlLang === "zh-Hant" &&
      blankInit.title === "小篆圖譜 — 傳世小篆查字工具" &&
      blankInit.buttons[0].text === "中文" &&
      blankInit.buttons[0].pressed === "true",
    JSON.stringify({ title: blankInit.title, buttons: blankInit.buttons }),
  );
  await blank.context().close();
}
