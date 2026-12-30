import { useSyncExternalStore } from "react";
import manifestJson from "../data/font-chunks.json";
import type { GlyphTier } from "./types";

/**
 * Explicit webfont load state per glyph tier and per unicode-range chunk.
 *
 * The app never treats a failed webfont as a silent system-font fallback:
 * affected glyphs are replaced with labelled placeholders and a retry notice
 * is shown, so an unattested lookalike is never mistaken for a seal form.
 */
export type TierFontState = "idle" | "loading" | "loaded" | "error";

export type FontStatusMap = Record<GlyphTier, TierFontState>;

type FontTier = Exclude<GlyphTier, "none">;

interface ManifestChunk {
  file: string;
  unicodeRange: string;
  glyphCount: number;
}

interface ManifestTier {
  family: string;
  chunks: ManifestChunk[];
}

interface FontChunkManifest {
  version: number;
  chunkSize: number;
  tiers: Record<FontTier, ManifestTier>;
}

interface FontChunk {
  tier: FontTier;
  file: string;
  unicodeRange: string;
  ranges: Array<[number, number]>;
  state: TierFontState;
  epoch: number;
}

const manifest = manifestJson as unknown as FontChunkManifest;
const FONT_TIERS: FontTier[] = ["lxgw", "reviewed", "provisional", "zdic"];

export const TIER_FONT_FAMILY: Record<FontTier, string> = {
  lxgw: manifest.tiers.lxgw.family,
  reviewed: manifest.tiers.reviewed.family,
  provisional: manifest.tiers.provisional.family,
  zdic: manifest.tiers.zdic.family,
};

export const TIER_FONT_BADGE: Record<FontTier, string> = {
  lxgw: "L",
  reviewed: "R",
  provisional: "P",
  zdic: "Z",
};

export const TIER_FONT_FILE: Record<FontTier, string> = {
  lxgw: "lxgw-seal-web.woff2",
  reviewed: "seal-atlas-reviewed.woff2",
  provisional: "seal-atlas-provisional.woff2",
  zdic: "seal-atlas-zdic.woff2",
};

function parseUnicodeRange(text: string): Array<[number, number]> {
  return text
    .split(",")
    .map((part) => {
      const token = part.trim().replace(/^U\+/i, "");
      const [startText, endText] = token.split("-");
      const start = Number.parseInt(startText ?? "", 16);
      const end = endText ? Number.parseInt(endText, 16) : start;
      if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
        throw new Error(`Invalid unicode-range in font manifest: ${text}`);
      }
      return [start, end] as [number, number];
    })
    .sort((a, b) => a[0] - b[0]);
}

function buildTierChunks(): Record<FontTier, FontChunk[]> {
  const out = {} as Record<FontTier, FontChunk[]>;
  for (const tier of FONT_TIERS) {
    out[tier] = manifest.tiers[tier].chunks.map((chunk) => ({
      tier,
      file: chunk.file,
      unicodeRange: chunk.unicodeRange,
      ranges: parseUnicodeRange(chunk.unicodeRange),
      state: "idle" as TierFontState,
      epoch: 0,
    }));
  }
  return out;
}

const tierChunks = buildTierChunks();

function buildChunkLookup(): Record<FontTier, Map<number, FontChunk>> {
  const out = {} as Record<FontTier, Map<number, FontChunk>>;
  for (const tier of FONT_TIERS) {
    const map = new Map<number, FontChunk>();
    for (const chunk of tierChunks[tier]) {
      for (const [start, end] of chunk.ranges) {
        for (let cp = start; cp <= end; cp += 1) map.set(cp, chunk);
      }
    }
    out[tier] = map;
  }
  return out;
}

const chunkByTierCp = buildChunkLookup();

const IDLE: FontStatusMap = {
  lxgw: "idle",
  reviewed: "idle",
  provisional: "idle",
  zdic: "idle",
  none: "loaded",
};

let status: FontStatusMap = { ...IDLE };
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function aggregateTierState(chunks: FontChunk[]): TierFontState {
  let loading = false;
  let error = false;
  let loaded = false;
  for (const chunk of chunks) {
    if (chunk.state === "loading") loading = true;
    else if (chunk.state === "error") error = true;
    else if (chunk.state === "loaded") loaded = true;
  }
  if (loading) return "loading";
  if (error) return "error";
  if (loaded) return "loaded";
  return "idle";
}

function recomputeStatus(): void {
  const next: FontStatusMap = { ...status, none: "loaded" };
  let changed = status.none !== "loaded";
  for (const tier of FONT_TIERS) {
    next[tier] = aggregateTierState(tierChunks[tier]);
    if (next[tier] !== status[tier]) changed = true;
  }
  if (!changed) return;
  status = next;
  emit();
}

function setChunkState(chunk: FontChunk, next: TierFontState): void {
  if (chunk.state === next) return;
  chunk.state = next;
  recomputeStatus();
}

export function getFontStatus(): FontStatusMap {
  return status;
}

export function subscribeFontStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useFontStatus(): FontStatusMap {
  return useSyncExternalStore(subscribeFontStatus, getFontStatus, getFontStatus);
}

/**
 * Load state for one rendered glyph. A failure in one unicode-range chunk
 * affects only the glyphs in that chunk, not every glyph of the same tier.
 */
export function getGlyphFontState(tier: GlyphTier, char: string | undefined): TierFontState {
  if (tier === "none") return "loaded";
  if (!char) return "idle";
  const cp = char.codePointAt(0);
  if (cp === undefined) return "error";
  const chunk = chunkByTierCp[tier].get(cp);
  if (!chunk) return "error";
  return chunk.state;
}

