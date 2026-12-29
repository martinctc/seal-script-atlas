import type { ResolvedIdentity } from "./types";

/** Wikimedia Commons page for the CCZ scan a glyph was traced from. */
export function commonsUrl(identity: ResolvedIdentity): string | null {
  if (!identity.cczTitle) return null;
  return `https://commons.wikimedia.org/wiki/${encodeURI(identity.cczTitle.replace(/ /g, "_"))}`;
}
