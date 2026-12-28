export type Word = { text: string; start: number; end: number };

export type CaptionTemplateId =
  | "soft-box"
  | "editorial-serif"
  | "cinema-focus"
  | "liquid-pill"
  | "editorial-sweep"
  | "kinetic-slam"
  | "whisper-script"
  | "classic-paged";

export type CaptionAccentId = "gold" | "ivory" | "amber" | "electric";
export type CaptionPositionId = "lower" | "safe" | "center";

export type CaptionStyle = {
  template: CaptionTemplateId;
  accent: CaptionAccentId;
  position: CaptionPositionId;
};

export type FontUrls = {
  sans?: string;
  serif?: string;
  serifItalic?: string;
  editorial?: string;
  editorialItalic?: string;
  playfairItalic?: string;
  display?: string;
  script?: string;
};

export type Line = {
  id: string;
  kind: "narration" | "scripture" | "reference" | "chant";
  text: string;
  emphasis: boolean;
  start: number;
  dur: number;
  gap: number;
  words: Word[];
  label: string;
  reference: string;
};

export type ShotLook = { filter: string; flip: boolean; zoom: number; x: number; y: number };

/** A shot's place in the video and how its clip fills it (see sceneScript/refine.js). */
export type Shot = {
  id: string;
  from: number;
  to: number;
  src: string;
  rate: number;
  trimFrom: number;
  trimTo: number;
  hold: number;
  look: ShotLook;
};

export type MusicSection = {
  id: string;
  src: string;
  from: number;
  to: number;
  base: number;
  first: boolean;
  gated: boolean;
};

export type RenderData = {
  fps: number;
  width: number;
  height: number;
  total: number;
  intro: number;
  title: string;
  reference: string;
  captions: boolean;
  captionStyle?: CaptionStyle;
  lines: Line[];
  voice: { id: string; start: number; src: string }[];
  shots: Shot[];
  music: MusicSection[];
  drop: { from: number; to: number } | null;
  hit: number | null;
  heartbeat: { src: string; from: number; to: number } | null;
  impact: { src: string; at: number } | null;
  endCard: { reference: string; text: string; at: number } | null;
  fonts: FontUrls;
  brand: string;
};
