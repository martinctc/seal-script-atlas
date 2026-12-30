import { afterEach, describe, expect, it, vi } from "vitest";
import manifest from "../src/data/font-chunks.json";
import {
  ensureTierFont,
  getFontStatus,
  getGlyphFontState,
  resetFontStatus,
  subscribeFontStatus,
} from "../src/lib/fontStatus";
import { buildShareQuery, parseShareState } from "../src/lib/urlState";

const LXGW_CHAR = String.fromCodePoint(0x3d003);
const REVIEWED_CHAR = String.fromCodePoint(0x3d001);
const PROVISIONAL_CHAR = String.fromCodePoint(0x3d121);

afterEach(() => {
  resetFontStatus();
  vi.unstubAllGlobals();
});

describe("shareable URL state", () => {
  it("parses valid parameters and ignores invalid values", () => {
    expect(parseShareState("?lang=en&text=%E7%8E%89&cell=t0%3A0&prov=0")).toEqual({
      lang: "en",
      text: "玉",
      cell: "t0:0",
      showProvisional: false,
    });
    expect(parseShareState("?lang=zh&text=&prov=1&cell=t12:1")).toEqual({
      lang: "zh",
      text: "",
      cell: "t12:1",
      showProvisional: true,
    });
    expect(parseShareState("")).toEqual({
      lang: null,
      text: null,
      cell: null,
      showProvisional: null,
    });
    expect(parseShareState("?lang=fr&cell=evil&prov=maybe")).toEqual({
      lang: null,
      text: null,
      cell: null,
      showProvisional: null,
    });
  });

  it("omits default state from generated query strings", () => {
    expect(
      buildShareQuery({
        lang: "zh",
        text: "天地玄黃",
        cell: null,
        showProvisional: true,
        defaultText: "天地玄黃",
      }),
    ).toBe("");
    const custom = buildShareQuery({
      lang: "en",
      text: "玉",
      cell: "t0:0",
      showProvisional: false,
      defaultText: "天地玄黃",
    });
    expect(parseShareState(custom)).toEqual({
      lang: "en",
      text: "玉",
      cell: "t0:0",
      showProvisional: false,
    });
  });
});

