export interface Preset {
  id: string;
  label: string;
  hint: string;
  text: string;
}

export const PRESETS: Preset[] = [
  {
    id: "qianziwen",
    label: "千字文 · 開篇",
    hint: "Traditional input, phrase-aware readings",
    text: "天地玄黃，宇宙洪荒。\n日月盈昃，辰宿列張。\n寒來暑往，秋收冬藏。\n閏餘成歲，律呂調陽。",
  },
  {
    id: "ambiguity",
    label: "歧義與缺字",
    hint: "Traditional input with one context-needed reading and three unattested characters",
    text: "皇后在後宮梳頭髮；乾杯！玻璃碎了。",
  },
  {
    id: "shuowen-xu",
    label: "說文解字 · 序",
    hint: "Traditional input with several variant transcriptions",
    text: "古者庖犧氏之王天下也，仰則觀象於天，俯則觀法於地。",
  },
];

export const DEFAULT_PRESET = PRESETS[0];
