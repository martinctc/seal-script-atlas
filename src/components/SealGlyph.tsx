import { TIER_FONT_BADGE, useGlyphFontState } from "../lib/fontStatus";
import { getCopy, getTierInfo, type Lang } from "../lib/i18n";
import type { GlyphTier, ResolvedIdentity } from "../lib/types";

interface SealGlyphProps {
  identity?: ResolvedIdentity | null;
  size?: "sm" | "md" | "lg" | "xl" | "hero";
  showProvisional?: boolean;
  /** Render a placeholder even when the glyph is provisional and hidden. */
  placeholder?: string;
  className?: string;
  lang: Lang;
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
  lang,
}: SealGlyphProps) {
  const copy = getCopy(lang);
  const tierInfo = getTierInfo(lang);
  const resolution = glyphTier(identity, showProvisional);
  const fontState = useGlyphFontState(identity?.glyph.tier ?? "none", identity?.char);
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
        aria-label={copy.glyph.noAssetAria(identity!.code)}
        title={copy.glyph.noAssetTitle}
      >
        <span className="seal-glyph__placeholder" aria-hidden="true">
          {placeholder ?? copy.glyph.placeholderNoAsset}
        </span>
        <span className="sr-only">{copy.glyph.noAssetSr}</span>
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
        aria-label={
          isZdic ? copy.glyph.hiddenZdicAria(identity!.code) : copy.glyph.hiddenProvAria(identity!.code)
        }
        title={isZdic ? copy.glyph.hiddenZdicTitle : copy.glyph.hiddenProvTitle}
      >
        <span className="seal-glyph__placeholder" aria-hidden="true">
          {isZdic ? "Z" : "P"}
        </span>
        <span className="sr-only">
          {isZdic ? copy.glyph.hiddenZdicSr : copy.glyph.hiddenProvSr}
        </span>
      </span>
    );
  }

  const tierLabel = tierInfo[resolution].label;

  if (fontState === "error") {
    return (
      <span
        className={`${base} seal-glyph--font-error`}
        role="img"
        aria-label={copy.glyph.fontFailedAria(identity!.code, tierLabel)}
        title={copy.glyph.fontFailedTitle}
      >
        <span className="seal-glyph__placeholder" aria-hidden="true">
          {TIER_FONT_BADGE[resolution]}
        </span>
        <span className="sr-only">{copy.glyph.fontFailedSr}</span>
      </span>
    );
  }

  return (
    <span
      className={`${base} seal-glyph--${resolution}`}
      role="img"
      aria-label={copy.glyph.labelAria(identity!.code, tierLabel)}
      title={copy.glyph.labelTitle(identity!.code, tierLabel)}
    >
      {identity!.char}
    </span>
  );
}