export function useGlyphFontState(tier: GlyphTier, char: string | undefined): TierFontState {
  return useSyncExternalStore(
    subscribeFontStatus,
    () => getGlyphFontState(tier, char),
    () => getGlyphFontState(tier, char),
  );
}

export interface EnsureFontOptions {
  /** Characters currently rendered with this tier. */
  chars?: string | Iterable<string>;
  /** User-requested retry of failed chunks with fresh cache-busting FontFace objects. */
  force?: boolean;
}

function normalizeChars(chars: EnsureFontOptions["chars"]): string[] {
  if (!chars) return [];
  const values = typeof chars === "string" ? Array.from(chars) : Array.from(chars).flatMap((value) => Array.from(value));
  return [...new Set(values)];
}

function groupCharsByChunk(tier: FontTier, chars: string[]): Map<FontChunk, string> {
  const groups = new Map<FontChunk, string>();
  for (const char of chars) {
    const cp = char.codePointAt(0);
    if (cp === undefined) continue;
    const chunk = chunkByTierCp[tier].get(cp);
    if (!chunk) continue;
    groups.set(chunk, (groups.get(chunk) ?? "") + char);
  }
  return groups;
}

function fontSet(): FontFaceSet | undefined {
  return typeof document !== "undefined" && "fonts" in document ? document.fonts : undefined;
}

function chunkSampleChar(chunk: FontChunk): string {
  return String.fromCodePoint(chunk.ranges[0]?.[0] ?? 0x3d000);
}

function loadChunkWithCss(chunk: FontChunk, fontSetObject: FontFaceSet, text: string): void {
  const epoch = ++chunk.epoch;
  setChunkState(chunk, "loading");
  const family = TIER_FONT_FAMILY[chunk.tier];
  fontSetObject
    .load(`16px "${family}"`, text)
    .then((faces) => {
      if (chunk.epoch !== epoch) return;
      const loaded = faces.length > 0 && faces.every((face) => face.status === "loaded");
      setChunkState(chunk, loaded ? "loaded" : "error");
    })
    .catch(() => {
      if (chunk.epoch !== epoch) return;
      setChunkState(chunk, "error");
    });
}

let retryNonce = 0;

function retryChunkWithFreshFace(chunk: FontChunk, fontSetObject: FontFaceSet): void {
  const epoch = ++chunk.epoch;
  setChunkState(chunk, "loading");
  const family = TIER_FONT_FAMILY[chunk.tier];
  const baseUri = typeof document !== "undefined" ? document.baseURI : "http://localhost/";
  const base = new URL(`fonts/${chunk.file}`, baseUri).href;
  const url = `${base}${base.includes("?") ? "&" : "?"}retry=${Date.now()}-${++retryNonce}`;
  const face = new FontFace(family, `url("${url}") format("woff2")`, {
    style: "normal",
    weight: "400",
    display: "block",
    unicodeRange: chunk.unicodeRange,
  });
  fontSetObject.add(face);
  face
    .load()
    .then((loaded) => {
      if (chunk.epoch !== epoch) return;
      setChunkState(chunk, loaded.status === "loaded" ? "loaded" : "error");
    })
    .catch(() => {
      if (chunk.epoch !== epoch) return;
      setChunkState(chunk, "error");
    });
}

/**
 * Ask the browser to load only the unicode-range chunks covering the rendered
 * characters. Safe to call repeatedly: non-forced loads ignore chunks that are
 * already loading, loaded or failed. A forced retry reloads only failed chunks
 * with fresh FontFace objects and cache-busting URLs.
 */
export function ensureTierFont(tier: GlyphTier, options: EnsureFontOptions = {}): void {
  if (tier === "none") return;
  const chars = normalizeChars(options.chars);
  const groups = chars.length > 0 ? groupCharsByChunk(tier, chars) : new Map<FontChunk, string>();
  const fontSetObject = fontSet();

  if (!fontSetObject || typeof fontSetObject.load !== "function") {
    // Environments without the CSS Font Loading API cannot report failures.
    if (options.force) {
      for (const chunk of tierChunks[tier]) {
        if (chunk.state === "error") setChunkState(chunk, "loaded");
      }
    } else {
      for (const chunk of groups.keys()) {
        if (chunk.state === "idle") setChunkState(chunk, "loaded");
      }
    }
    return;
  }

  if (options.force) {
    const onlyChunks = chars.length > 0 ? new Set(groups.keys()) : null;
    const retryWithFreshFace = typeof FontFace === "function" && typeof document !== "undefined";
    for (const chunk of tierChunks[tier]) {
      if (chunk.state !== "error") continue;
      if (onlyChunks && !onlyChunks.has(chunk)) continue;
      if (retryWithFreshFace) {
        retryChunkWithFreshFace(chunk, fontSetObject);
      } else {
        loadChunkWithCss(chunk, fontSetObject, groups.get(chunk) ?? chunkSampleChar(chunk));
      }
    }
    return;
  }

  for (const [chunk, text] of groups) {
    if (chunk.state !== "idle") continue;
    loadChunkWithCss(chunk, fontSetObject, text);
  }
}

/** Test helper: return the store to its initial state. */
export function resetFontStatus(): void {
  for (const tier of FONT_TIERS) {
    for (const chunk of tierChunks[tier]) {
      chunk.state = "idle";
      chunk.epoch += 1;
    }
  }
  status = { ...IDLE };
  emit();
}
