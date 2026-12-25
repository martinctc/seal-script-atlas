import glyphJson from "../data/glyphs.json";
import sealJson from "../data/seal-data.json";
import { createSealIndex } from "./engine";
import type { RawGlyphData, RawSealData, ResolvedIdentity } from "./types";

export const sealData = sealJson as unknown as RawSealData;
export const glyphData = glyphJson as unknown as RawGlyphData;

/** Singleton index over the generated JSON; imported by the app and tests. */
export const sealIndex = createSealIndex(sealData, glyphData);

/** Wikimedia Commons page for the CCZ scan a glyph was traced from. */
export function commonsUrl(identity: ResolvedIdentity): string | null {
  if (!identity.cczTitle) return null;
  return `https://commons.wikimedia.org/wiki/${encodeURI(identity.cczTitle.replace(/ /g, "_"))}`;
}
