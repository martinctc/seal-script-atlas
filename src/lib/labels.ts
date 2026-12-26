import type { SourceKey, TokenStatus } from "./types";

export const SOURCE_ORDER: SourceKey[] = ["thx", "ccz", "qjz", "dyc"];

export const STATUS_ORDER: TokenStatus[] = [
  "direct",
  "variant",
  "context",
  "missing",
];

export const RADICAL_LABELS: Record<string, string> = {
  "1": "一",
};

/** Format `kSEAL_Rad` ("1.3D000") for display. */
export function formatRadical(rad: string): { number: string; code: string } | null {
  const match = /^(\d+)\.([0-9A-F]{5})$/i.exec(rad);
  if (!match) return null;
  return { number: match[1], code: `U+${match[2].toUpperCase()}` };
}

/** Decode a kSEAL_MCJK hex value (used only for the documented deviation note). */
export function codePointFromHex(hex: string): string {
  const cp = Number.parseInt(hex, 16);
  return Number.isFinite(cp) ? String.fromCodePoint(cp) : hex;
}

export function truncateMiddle(value: string, max = 42): string {
  if (value.length <= max) return value;
  const head = Math.ceil((max - 1) / 2);
  const tail = Math.floor((max - 1) / 2);
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}
