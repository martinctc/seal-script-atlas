import type { Lang } from "./i18n";

export interface ShareState {
  lang: Lang | null;
  text: string | null;
  cell: string | null;
  showProvisional: boolean | null;
}

/**
 * Read the shareable view state from a URL query string. Unknown or invalid
 * values are ignored so a malformed link falls back to normal defaults.
 */
export function parseShareState(search: string): ShareState {
  const params = new URLSearchParams(search);
  const rawLang = params.get("lang");
  const lang: Lang | null = rawLang === "zh" || rawLang === "en" ? rawLang : null;
  const prov = params.get("prov");
  const cell = params.get("cell");
  return {
    lang,
    text: params.has("text") ? (params.get("text") ?? "") : null,
    cell: cell && /^t\d+:\d+$/.test(cell) ? cell : null,
    showProvisional: prov === "0" ? false : prov === "1" ? true : null,
  };
}

export function readShareState(): ShareState {
  if (typeof window === "undefined") {
    return { lang: null, text: null, cell: null, showProvisional: null };
  }
  return parseShareState(window.location.search);
}

/**
 * Build a compact query string for the current view. Default state is omitted
 * so the clean site URL stays canonical.
 */
export function buildShareQuery(state: {
  lang: Lang;
  text: string;
  cell: string | null;
  showProvisional: boolean;
  defaultText: string;
}): string {
  const params = new URLSearchParams();
  if (state.text !== state.defaultText) params.set("text", state.text);
  if (state.lang !== "zh") params.set("lang", state.lang);
  if (!state.showProvisional) params.set("prov", "0");
  if (state.cell) params.set("cell", state.cell);
  const query = params.toString();
  return query ? `?${query}` : "";
}
