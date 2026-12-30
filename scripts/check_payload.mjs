#!/usr/bin/env node
/**
 * Guard the default first-load payload budget against the built site.
 *
 * Usage:
 *   npm run payload:check
 *
 * Requires `npm run build` first. Starts the same loopback static server as the
 * E2E suite (uncompressed local files) and measures the default landing view
 * in headless Chromium, including the lazy data chunk and the unicode-range
 * font chunks requested for the default example + selected inspector cell.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { APP_URL, launchBrowser, startLocalServer } from "../e2e/e2e-lib.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
if (process.env.E2E_URL || process.env.SHOT_URL) {
  console.error("Unset E2E_URL/SHOT_URL to measure the local dist/ build.");
  process.exit(1);
}
const MIB = 1024 * 1024;
const BUDGETS = {
  totalTransfer: 6.5 * MIB,
  fontTransfer: 1.5 * MIB,
  fontRequests: 16,
  maxFontChunk: 256 * 1024,
};

function fail(message) {
  console.error(`✗ ${message}`);
  process.exitCode = 1;
}

function check(name, value, budget) {
  const pass = value <= budget;
  const line = `${pass ? "✓" : "✗"} ${name}: ${value.toLocaleString()} <= ${budget.toLocaleString()}`;
  if (pass) console.log(line);
  else fail(line);
}

const fontFiles = fs.existsSync(path.join(ROOT, "public", "fonts"))
  ? fs
      .readdirSync(path.join(ROOT, "public", "fonts"))
      .filter((file) => file.endsWith(".woff2"))
      .map((file) => ({
        file,
        bytes: fs.statSync(path.join(ROOT, "public", "fonts", file)).size,
      }))
  : [];
if (fontFiles.length === 0) {
  fail("No WOFF2 font files found in public/fonts.");
  process.exit(1);
}
const largestChunk = fontFiles.reduce((best, item) =>
  item.bytes > best.bytes ? item : best,
);
check(
  `largest font chunk (${largestChunk.file})`,
  largestChunk.bytes,
  BUDGETS.maxFontChunk,
);

const server = await startLocalServer();
const browser = await launchBrowser();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1050 } });
  const page = await context.newPage();
  await page.goto(APP_URL, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(650);
  const resources = await page.evaluate(() =>
    performance.getEntriesByType("resource").map((entry) => ({
      path: new URL(entry.name).pathname,
      transferSize: entry.transferSize,
    })),
  );
  const totalTransfer = resources.reduce((sum, resource) => sum + resource.transferSize, 0);
  const fontResources = resources.filter((resource) => resource.path.endsWith(".woff2"));
  const fontTransfer = fontResources.reduce((sum, resource) => sum + resource.transferSize, 0);
  const hasZdic = fontResources.some((resource) => /seal-atlas-zdic/.test(resource.path));
  const hasDataChunk = resources.some((resource) => /\/assets\/data-[^/]+\.js$/.test(resource.path));

  console.log(
    `Default first load: ${resources.length} resources, ${totalTransfer.toLocaleString()} B; ` +
      `${fontResources.length} font requests, ${fontTransfer.toLocaleString()} B`,
  );
  check("default first-load total transfer (bytes)", totalTransfer, BUDGETS.totalTransfer);
  check("default first-load font transfer (bytes)", fontTransfer, BUDGETS.fontTransfer);
  check("default first-load font requests", fontResources.length, BUDGETS.fontRequests);
  if (hasZdic) fail("default first load unexpectedly fetched the 漢典 (zdic) font");
  else console.log("✓ default first load does not fetch the unverified 漢典 (zdic) font");
  if (!hasDataChunk) fail("default first load did not load the lazy data chunk");
  else console.log("✓ default first load uses the lazy data chunk");
  await context.close();
} finally {
  await browser.close();
  if (server) await new Promise((resolve) => server.close(resolve));
}
