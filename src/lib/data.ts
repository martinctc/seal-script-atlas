import glyphJson from "../data/glyphs.json";
import sealJson from "../data/seal-data.json";
import { createSealIndex } from "./engine";
import type { RawGlyphData, RawSealData } from "./types";

export const sealData = sealJson as unknown as RawSealData;
export const glyphData = glyphJson as unknown as RawGlyphData;

/** Singleton index over the generated JSON; imported by the app and tests. */
export const sealIndex = createSealIndex(sealData, glyphData);
