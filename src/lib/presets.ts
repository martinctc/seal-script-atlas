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
    hint: "Simplified input, phrase-aware readings",
    text: "天地玄黄，宇宙洪荒。\n日月盈昃，辰宿列张。\n寒来暑往，秋收冬藏。\n闰余成岁，律吕调阳。",
  },
  {
    id: "ambiguity",
    label: "歧义與缺字",
    hint: "Context-needed readings and unattested characters",
    text: "皇后在后宫梳头发；干杯！玻璃碎了。",
  },
  {
    id: "shuowen-xu",
    label: "說文解字 · 序",
    hint: "Traditional input with several variant transcriptions",
    text: "古者庖犧氏之王天下也，仰則觀象於天，俯則觀法於地。",
  },
];

export const DEFAULT_PRESET = PRESETS[0];
