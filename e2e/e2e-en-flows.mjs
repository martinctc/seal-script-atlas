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
    };
  });
}

export async function runEnFlows(page, report) {
  const ok = (name, pass, detail = "") => libOk(report, name, pass, detail);
  const eq = (name, actual, expected) => libEq(report, name, actual, expected);

  // --- Simplified input still goes through OpenCC first (English UI) --------
  await fillInput(page, "干杯");
  await clickTile(page, ".strip-tile", 0);
  const ganCup = await detailSnapshot(page);
  eq("en: 干 (in 干杯) hero shows Context needed + U+3FB91", ganCup.heroChips, ["Context needed", "U+3FB91"]);
  eq("en: 干杯 has a single phrase candidate", ganCup.candidates.length, 1);
  ok(
    "en: 干杯 candidate is partly attested, not fully attested",
    /candidate--default/.test(ganCup.candidates[0].cls) &&
      ganCup.candidates[0].rank === "DEFAULT" &&
      ganCup.candidates[0].head.includes("乾杯") &&
      ganCup.candidates[0].codes === "干 U+3FB91 · 杯 no attested form" &&
      ganCup.candidates[0].tags.join(",") === "partly attested",
    JSON.stringify(ganCup.candidates[0]),
  );
  eq("en: 干杯 reason title is Why this needs context", ganCup.reasonTitle, "Why this needs context");
  eq("en: 干杯 reason explains partly attested phrase", ganCup.reasons, ["The default reading “乾杯” is only partly attested."]);
  ok(
    "en: 干杯 has no alternative cards or empty note",
    ganCup.altCards.length === 0 && ganCup.emptyNote === "",
    JSON.stringify({ alt: ganCup.altCards.length, empty: ganCup.emptyNote }),
  );
  eq(
    "en: phrase footnote names 干杯",
    ganCup.footnote,
    "Phrase 干杯 was matched before single-character lookup, so its readings are resolved together.",
  );

  // lone 干
  await fillInput(page, "干");
  const gan = await detailSnapshot(page);
  eq("en: lone 干 status chip is Context needed with no primary code", gan.heroChips, ["Context needed"]);
  eq("en: lone 干 hero placeholder is ?", gan.heroPlaceholder, "?");
  eq("en: lone 干 has one default + three alternative candidates", gan.candidates.length, 4);
  ok(
    "en: lone 干 default reading 幹 is unattested",
    gan.candidates[0].rank === "DEFAULT" &&
      gan.candidates[0].head === "DEFAULT幹" &&
      gan.candidates[0].tags.includes("unattested") &&
      gan.candidates[0].codes === "no attested form",
    JSON.stringify(gan.candidates[0]),
  );
  ok(
    "en: lone 干 alternatives are 乾 (attested), 干 (attested), 榦→𣘒 (variant)",
    gan.candidates[1].rank === "ALT" &&
      gan.candidates[1].head === "ALT乾" &&
      gan.candidates[1].codes === "U+3FB91" &&
      gan.candidates[1].tags.join(",") === "attested" &&
      gan.candidates[2].head === "ALT干" &&
      gan.candidates[2].codes === "U+3D664" &&
      gan.candidates[2].tags.join(",") === "attested" &&
      gan.candidates[3].head === "ALT榦→𣘒" &&
      gan.candidates[3].codes === "榦 U+69A6 → 𣘒 U+23612 → U+3E08A" &&
      gan.candidates[3].tags.join(",") === "variant transcription",
    JSON.stringify(gan.candidates.slice(1)),
  );
  eq("en: lone 干 has 3 alternative identity cards", gan.altCards.length, 3);
  ok(
    "en: lone 干 alternative cards match U+3FB91 U+3D664 U+3E08A with English notes",
    gan.altCards.map((c) => c.code).join(",") === "U+3FB91,U+3D664,U+3E08A" &&
      gan.altCards[0].tag === "Alternative · 乾" &&
      gan.altCards[0].extra === "From the character candidate “乾”." &&
      gan.altCards[1].tag === "Alternative · 干" &&
      gan.altCards[2].tag === "Alternative · 榦 → 𣘒" &&
      gan.altCards[2].extra === "From the character candidate “榦” (transcribed as “𣘒”)." &&
      gan.altCards.every((c) => c.code && c.modern && c.glyph),
    JSON.stringify(gan.altCards),
  );
  eq(
    "en: lone 干 reasons are legacy English",
    gan.reasons,
    [
      "The default reading “幹” has no attested Seal form, but 3 alternative readings do.",
      "Readings disagree: 幹 → unattested; 乾 → U+3FB91; 干 → U+3D664; 榦 → U+3E08A.",
    ],
  );
  eq("en: lone 干 reason title", gan.reasonTitle, "Why this needs context");
  ok(
    "en: lone 干 empty-note explains default reading unattested",
    /No attested identity for the default reading “幹”\./.test(gan.emptyNote || "") &&
      /alternative readings below do resolve\./.test(gan.emptyNote || ""),
    gan.emptyNote,
  );
  await page.locator(".detail-panel").screenshot({ path: OUT + "en-detail-gan.png" });

  // copy reading (幹) and seal fallback (干)
  await page.getByRole("button", { name: "Copy reading" }).click();
  await page.waitForTimeout(200);
  const copiedReading = await page.evaluate(() => navigator.clipboard.readText());
  eq("en: copy reading for 干", copiedReading, "幹");
  ok(
    "en: copied state uses English Copied ✓",
    (await page.locator(".result-actions .btn").nth(1).textContent()).trim() === "Copied ✓",
    await page.locator(".result-actions .btn").nth(1).textContent(),
  );
  await page.getByRole("button", { name: "Copy seal text" }).click();
  await page.waitForTimeout(200);
  const copiedSeal = await page.evaluate(() => navigator.clipboard.readText());
  eq("en: copy seal text keeps unattested 干 as original input", copiedSeal, "干");

  // --- Missing characters (English uses ∅ placeholder) ----------------------
  await fillInput(page, "玻璃");
  const missing = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    return {
      tiles: [...document.querySelectorAll(".strip-tile")].map((b) => ({
        cls: b.className,
        placeholder: b.querySelector(".strip-placeholder")?.textContent ?? null,
        label: clean(b.querySelector(".strip-tile__reading")?.textContent),
        title: b.getAttribute("title"),
        sr: clean(b.querySelector(":scope > .sr-only")?.textContent),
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
  eq("en: 玻璃 yields two ∅ placeholders", missing.tiles.map((t) => t.placeholder), ["∅", "∅"]);
  ok(
    "en: 玻璃 tiles have missing class and English labels",
    missing.tiles.every((t) => /strip-tile--missing/.test(t.cls)) &&
      missing.tiles[0].label === "玻" &&
      missing.tiles[0].title === "玻 → 玻 · Missing · no attested Seal form" &&
      missing.tiles[0].sr === "Missing, no primary glyph" &&
      missing.tiles[1].label === "璃",
    JSON.stringify(missing.tiles),
  );
  eq("en: 玻璃 summary line counts 2 positions", missing.summary, "0 seal glyphs for 2 character positions.");
  ok(
    "en: 玻璃 summary chip shows Missing 2",
    missing.chips.some((c) => c.includes("Missing") && c.includes("2")) &&
      !missing.chips.some((c) => c.includes("Direct")),
    JSON.stringify(missing.chips),
  );
  ok(
    "en: 玻璃 detail explains no attested identity and invents nothing",
    /No attested identity for the default reading “玻”\./.test(missing.detailEmpty || "") &&
      /No form is invented\./.test(missing.detailEmpty || ""),
    missing.detailEmpty,
  );
  ok(
    "en: 玻璃 detail hero is missing with ∅ placeholder",
    /detail-hero--missing/.test(missing.heroClass || "") && missing.heroPlaceholder === "∅",
    JSON.stringify([missing.heroClass, missing.heroPlaceholder]),
  );
  eq("en: 玻璃 reason title is Why this is missing", missing.reasonTitle, "Why this is missing");
  eq(
    "en: 玻璃 reason cites Unicode 18.0 / OpenCC",
    missing.reasons,
    ["No attested Seal form for “玻” in Unicode 18.0 SealSources / OpenCC."],
  );
  eq(
    "en: 玻璃 missing status description",
    missing.statusDescription,
    "No attested Seal identity exists in the bundled dictionaries. No form is invented.",
  );
  await page.locator(".result-card").screenshot({ path: OUT + "en-missing-result.png" });

  // --- Compatibility normalization & U+3D06D note ----------------------------
  await fillInput(page, "玉");
  const yu = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    return {
      tabs: [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => clean(e.textContent)),
      heroGlyph: document.querySelector(".detail-hero__glyph .seal-glyph")?.textContent ?? null,
      editorialNote: clean(document.querySelector(".identity-note")?.textContent),
      footer: clean(document.querySelector(".site-footer")?.textContent),
    };
  });
  eq("en: 玉 hero shows Direct match + U+3D06D", yu.tabs, ["Direct match", "U+3D06D"]);
  eq("en: 玉 hero renders U+3D06D", yu.heroGlyph, YU_SEAL);
  eq(
    "en: 玉 editorial note is English",
    yu.editorialNote,
    "Editorial note. OpenCC maps U+3D06D (說文 玉) to 玉; kSEAL_MCJK says 王, which collides with U+3D068.",
  );
  ok(
    "en: footer caveat and U+3D06D note are English",
    /Seal Script Atlas is an open-source reference tool/.test(yu.footer || "") &&
      /Attestation is not a guarantee of calligraphic quality or of orthodox seal-script \(zhengzhuan\) status\./.test(yu.footer || "") &&
      /OpenCC maps U\+3D06D \(說文 玉\) to 玉; kSEAL_MCJK says 王, which collides with U\+3D068\./.test(yu.footer || ""),
    yu.footer?.slice(0, 300),
  );
  await page.locator(".detail-panel").screenshot({ path: OUT + "en-detail-yu.png" });

  await fillInput(page, "王");
  const wangChips = await page.evaluate(() =>
    [...document.querySelectorAll(".detail-hero__chips > *")].map((e) => e.textContent.replace(/\s+/g, " ").trim()),
  );
  eq("en: 王 resolves to Direct match + U+3D068", wangChips, ["Direct match", "U+3D068"]);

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
    "en: 萬 is flagged as variant via 𥝅",
    /detail-hero--variant/.test(wan.status || "") &&
      wan.label === "萬→𥝅" &&
      wan.chips.join("|") === "Variant reading|U+3FB84" &&
      wan.codes[0] === "萬 U+842C → 𥝅 U+25745 → U+3FB84" &&
      wan.tag === "variant transcription",
    JSON.stringify(wan),
  );
  eq("en: 萬 variant reason title", wan.reasonTitle, "Why this is flagged");
  eq(
    "en: 萬 variant reason",
    wan.reasons,
    ["Mapped through a variant transcription: 萬 (U+842C) → 𥝅 (U+25745) → U+3FB84."],
  );
  eq(
    "en: 萬 variant note",
    wan.extraNote,
    "Reached through a variant transcription: 萬 (U+842C) → 𥝅 (U+25745). The historical identity’s modern referent is a variant form.",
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
    "en: compat ideograph U+F900 normalizes to 豈 (U+3DE11) and preserves display",
    compat.chips.join("|") === "Direct match|U+3DE11" &&
      compat.footnote === "Compatibility ideograph \uF900 is normalized to 豈 for lookup; the original character stays in the display." &&
      Boolean(compat.glyph),
    JSON.stringify(compat),
  );
  eq("en: compat tile reading keeps original input", compat.label, "\uF900→豈");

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
    "en: 玊 tile is tier none with □ placeholder and English aria/title",
    /strip-tile--tier-none/.test(noAsset.tileClass || "") &&
      noAsset.tileLabel === "玊" &&
      noAsset.tileTitle === "玊 → 玊 · Direct match · U+3D087 · No glyph asset" &&
      noAsset.tileSr === "Direct match, U+3D087, No glyph asset" &&
      /seal-glyph--none/.test(noAsset.tileGlyphClass || "") &&
      noAsset.tileGlyphPlaceholder === "□" &&
      noAsset.tileGlyphAria === "U+3D087: no glyph asset" &&
      noAsset.tileGlyphTitle === "Attested identity, but no bundled glyph asset at the pinned commits" &&
      noAsset.tileGlyphSr === "No glyph asset",
    JSON.stringify(noAsset),
  );
  ok(
    "en: 玊 summary and hero reflect no glyph asset",
    noAsset.chips.some((c) => c.includes("Direct") && c.includes("1")) &&
      noAsset.chips.some((c) => c.includes("None") && c.includes("1")) &&
      noAsset.heroChips.join("|") === "Direct match|U+3D087" &&
      /seal-glyph--none/.test(noAsset.heroGlyphClass || "") &&
      noAsset.heroGlyphPlaceholder === "□" &&
      noAsset.heroGlyphAria === "U+3D087: no glyph asset" &&
      noAsset.heroGlyphTitle === "Attested identity, but no bundled glyph asset at the pinned commits",
    JSON.stringify(noAsset),
  );
  ok(
    "en: 玊 detail explains the missing glyph asset without inventing one",
    /identity-card--tier-none/.test(noAsset.cardClass || "") &&
      noAsset.tierChip === "No glyph asset" &&
      noAsset.tierDescription === "The historical identity is attested in Unicode SealSources, but no bundled glyph exists at the pinned sources (LXGW, Kaiyuan, or Zdic)." &&
      noAsset.provenanceEmpty === "No glyph asset at the pinned sources (LXGW, Kaiyuan, or Zdic). The historical identity is still attested; only its drawing is missing." &&
      noAsset.provenanceLine === "" &&
      noAsset.cczCount === 0 &&
      noAsset.statusDescription === "The default reading maps straight to an attested Seal identity.",
    JSON.stringify(noAsset),
  );
  await page.locator(".detail-panel").screenshot({ path: OUT + "en-detail-noasset.png" });

  // --- English about card & licence links -----------------------------------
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
  ok("en: about card opens", about.open === true);
  eq(
    "en: about headings are English",
    about.headings,
    ["Three separate layers", "What the flags mean", "Glyph review tiers", "Data & licences"],
  );
  ok(
    "en: about content is English and explains tiers/licences",
    /LXGW Seal — 165 Seal-block glyphs/.test(about.text || "") &&
      /Kaiyuan · provisional — auto-aligned or not-yet-approved traces/.test(about.text || "") &&
      /Zdic seal script · unverified — 151 gap fills/.test(about.text || "") &&
      /No AI-generated glyphs/.test(about.text || "") &&
      !about.text.includes("漢典") &&
      !about.text.includes("汉典") &&
      about.tiers.some((t) => /151 gap fills/.test(t) && /Zdic \(zdic\.net\)/.test(t)),
    JSON.stringify({ headings: about.headings, tiers: about.tiers }),
  );
  ok(
    "en: about data paragraph is English",
    /Unicode License v3/.test(about.dataText || "") &&
      /OpenCC Seal dictionaries at commit 553a897/.test(about.dataText || "") &&
      /LXGW Seal \(SIL OFL 1\.1\)/.test(about.dataText || "") &&
      /Kaiyuan Small Seal Font \(SIL OFL 1\.1, official OFL text with upstream copyright line\)/.test(about.dataText || "") &&
      /Zdic seal-script gap fills via/.test(about.dataText || "") &&
      /No AI-generated glyphs/.test(about.dataText || ""),
    about.dataText,
  );
  eq(
    "en: licence link labels are English",
    about.links.map((l) => l.label),
    ["Unicode License v3", "OpenCC Apache-2.0", "LXGW Seal OFL 1.1", "Kaiyuan OFL 1.1", "Zdic CC0 1.0"],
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
    "en: five licence links return 200",
    licenceChecks.length === 5 && licenceChecks.every((l) => l.status === 200),
    JSON.stringify(licenceChecks.map((l) => [l.label, l.status])),
  );
  ok(
    "en: licence link contents match",
    /UNICODE LICENSE V3/.test(licenceChecks[0]?.text || "") &&
      /Apache License/.test(licenceChecks[1]?.text || "") &&
      /SIL Open Font License/i.test(licenceChecks[2]?.text || "") &&
      /SIL Open Font License/i.test(licenceChecks[3]?.text || "") &&
      /CC0 1\.0 Universal/.test(licenceChecks[4]?.text || ""),
    JSON.stringify(licenceChecks.map((l) => l.text?.slice(0, 30))),
  );
  await page.locator(".about-card").screenshot({ path: OUT + "en-about.png" });
  await page.locator(".about-card summary").click();
  await page.waitForTimeout(150);

  // --- Empty input state (English) ------------------------------------------
  await page.locator(".input-card .btn--ghost").click();
  await page.waitForTimeout(220);
  const empty = await page.evaluate(() => {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    return {
      textarea: document.querySelector("textarea")?.value,
      clearGone: !document.querySelector(".input-card .btn--ghost"),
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
    "en: empty input state shows localized strip/detail guidance",
    empty.textarea === "" &&
      empty.clearGone === true &&
      empty.stripEmpty === "Type Chinese text above, or choose an example to see the Seal strip." &&
      empty.summary === "The strip updates as you type." &&
      empty.detailEmpty === "Enter Chinese text to resolve Seal characters, then select any glyph in the strip to inspect its historical identity, witnesses, and alternatives." &&
      empty.detailEyebrow === "Inspector" &&
      empty.detailTitle === "Character detail" &&
      empty.tiles === 0 &&
      empty.chips === 0 &&
      empty.copyDisabled === true &&
      empty.copyLabels.join("|") === "Copy seal text|Copy reading|Copy link|Print / save PDF",
    JSON.stringify(empty),
  );

  await selectPreset(page, 0);
  await page.waitForTimeout(100);
}
