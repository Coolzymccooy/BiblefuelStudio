/**
 * Shared Remotion caption templates for Scene Script (Human) and Cartoon mode.
 * Pure and browser-safe (no Node imports), so both the Express API and the
 * Remotion webpack bundle can import it directly.
 */

export const DEFAULT_HUMAN_TEMPLATE = "soft-box";
export const DEFAULT_CARTOON_TEMPLATE = "classic-paged";
export const DEFAULT_ACCENT = "gold";
export const DEFAULT_POSITION = "lower";

export const CAPTION_TEMPLATES = Object.freeze([
  Object.freeze({
    id: "soft-box",
    label: "Soft Box · Single-Line Gold",
    tag: "Recommended",
    description: "Strictly 1 clean line in a tight dark frosted pill; only the active word glows warm gold, clearing cleanly on every pause.",
    strictOneLine: true,
    maxWords: 3,
    maxChars: 17,
    maxMs: 1200,
    silenceBreakMs: 280,
    lingerSec: 0.16,
    clearOnSilence: true,
    breakOnComma: true,
  }),
  Object.freeze({
    id: "editorial-serif",
    label: "Editorial Condensed Serif",
    tag: "Editorial",
    description: "Strictly 1 line of tall condensed Instrument Serif in crisp pure white with subtle italic lift on key nouns and clean pause clearing.",
    strictOneLine: true,
    maxWords: 3,
    maxChars: 19,
    maxMs: 1250,
    silenceBreakMs: 280,
    lingerSec: 0.16,
    clearOnSilence: true,
    breakOnComma: true,
  }),
  Object.freeze({
    id: "cinema-focus",
    label: "A24 Cinema Focus",
    tag: "Prestige",
    description: "Rack-focus blur pull pairing crisp sans with oversized Cormorant Garamond italic hero words in warm gold aura and a subtle progress hairline.",
    strictOneLine: false,
    maxWords: 4,
    maxChars: 24,
    maxMs: 1450,
    silenceBreakMs: 320,
    lingerSec: 0.24,
    clearOnSilence: true,
    breakOnComma: false,
  }),
  Object.freeze({
    id: "liquid-pill",
    label: "Liquid Glass Pill",
    tag: "Next-Gen Shorts",
    description: "A single luminous accent pill smoothly glides from word to word via spring physics over a frosted dark-glass single-line ribbon.",
    strictOneLine: true,
    maxWords: 3,
    maxChars: 18,
    maxMs: 1200,
    silenceBreakMs: 280,
    lingerSec: 0.18,
    clearOnSilence: true,
    breakOnComma: true,
  }),
  Object.freeze({
    id: "editorial-sweep",
    label: "Editorial Serif & Sweep",
    tag: "BibleFuel Gold",
    description: "Tracked small-caps lead-in over Playfair Bold Italic with a self-drawing golden calligraphic brush underline beneath the key word.",
    strictOneLine: false,
    maxWords: 5,
    maxChars: 26,
    maxMs: 1650,
    silenceBreakMs: 320,
    lingerSec: 0.26,
    clearOnSilence: true,
    breakOnComma: false,
  }),
  Object.freeze({
    id: "kinetic-slam",
    label: "Kinetic Slam + Sparks",
    tag: "High Energy",
    description: "Punchy 1–3 word Anton condensed uppercase bursts with snappy spring overshoot, automatic big hero beats, and golden spark rays.",
    strictOneLine: true,
    maxWords: 3,
    maxChars: 16,
    maxMs: 1050,
    silenceBreakMs: 280,
    lingerSec: 0.18,
    clearOnSilence: true,
    breakOnComma: true,
  }),
  Object.freeze({
    id: "whisper-script",
    label: "Whisper & Flame",
    tag: "Prayer / Story",
    description: "Calm words illuminate on cue while emotional heart-words bloom in handwritten Caveat script over a translucent sweeping gold brushstroke.",
    strictOneLine: false,
    maxWords: 4,
    maxChars: 24,
    maxMs: 1500,
    silenceBreakMs: 320,
    lingerSec: 0.24,
    clearOnSilence: true,
    breakOnComma: false,
  }),
  Object.freeze({
    id: "classic-paged",
    label: "Classic Paged (Cartoon)",
    tag: "Classic",
    description: "Cartoon mode's clean paged Montserrat bold phrases with active gold words, breaking on sentences, pauses, and word cap.",
    strictOneLine: false,
    maxWords: 6,
    maxChars: 34,
    maxMs: 1900,
    silenceBreakMs: 350,
    lingerSec: 0.5,
    clearOnSilence: false,
    breakOnComma: false,
  }),
]);