describe("webfont failure tracking", () => {
  it("transitions idle → loading → loaded and notifies subscribers", async () => {
    resetFontStatus();
    let resolveLoad!: (faces: Array<{ status: string }>) => void;
    const load = vi.fn(
      () =>
        new Promise<Array<{ status: string }>>((resolve) => {
          resolveLoad = resolve;
        }),
    );
    vi.stubGlobal("document", { fonts: { load } });
    const listener = vi.fn();
    const unsubscribe = subscribeFontStatus(listener);

    expect(getFontStatus().lxgw).toBe("idle");
    ensureTierFont("lxgw", { chars: LXGW_CHAR });
    expect(getFontStatus().lxgw).toBe("loading");
    expect(load).toHaveBeenCalledWith('16px "Seal Atlas LXGW"', LXGW_CHAR);
    expect(listener).toHaveBeenCalled();

    resolveLoad([{ status: "loaded" }]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getFontStatus().lxgw).toBe("loaded");
    expect(getGlyphFontState("lxgw", LXGW_CHAR)).toBe("loaded");
    // Loaded chunks are not requested again.
    ensureTierFont("lxgw", { chars: LXGW_CHAR });
    expect(load).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it("marks failed loads as errors and only retries when forced", async () => {
    resetFontStatus();
    let rejectLoad!: (error: Error) => void;
    const load = vi.fn(
      () =>
        new Promise<Array<{ status: string }>>((_resolve, reject) => {
          rejectLoad = reject;
        }),
    );
    vi.stubGlobal("document", { fonts: { load } });

    ensureTierFont("reviewed", { chars: REVIEWED_CHAR });
    rejectLoad(new Error("network down"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getFontStatus().reviewed).toBe("error");
    expect(getGlyphFontState("reviewed", REVIEWED_CHAR)).toBe("error");

    ensureTierFont("reviewed", { chars: REVIEWED_CHAR });
    expect(load).toHaveBeenCalledTimes(1);
    ensureTierFont("reviewed", { force: true });
    expect(load).toHaveBeenCalledTimes(2);
    expect(getFontStatus().reviewed).toBe("loading");

    rejectLoad(new Error("still down"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getFontStatus().reviewed).toBe("error");
  });

  it("treats an empty match list as a failure", async () => {
    resetFontStatus();
    const load = vi.fn(() => Promise.resolve([]));
    vi.stubGlobal("document", { fonts: { load } });
    ensureTierFont("provisional", { chars: PROVISIONAL_CHAR });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getFontStatus().provisional).toBe("error");
    expect(getGlyphFontState("provisional", PROVISIONAL_CHAR)).toBe("error");
  });

  it("loads only requested chunks and isolates per-chunk failures", async () => {
    resetFontStatus();
    const tier = manifest.tiers.provisional;
    const parseRange = (text: string) => {
      const token = text.split(",")[0].replace(/^U\+/i, "");
      const [start] = token.split("-");
      return Number.parseInt(start, 16);
    };
    const first = String.fromCodePoint(parseRange(tier.chunks[0].unicodeRange));
    const secondChunk = tier.chunks[1];
    const second = String.fromCodePoint(parseRange(secondChunk.unicodeRange));
    const resolvers = new Map<string, Array<(faces: Array<{ status: string }>) => void>>();
    const rejectors = new Map<string, Array<(error: Error) => void>>();
    const load = vi.fn(
      (_spec: string, text: string) =>
        new Promise<Array<{ status: string }>>((resolve, reject) => {
          const list = resolvers.get(text) ?? [];
          list.push(resolve);
          resolvers.set(text, list);
          const rejects = rejectors.get(text) ?? [];
          rejects.push(reject);
          rejectors.set(text, rejects);
        }),
    );
    vi.stubGlobal("document", { fonts: { load } });

    ensureTierFont("provisional", { chars: [first, second] });
    expect(load).toHaveBeenCalledTimes(2);
    expect(getGlyphFontState("provisional", first)).toBe("loading");
    expect(getGlyphFontState("provisional", second)).toBe("loading");

    const firstReject = rejectors.get(first)?.[0];
    const secondResolve = resolvers.get(second)?.[0];
    expect(firstReject).toBeDefined();
    expect(secondResolve).toBeDefined();
    firstReject!(new Error("chunk failed"));
    secondResolve!([{ status: "loaded" }]);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(getGlyphFontState("provisional", first)).toBe("error");
    expect(getGlyphFontState("provisional", second)).toBe("loaded");
    expect(getFontStatus().provisional).toBe("error");
  });

  it("retries failed chunks with fresh cache-busting FontFace objects", async () => {
    resetFontStatus();
    const instances: FakeFontFace[] = [];
    class FakeFontFace {
      status = "unloaded";
      constructor(
        public family: string,
        public source: string,
        public descriptors: Record<string, string>,
      ) {
        instances.push(this);
      }
      load() {
        this.status = "loaded";
        return Promise.resolve(this);
      }
    }
    const load = vi.fn(() => Promise.reject(new Error("broken CSS face")));
    const add = vi.fn();
    vi.stubGlobal("FontFace", FakeFontFace);
    vi.stubGlobal("document", {
      baseURI: "https://example.test/atlas/",
      fonts: { load, add },
    });

    ensureTierFont("reviewed", { chars: REVIEWED_CHAR });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getFontStatus().reviewed).toBe("error");

    ensureTierFont("reviewed", { force: true });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(add).toHaveBeenCalledTimes(1);
    expect(instances).toHaveLength(1);
    expect(instances[0].family).toBe("Seal Atlas Reviewed");
    expect(instances[0].source).toMatch(/seal-atlas-reviewed(?:\.part-\d+)?\.woff2/);
    expect(instances[0].source).toContain("retry=");
    expect(instances[0].descriptors.unicodeRange).toContain("U+");
    expect(getFontStatus().reviewed).toBe("loaded");
    expect(getGlyphFontState("reviewed", REVIEWED_CHAR)).toBe("loaded");
  });
});
