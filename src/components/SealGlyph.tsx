import { TIER_INFO } from "../lib/labels";
import type { GlyphTier, ResolvedIdentity } from "../lib/types";

interface SealGlyphProps {
  identity?: ResolvedIdentity | null;
  size?: "sm" | "md" | "lg" | "xl" | "hero";
  showProvisional?: boolean;
  /** Render a placeholder even when the glyph is provisional and hidden. */
  placeholder?: string;
  className?: string;
}

export function glyphTier(
  identity: ResolvedIdentity | null | undefined,
  showProvisional: boolean,
): GlyphTier | "hidden" | "empty" {
  if (!identity) return "empty";
  const tier: GlyphTier = identity.glyph.tier;
  if (tier === "none") return "none";
  // Provisional Kaiyuan traces and unverified 漢典 gap fills are both hidden
  // by the single "Show provisional & unverified" toggle.
  if ((tier === "provisional" || tier === "zdic") && !showProvisional) return "hidden";
  return tier;
}

/**
 * One glyph witness. The font is selected strictly from the glyph's own tier:
 * provisional Kaiyuan traces and unverified 漢典 gap fills are never silently
 * presented as reviewed.
 */
export function SealGlyph({
  identity,
  size = "md",
  showProvisional = true,
  placeholder,
  className = "",
}: SealGlyphProps) {
  const resolution = glyphTier(identity, showProvisional);
  const base = `seal-glyph seal-glyph--${size} ${className}`.trim();

  if (resolution === "empty") {
    return (
      <span className={`${base} seal-glyph--empty`} aria-hidden="true">
        {placeholder ?? ""}
      </span>
    );
  }

  if (resolution === "none") {
    return (
      <span
        className={`${base} seal-glyph--none`}
        role="img"
        aria-label={`${identity!.code}: no glyph asset`}
        title="Attested identity, but no bundled glyph asset at the pinned commits"
      >
        <span className="seal-glyph__placeholder" aria-hidden="true">
          {placeholder ?? "□"}
        </span>
        <span className="sr-only">No glyph asset</span>
      </span>
    );
  }

  if (resolution === "hidden") {
    const tier = identity!.glyph.tier;
    const isZdic = tier === "zdic";
    return (
      <span
        className={`${base} seal-glyph--hidden seal-glyph--hidden-${tier}`}
        role="img"
        aria-label={`${identity!.code}: ${isZdic ? "unverified 漢典 glyph" : "provisional glyph"} hidden`}
        title={`${
          isZdic ? "Unverified 漢典 glyph" : "Provisional glyph"
        } hidden (toggle “Show provisional & unverified” to view)`}
      >
        <span className="seal-glyph__placeholder" aria-hidden="true">
          {isZdic ? "Z" : "P"}
        </span>
        <span className="sr-only">{isZdic ? "Unverified 漢典 glyph hidden" : "Provisional glyph hidden"}</span>
      </span>
    );
  }

  return (
    <span
      className={`${base} seal-glyph--${resolution}`}
      role="img"
      aria-label={`${identity!.code} (${TIER_INFO[resolution].label})`}
      title={`${identity!.code} · ${TIER_INFO[resolution].label}`}
    >
      {identity!.char}
    </span>
  );
}
