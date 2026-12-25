#!/usr/bin/env node
/**
 * Fetch the pinned upstream sources required by `npm run data:build`.
 *
 * Usage:
 *   npm run data:fetch                 # fetch missing sources into .cache/seal-research
 *   npm run data:fetch -- --force      # re-download everything
 *   npm run data:fetch -- --only=OpenCC # or unicode, kaiyuan, LxgwSeal, zdic
 *
 * Env:
 *   SEAL_RESEARCH_DIR   override the cache directory (default: .cache/seal-research)
 *
 * Requires Node 20+ (built-in fetch) and `tar` on PATH (bsdtar/GNU tar). Git is
 * not required: GitHub tarballs are downloaded at exact pinned commits, and the
 * zdic gap-fill layer is fetched file-by-file from raw.githubusercontent.com
 * at its pinned commit and verified against scripts/zdic-fills.json.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createWriteStream, existsSync } from "node:fs";
import { cp, mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = path.resolve(
  process.env.SEAL_RESEARCH_DIR ?? path.join(ROOT, ".cache", "seal-research"),
);
const FORCE = process.argv.includes("--force");
const ONLY = process.argv.find((arg) => arg.startsWith("--only="))?.slice("--only=".length);

const UNICODE = {
  name: "SealSources.txt",
  url: "https://www.unicode.org/Public/18.0.0/ucd/SealSources.txt",
};

const ZDIC_MANIFEST = path.join(ROOT, "scripts", "zdic-fills.json");
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

const REPOS = [
  {
    name: "OpenCC",
    repo: "BYVoid/OpenCC",
    commit: "553a89715de7a5dabcd5706b8987179e7fe82eec",
    expected: [
      "LICENSE",
      "data/dictionary/SealCharacters.txt",
      "data/dictionary/SealVariants.txt",
      "data/dictionary/STCharacters.txt",
      "data/dictionary/STPhrases.txt",
      "data/dictionary/CJK_Compatibility_Ideographs.txt",
    ],
  },
  {
    name: "kaiyuan",
    repo: "frankslin/kaiyuan-small-seal-font",
    commit: "97433695858330ec9fdb7de9c4604da2f635eba6",
    expected: [
      "OFL.txt",
      "data/approved.csv",
      "data/provenance/glyphs.csv",
      "glyphs/u3D000.svg",
    ],
  },
  {
    name: "LxgwSeal",
    repo: "lxgw/LxgwSeal",
    commit: "2b1d01195168110b9a8f3a8abaff844ff22fa716",
    expected: ["OFL.txt", "TTF/LXGWSeal-Regular.ttf"],
  },
];

async function download(url, dest) {
  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok || !response.body) {
    throw new Error(`Download failed (${response.status} ${response.statusText}): ${url}`);
  }
  const total = Number(response.headers.get("content-length") ?? 0);
  await pipeline(Readable.fromWeb(response.body), createWriteStream(dest));
  const written = (await stat(dest)).size;
  const size = written > 1024 * 1024 ? `${(written / 1024 / 1024).toFixed(1)} MiB` : `${(written / 1024).toFixed(0)} KiB`;
  console.log(`  downloaded ${size}${total ? "" : " (size unknown)"}`);
}

function hasTar() {
  const result = spawnSync("tar", ["--version"], { stdio: "ignore" });
  return result.status === 0;
}

async function fetchUnicode() {
  const target = path.join(CACHE, UNICODE.name);
  if (existsSync(target) && !FORCE) {
    console.log(`✓ ${UNICODE.name} already present`);
    return;
  }
  console.log(`↓ Unicode 18.0.0 ${UNICODE.name}`);
  await mkdir(CACHE, { recursive: true });
  await download(UNICODE.url, target);
  console.log(`✓ ${UNICODE.name}`);
}

async function fetchRepo(spec) {
  const target = path.join(CACHE, spec.name);
  const marker = path.join(target, spec.expected[spec.expected.length - 1]);
  if (existsSync(marker) && !FORCE) {
    console.log(`✓ ${spec.name} already present (${spec.commit.slice(0, 9)})`);
    return;
  }
  if (!hasTar()) {
    throw new Error("`tar` is required to extract GitHub tarballs. Install bsdtar/GNU tar and re-run.");
  }

  console.log(`↓ ${spec.name} @ ${spec.commit.slice(0, 9)} (${spec.repo})`);
  const url = `https://codeload.github.com/${spec.repo}/tar.gz/${spec.commit}`;
  const tmp = await mkdtemp(path.join(os.tmpdir(), `seal-atlas-${spec.name}-`));
  try {
    const archive = path.join(tmp, "source.tar.gz");
    const extractDir = path.join(tmp, "extract");
    await mkdir(extractDir, { recursive: true });
    await download(url, archive);

    const result = spawnSync("tar", ["-xzf", archive, "-C", extractDir, "--strip-components=1"], {
      stdio: "inherit",
    });
    if (result.status !== 0) {
      throw new Error(`tar failed while extracting ${spec.name} (exit ${result.status})`);
    }

    for (const relative of spec.expected) {
      const file = path.join(extractDir, relative);
      if (!existsSync(file)) {
        throw new Error(`Expected file missing from ${spec.name}: ${relative}`);
      }
    }

    await rm(target, { recursive: true, force: true });
    await mkdir(path.dirname(target), { recursive: true });
    await cp(extractDir, target, { recursive: true });
    console.log(`✓ ${spec.name}`);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

/**
 * Fetch the 151 pinned zdic gap-fill SVGs plus the index/provenance/licence
 * files from raw.githubusercontent.com at the commit in scripts/zdic-fills.json.
 * Every file is verified against its pinned SHA-256 (and byte size for the
 * metadata files). The full seal layer and other layers are never downloaded.
 */
