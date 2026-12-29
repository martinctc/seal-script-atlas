import { useSyncExternalStore } from "react";
import type { GlyphTier } from "./types";

/**
 * Explicit webfont load state per glyph tier.
 *
 * The app never treats a failed webfont as a silent system-font fallback:
 * affected glyphs are replaced with labelled placeholders and a retry notice
 * is shown, so an unattested lookalike is never mistaken for a seal form.
 */
export type TierFontState = "idle" | "loading" | "loaded" | "error";

export type FontStatusMap = Record<GlyphTier, TierFontState>;

export const TIER_FONT_FAMILY: Record<Exclude<GlyphTier, "none">, string> = {
  lxgw: "Seal Atlas LXGW",
  reviewed: "Seal Atlas Reviewed",
  provisional: "Seal Atlas Provisional",
  zdic: "Seal Atlas Zdic",
};

export const TIER_FONT_BADGE: Record<Exclude<GlyphTier, "none">, string> = {
  lxgw: "L",
  reviewed: "R",
  provisional: "P",
  zdic: "Z",
};

export const TIER_FONT_FILE: Record<Exclude<GlyphTier, "none">, string> = {
  lxgw: "lxgw-seal-web.woff2",
  reviewed: "seal-atlas-reviewed.woff2",
  provisional: "seal-atlas-provisional.woff2",
  zdic: "seal-atlas-zdic.woff2",
};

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

function setStatus(tier: GlyphTier, next: TierFontState): void {
  if (status[tier] === next) return;
  status = { ...status, [tier]: next };
  emit();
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
 * Ask the browser to load a tier's webfont. Safe to call repeatedly: once a
 * tier is loading, loaded or failed, further calls are no-ops unless `force`
 * requests an explicit user retry.
 */
export function ensureTierFont(tier: GlyphTier, options: { force?: boolean } = {}): void {
  if (tier === "none") return;
  if (!options.force && status[tier] !== "idle") return;

  const fontSet =
    typeof document !== "undefined" && "fonts" in document ? document.fonts : undefined;
  if (!fontSet || typeof fontSet.load !== "function") {
    // Environments without the CSS Font Loading API cannot report failures.
    setStatus(tier, "loaded");
    return;
  }

  const family = TIER_FONT_FAMILY[tier];
  setStatus(tier, "loading");

  // A failed CSS-connected FontFace is terminal: calling fonts.load() again
  // returns the same error. An explicit Retry therefore registers a fresh
  // FontFace with a cache-busting URL so a recovered network can succeed.
  if (options.force && typeof FontFace === "function" && typeof document !== "undefined") {
    const base = new URL(`fonts/${TIER_FONT_FILE[tier]}`, document.baseURI).href;
    const url = `${base}${base.includes("?") ? "&" : "?"}retry=${Date.now()}`;
    const face = new FontFace(family, `url("${url}") format("woff2")`, {
      style: "normal",
      weight: "400",
      display: "block",
    });
    fontSet.add(face);
    face
      .load()
      .then((loaded) => {
        setStatus(tier, loaded.status === "loaded" ? "loaded" : "error");
      })
      .catch(() => {
        setStatus(tier, "error");
      });
    return;
  }

  fontSet
    .load(`16px "${family}"`, "篆")
    .then((faces) => {
      const loaded = faces.length > 0 && faces.every((face) => face.status === "loaded");
      setStatus(tier, loaded ? "loaded" : "error");
    })
    .catch(() => {
      setStatus(tier, "error");
    });
}

/** Test helper: return the store to its initial state. */
export function resetFontStatus(): void {
  status = { ...IDLE };
  emit();
}
