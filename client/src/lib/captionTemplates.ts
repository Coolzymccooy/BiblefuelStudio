export type CaptionTemplateId =
  | 'soft-box'
  | 'editorial-serif'
  | 'cinema-focus'
  | 'liquid-pill'
  | 'editorial-sweep'
  | 'kinetic-slam'
  | 'whisper-script'
  | 'classic-paged';

export type CaptionAccentId = 'gold' | 'ivory' | 'amber' | 'electric';
export type CaptionPositionId = 'lower' | 'safe' | 'center';

export interface SceneScriptCaptions {
  enabled: boolean;
  template?: CaptionTemplateId;
  accent?: CaptionAccentId;
  position?: CaptionPositionId;
}

export interface CaptionTemplateOption {
  id: CaptionTemplateId;
  label: string;
  group: 'Single-line (Timely)' | 'Next-gen Kinetic' | 'Classic';
  description: string;
  usesAccent: boolean;
}

export const DEFAULT_HUMAN_TEMPLATE: CaptionTemplateId = 'soft-box';
export const DEFAULT_CARTOON_TEMPLATE: CaptionTemplateId = 'classic-paged';

export const CAPTION_TEMPLATES: readonly CaptionTemplateOption[] = [
  {
    id: 'soft-box',
    label: 'Soft Box · Single-Line Gold',
    group: 'Single-line (Timely)',
    description: 'Strictly 1 clean line inside a dark frosted pill; only the active word glows warm gold, clearing on pauses.',
    usesAccent: true,
  },
  {
    id: 'editorial-serif',
    label: 'Editorial Condensed Serif',
    group: 'Single-line (Timely)',
    description: 'Strictly 1 line of tall condensed Instrument Serif in crisp white with subtle italic noun lift and clean pauses.',
    usesAccent: false,
  },
  {
    id: 'liquid-pill',
    label: 'Liquid Glass Pill',
    group: 'Single-line (Timely)',
    description: 'A luminous accent pill glides smoothly from word to word over a tight frosted single-line ribbon.',
    usesAccent: true,
  },
  {
    id: 'cinema-focus',
    label: 'A24 Cinema Focus',
    group: 'Next-gen Kinetic',
    description: 'Optical focus-blur pull pairing clean sans with oversized italic serif hero words and a progress hairline.',
    usesAccent: true,
  },
  {
    id: 'editorial-sweep',
    label: 'Editorial Serif & Sweep',
    group: 'Next-gen Kinetic',
    description: 'Tracked small-caps lead-in over Playfair Bold Italic with a self-drawing golden calligraphic underline.',
    usesAccent: true,
  },
  {
    id: 'kinetic-slam',
    label: 'Kinetic Slam + Sparks',
    group: 'Next-gen Kinetic',
    description: 'Short 1–3 word Anton uppercase bursts with snappy spring overshoot and golden spark rays.',
    usesAccent: true,
  },
  {
    id: 'whisper-script',
    label: 'Whisper & Flame',
    group: 'Next-gen Kinetic',
    description: 'Calm narration illuminates on cue while emotional heart-words bloom in handwritten script over a brush highlight.',
    usesAccent: true,
  },
  {
    id: 'classic-paged',
    label: 'Classic Paged (Cartoon)',
    group: 'Classic',
    description: 'Clean paged bold phrases with warm gold active word highlighting.',
    usesAccent: true,
  },
];

export const CAPTION_ACCENTS: readonly { id: CaptionAccentId; label: string; hex: string }[] = [
  { id: 'gold', label: 'Warm Gold', hex: '#F3C25A' },
  { id: 'ivory', label: 'Pure Ivory', hex: '#FFF6E5' },
  { id: 'amber', label: 'Ember Amber', hex: '#FF9F43' },
  { id: 'electric', label: 'Electric Sun', hex: '#FFE047' },
];

export const CAPTION_POSITIONS: readonly { id: CaptionPositionId; label: string }[] = [
  { id: 'lower', label: 'Lower third' },
  { id: 'safe', label: 'Shorts safe' },
  { id: 'center', label: 'Center stage' },
];

export function resolveClientCaptions(
  raw: SceneScriptCaptions | undefined,
  defaultTemplate: CaptionTemplateId,
): Required<SceneScriptCaptions> {
  const validTemplate = CAPTION_TEMPLATES.some((t) => t.id === raw?.template) ? raw!.template! : defaultTemplate;
  const validAccent = CAPTION_ACCENTS.some((a) => a.id === raw?.accent) ? raw!.accent! : 'gold';
  const validPosition = CAPTION_POSITIONS.some((p) => p.id === raw?.position) ? raw!.position! : 'lower';
  return {
    enabled: raw?.enabled !== false,
    template: validTemplate,
    accent: validAccent,
    position: validPosition,
  };
}