async function fetchZdic() {
  const target = path.join(CACHE, "zdic");
  const manifest = JSON.parse(await readFile(ZDIC_MANIFEST, "utf8"));
  const base = `https://raw.githubusercontent.com/${manifest.source}/${manifest.commit}/`;
  const metadata = Object.entries(manifest.files).map(([rel, meta]) => ({ rel, ...meta }));
  const glyphs = manifest.fills.map(({ cp, sha256: hash }) => ({ rel: `glyphs/seal/${cp}.svg`, sha256: hash }));
  const entries = [...metadata, ...glyphs];

  const pending = [];
  let present = 0;
  for (const entry of entries) {
    const dest = path.join(target, entry.rel);
    if (!FORCE && existsSync(dest)) {
      const data = await readFile(dest);
      if (sha256(data) === entry.sha256 && (!entry.bytes || data.length === entry.bytes)) {
        present += 1;
        continue;
      }
    }
    pending.push(entry);
  }

  if (pending.length === 0) {
    console.log(`✓ zdic already present (${glyphs.length} fill SVGs + ${metadata.length} metadata files, sha256 verified)`);
    return;
  }

  console.log(`↓ zdic @ ${manifest.commit.slice(0, 9)} (${manifest.source}): ${pending.length} files to fetch, ${present} cached`);
  let done = 0;
  let failure = null;
  const queue = [...pending];
  const worker = async () => {
    while (queue.length > 0 && !failure) {
      const entry = queue.shift();
      try {
        const response = await fetch(base + entry.rel, {
          redirect: "follow",
          headers: { "user-agent": "seal-atlas-data-fetch" },
        });
        if (!response.ok || !response.body) {
          throw new Error(`Download failed (${response.status} ${response.statusText}): ${base + entry.rel}`);
        }
        const data = Buffer.from(await response.arrayBuffer());
        const got = sha256(data);
        if (got !== entry.sha256 || (entry.bytes && data.length !== entry.bytes)) {
          throw new Error(
            `Integrity check failed for ${entry.rel}: got ${data.length} B sha256 ${got}, ` +
              `expected ${entry.bytes ? `${entry.bytes} B ` : ""}sha256 ${entry.sha256}`,
          );
        }
        const dest = path.join(target, entry.rel);
        await mkdir(path.dirname(dest), { recursive: true });
        await writeFile(dest, data);
        done += 1;
        if (done % 25 === 0 || done === pending.length) {
          console.log(`  ${done}/${pending.length} files fetched and sha256 verified`);
        }
      } catch (error) {
        failure = error;
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, () => worker()));
  if (failure) throw failure;
  console.log(`✓ zdic ready (${glyphs.length} fill SVGs + ${metadata.length} metadata files, sha256 verified)`);
}

async function main() {
  console.log(`Cache: ${CACHE}`);
  if (!ONLY || ONLY === "unicode") await fetchUnicode();
  for (const spec of REPOS) {
    if (ONLY && ONLY !== spec.name) continue;
    await fetchRepo(spec);
  }
  if (!ONLY || ONLY === "zdic") await fetchZdic();
  console.log("\nSources ready. Next: npm run data:build (or npm run data:build -- --data-only)");
  console.log("Then: npm run data:verify");
}

main().catch((error) => {
  console.error(`\n✗ ${error.message}`);
  process.exitCode = 1;
});
