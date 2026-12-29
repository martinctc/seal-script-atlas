import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const HERE = path.dirname(fileURLToPath(import.meta.url));

export const OUT = path.join(HERE, "artifacts") + path.sep;
fs.mkdirSync(OUT, { recursive: true });

export const DIST = path.resolve(HERE, "..", "dist");
export const LANG_KEY = "seal-script-atlas.lang";
export const HUANG = String.fromCodePoint(0x3d06c);
export const YU_SEAL = String.fromCodePoint(0x3d06d);

/**
 * Base URL under test. When E2E_URL (or the older SHOT_URL) is set the suite
 * runs against that deployment (for example GitHub Pages); otherwise the
 * runner starts a static server for `dist/` on an ephemeral port.
 */
export let APP_URL =
  process.env.E2E_URL || process.env.SHOT_URL || "http://127.0.0.1:4173/";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
};

/** Start a loopback static server for the built site. Returns null if E2E_URL is set. */
export async function startLocalServer() {
  if (process.env.E2E_URL || process.env.SHOT_URL) return null;
  if (!fs.existsSync(path.join(DIST, "index.html"))) {
    throw new Error(`Missing ${path.join(DIST, "index.html")} — run "npm run build" first.`);
  }
  const root = path.resolve(DIST);
  const server = http.createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch {
      res.writeHead(400);
      res.end("bad request");
      return;
    }
    const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const file = path.resolve(root, rel);
    if (
      !file.startsWith(root + path.sep) ||
      !fs.existsSync(file) ||
      fs.statSync(file).isDirectory()
    ) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end(`missing ${pathname}`);
      return;
    }
    res.writeHead(200, {
      "content-type": MIME[path.extname(file)] || "application/octet-stream",
      "cache-control": "no-store",
    });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  APP_URL = `http://127.0.0.1:${port}/`;
  return server;
}

export function createReport() {
  return { checks: [], consoleErrors: [], pageErrors: [], failedRequests: [], badResponses: [] };
}

export function ok(report, name, pass, detail = "") {
  report.checks.push({ name, pass: Boolean(pass), detail: String(detail) });
}

export function eq(report, name, actual, expected) {
  ok(
    report,
    name,
    JSON.stringify(actual) === JSON.stringify(expected),
    `actual=${JSON.stringify(actual)} expected=${JSON.stringify(expected)}`,
  );
}

export function attachPage(page, report) {
  page.on("console", (msg) => {
    if (msg.type() === "error") report.consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => report.pageErrors.push(err.message));
  page.on("requestfailed", (req) =>
    report.failedRequests.push(`${req.url()} :: ${req.failure()?.errorText}`),
  );
  page.on("response", (res) => {
    if (res.status() >= 400) report.badResponses.push(`${res.status()} ${res.url()}`);
  });
}

const WINDOWS_BROWSER_CANDIDATES = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
];

export async function launchBrowser() {
  const executablePath = process.env.E2E_BROWSER_PATH;
  try {
    return await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  } catch (error) {
    // Local Windows convenience: if bundled Chromium is not installed yet, use
    // an installed Edge/Chrome. CI installs the bundled browser explicitly.
    if (!executablePath && process.platform === "win32") {
      for (const candidate of WINDOWS_BROWSER_CANDIDATES) {
        if (fs.existsSync(candidate)) {
          return chromium.launch({ headless: true, executablePath: candidate });
        }
      }
    }
    throw error;
  }
}

export async function makePage(browser, report, options = {}) {
  const { viewport = { width: 1440, height: 1050 }, url = APP_URL, storedLang } = options;
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  if (storedLang !== undefined) {
    await context.addInitScript(
      ({ key, value }) => {
        try {
          // Seed once so later reloads exercise real persistence instead of re-seeding.
          if (localStorage.getItem("__e2e_seeded") === null) {
            localStorage.setItem(key, value);
            localStorage.setItem("__e2e_seeded", "1");
          }
        } catch {
          // Ignore storage failures in diagnostics.
        }
      },
      { key: LANG_KEY, value: storedLang },
    );
  }
  await context
    .grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(url).origin })
    .catch(() => {});
  const page = await context.newPage();
  attachPage(page, report);
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(650);
  return page;
}

export async function switchLang(page, lang) {
  await page.locator(`.lang-toggle__btn[data-lang="${lang}"]`).click();
  await page.waitForTimeout(300);
  await page.evaluate(() => document.fonts.ready);
}

export async function selectPreset(page, index) {
  await page.locator(".preset").nth(index).click();
  await page.waitForTimeout(400);
  await page.evaluate(() => document.fonts.ready);
}

export async function fillInput(page, value) {
  await page.locator(".input-area").fill(value);
  await page.waitForTimeout(260);
  await page.evaluate(() => document.fonts.ready);
}

export async function clickTile(page, selector, index = 0) {
  await page.locator(selector).nth(index).click();
  await page.waitForTimeout(260);
  await page.evaluate(() => document.fonts.ready);
}

export async function toggleProvisional(page) {
  await page.locator(".switch__track").click();
  await page.waitForTimeout(220);
  await page.evaluate(() => document.fonts.ready);
}

export async function localStorageValue(page) {
  return page.evaluate((key) => localStorage.getItem(key), LANG_KEY);
}

export async function bodyText(page) {
  return page.evaluate(() => document.body.innerText);
}

export async function cleanText(page, selector) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    return el ? el.textContent.replace(/\s+/g, " ").trim() : null;
  }, selector);
}
