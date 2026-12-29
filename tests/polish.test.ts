import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ensureTierFont,
  getFontStatus,
  resetFontStatus,
  subscribeFontStatus,
} from "../src/lib/fontStatus";
import { buildShareQuery, parseShareState } from "../src/lib/urlState";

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
    ensureTierFont("lxgw");
    expect(getFontStatus().lxgw).toBe("loading");
    expect(load).toHaveBeenCalledWith('16px "Seal Atlas LXGW"', "篆");
    expect(listener).toHaveBeenCalled();

    resolveLoad([{ status: "loaded" }]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getFontStatus().lxgw).toBe("loaded");
    // Loaded tiers are not requested again.
    ensureTierFont("lxgw");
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

    ensureTierFont("reviewed");
    rejectLoad(new Error("network down"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getFontStatus().reviewed).toBe("error");

    ensureTierFont("reviewed");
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
    ensureTierFont("provisional");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getFontStatus().provisional).toBe("error");
  });
});