export const CAPTION_ACCENTS = Object.freeze({
  gold: Object.freeze({ id: "gold", label: "Warm Gold", hex: "#F3C25A", deep: "#D49B35", ink: "#140E06", glow: "rgba(243, 194, 90, 0.42)" }),
  ivory: Object.freeze({ id: "ivory", label: "Pure Ivory", hex: "#FFF6E5", deep: "#E6D5B8", ink: "#12100C", glow: "rgba(255, 246, 229, 0.36)" }),
  amber: Object.freeze({ id: "amber", label: "Ember Amber", hex: "#FF9F43", deep: "#E6721A", ink: "#160B02", glow: "rgba(255, 159, 67, 0.45)" }),
  electric: Object.freeze({ id: "electric", label: "Electric Sun", hex: "#FFE047", deep: "#E8B900", ink: "#120F02", glow: "rgba(255, 224, 71, 0.48)" }),
});

export const CAPTION_POSITIONS = Object.freeze([
  Object.freeze({ id: "lower", label: "Lower third", paddingBottomRatio: 0.23 }),
  Object.freeze({ id: "safe", label: "Shorts safe", paddingBottomRatio: 0.285 }),
  Object.freeze({ id: "center", label: "Center stage", paddingBottomRatio: 0.44 }),
]);

const TEMPLATE_BY_ID = new Map(CAPTION_TEMPLATES.map((t) => [t.id, t]));
const POSITION_BY_ID = new Map(CAPTION_POSITIONS.map((p) => [p.id, p]));

export const isCaptionTemplate = (id) => typeof id === "string" && TEMPLATE_BY_ID.has(id);
export const isCaptionAccent = (id) => typeof id === "string" && Object.hasOwn(CAPTION_ACCENTS, id);
export const isCaptionPosition = (id) => typeof id === "string" && POSITION_BY_ID.has(id);

export function resolveCaptionTemplate(id, fallback = DEFAULT_HUMAN_TEMPLATE) {
  return (isCaptionTemplate(id) ? TEMPLATE_BY_ID.get(id) : TEMPLATE_BY_ID.get(fallback)) || CAPTION_TEMPLATES[0];
}

export function resolveCaptionAccent(id) {
  return isCaptionAccent(id) ? CAPTION_ACCENTS[id] : CAPTION_ACCENTS[DEFAULT_ACCENT];
}

export function resolveCaptionPosition(id) {
  return (isCaptionPosition(id) ? POSITION_BY_ID.get(id) : POSITION_BY_ID.get(DEFAULT_POSITION)) || CAPTION_POSITIONS[0];
}

/**
 * Normalise a project's stored `captions` object, preserving backwards
 * compatibility for older projects that only stored `{ enabled }`.
 */
export function normaliseCaptions(raw, fallbackTemplate = DEFAULT_HUMAN_TEMPLATE) {
  const src = raw && typeof raw === "object" ? raw : {};
  return {
    enabled: src.enabled !== false,
    template: isCaptionTemplate(src.template) ? src.template : fallbackTemplate,
    accent: isCaptionAccent(src.accent) ? src.accent : DEFAULT_ACCENT,
    position: isCaptionPosition(src.position) ? src.position : DEFAULT_POSITION,
  };
}

/** Merge a partial PATCH `{ enabled?, template?, accent?, position? }` onto existing captions. */
export function mergeCaptionsEdit(current, patch, fallbackTemplate = DEFAULT_HUMAN_TEMPLATE) {
  const base = normaliseCaptions(current, fallbackTemplate);
  if (!patch || typeof patch !== "object") return base;
  return {
    enabled: typeof patch.enabled === "boolean" ? patch.enabled : base.enabled,
    template: isCaptionTemplate(patch.template) ? patch.template : base.template,
    accent: isCaptionAccent(patch.accent) ? patch.accent : base.accent,
    position: isCaptionPosition(patch.position) ? patch.position : base.position,
  };
}
