import { createTikTokStyleCaptions, type Caption } from "@remotion/captions";
import { resolveCaptionTemplate, DEFAULT_HUMAN_TEMPLATE } from "../../src/lib/sceneScript/captionTemplates.js";
import type { Word } from "./types";

export type PagedWords = {
  words: Word[];
  start: number;
  end: number;
  index: number;
};

export type ActivePage = {
  page: PagedWords;
  showFrom: number;
  showTo: number;
  hardNext: boolean;
};

const SENTENCE_END = /[.!?]["'”’)\]]*$/;
const CLAUSE_END = /[.!?,;:]["'”’)\]]*$/;
const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "but", "by", "did", "do", "for", "from",
  "got", "had", "has", "have", "he", "her", "him", "his", "how", "i", "if", "in", "into", "is",
  "it", "its", "just", "may", "me", "my", "no", "not", "of", "on", "one", "or", "our", "out",
  "she", "so", "still", "than", "that", "the", "their", "them", "then", "there", "these", "they",
  "this", "those", "to", "too", "up", "us", "was", "we", "were", "what", "when", "where", "which",
  "while", "who", "whos", "will", "with", "would", "you", "your",
]);

const cleanToken = (s: string) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Fallback word timing when a line has text but no per-word boundaries:
 * split into individual words proportional to length so paging never produces
 * a giant unpaged wall of text.
 */
export function ensureTimedWords(words: readonly Word[], fallbackText: string, dur: number): Word[] {
  const valid = (words || []).filter((w) => w && String(w.text || "").trim());
  if (valid.length > 0) return valid.map((w) => ({ text: w.text.trim(), start: w.start, end: Math.max(w.start, w.end) }));
  const tokens = String(fallbackText || "").trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const totalDur = Math.max(0.2, Number(dur) || tokens.length * 0.28);
  const weights = tokens.map((w) => Math.max(1, cleanToken(w).length));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let cursor = 0;
  return tokens.map((text, i) => {
    const span = (weights[i] / totalWeight) * totalDur;
    const item = { text, start: cursor, end: cursor + span };
    cursor += span;
    return item;
  });
}

/**
 * Split timed words (in any consistent seconds clock: line-local or film-global)
 * into crisp, timely pages using @remotion/captions' createTikTokStyleCaptions
 * plus strict per-template word/character/punctuation caps so captions never
 * overflow onto 3+ lines or linger clumsily across pauses.
 */
export function buildCaptionPages(
  words: readonly Word[],
  templateId: string = DEFAULT_HUMAN_TEMPLATE,
): PagedWords[] {
  const list = (words || []).filter((w) => w && String(w.text || "").trim());
  if (!list.length) return [];
  const tpl = resolveCaptionTemplate(templateId, DEFAULT_HUMAN_TEMPLATE);

  // Convert into @remotion/captions Caption[] with sentence/clause break hints.
  const captions: Caption[] = list.map((w, i) => {
    const text = i === 0 ? w.text.trim() : ` ${w.text.trim()}`;
    const startMs = Math.round(w.start * 1000);
    const endMs = Math.max(startMs + 20, Math.round(w.end * 1000));
    const endsBreak = tpl.breakOnComma ? CLAUSE_END.test(w.text.trim()) : SENTENCE_END.test(w.text.trim());
    return {
      text,
      startMs,
      endMs,
      timestampMs: Math.round((startMs + endMs) / 2),
      confidence: 1,
      ...(endsBreak ? { pageBreakAfter: true } : {}),
    } as Caption;
  });

  const { pages: rawPages } = createTikTokStyleCaptions({
    captions,
    combineTokensWithinMilliseconds: tpl.maxMs,
    breakOnSilenceAfterMilliseconds: tpl.silenceBreakMs,
  });

  // Refine each @remotion/captions page to honor strict maxWords & maxChars
  // so 1-line templates stay strictly on 1 line even during fast speech.
  const refined: Word[][] = [];
  for (const rawPage of rawPages) {
    const pageWords: Word[] = rawPage.tokens
      .map((tk) => ({ text: tk.text.trim(), start: tk.fromMs / 1000, end: tk.toMs / 1000 }))
      .filter((w) => w.text.length > 0);
    if (!pageWords.length) continue;

    let cur: Word[] = [];
    for (const w of pageWords) {
      const prev = cur[cur.length - 1];
      const nextText = cur.length ? `${cur.map((x) => x.text).join(" ")} ${w.text}` : w.text;
      const hitPunct = prev && (tpl.breakOnComma ? CLAUSE_END.test(prev.text) : SENTENCE_END.test(prev.text));
      const hitLimit = cur.length > 0 && (cur.length >= tpl.maxWords || nextText.length > tpl.maxChars);
      if (hitPunct || hitLimit) {
        if (cur.length) refined.push(cur);
        cur = [w];
      } else {
        cur.push(w);
      }
    }
    if (cur.length) refined.push(cur);
  }

  // Orphan rescue only for multi-line/flowing templates when the lone word wasn't
  // split by punctuation or silence and fits cleanly in the target width.
  if (!tpl.strictOneLine && refined.length >= 2) {
    const last = refined[refined.length - 1];
    const before = refined[refined.length - 2];
    const tail = before[before.length - 1];
    const silenceGapMs = (last[0].start - tail.end) * 1000;
    const hardBreak = SENTENCE_END.test(tail.text) || silenceGapMs > tpl.silenceBreakMs;
    if (last.length === 1 && !hardBreak && before.length > 2) {
      const moved = [tail, last[0]];
      if (moved.map((x) => x.text).join(" ").length <= tpl.maxChars) {
        refined[refined.length - 2] = before.slice(0, -1);
        refined[refined.length - 1] = moved;
      }
    }
  }

  return refined.map((chunk, index) => ({
    words: chunk,
    start: chunk[0].start,
    end: chunk[chunk.length - 1].end,
    index,
  }));
}

/**
 * Determine which page (if any) should be visible at time `t` (same clock as pages),
 * clearing cleanly during pauses so the shot breathes.
 */
export function activeCaptionPage(
  pages: readonly PagedWords[],
  t: number,
  templateId: string = DEFAULT_HUMAN_TEMPLATE,
  maxEnd: number = Infinity,
): ActivePage | null {
  if (!pages.length) return null;
  const tpl = resolveCaptionTemplate(templateId, DEFAULT_HUMAN_TEMPLATE);
  const lead = tpl.clearOnSilence ? 0.05 : 0.08;

  let index = -1;
  for (let i = 0; i < pages.length; i += 1) {
    if (t >= pages[i].start - lead) index = i;
  }
  if (index < 0) return null;

  const page = pages[index];
  const next = pages[index + 1];
  const showFrom = page.start - lead;
  const nextFrom = next ? next.start - lead : Infinity;
  const lingerTo = Math.min(page.end + tpl.lingerSec, maxEnd);
  const showTo = Math.min(nextFrom, lingerTo);
  if (t > showTo) return null;

  return { page, showFrom, showTo, hardNext: nextFrom <= lingerTo };
}

/**
 * Pick the single most meaningful content word in a short phrase (for editorial
 * serif lift, calligraphic underline, handwritten heart-word, or spark burst).
 * Deterministic and language-agnostic: favors longer non-stop words, breaking
 * ties toward the emotional payoff near the end of the phrase.
 */
export function pickHeroWordIndex(words: readonly Word[]): number {
  if (!words.length) return -1;
  if (words.length === 1) return 0;
  let bestIdx = -1;
  let bestScore = -1;
  words.forEach((w, i) => {
    const c = cleanToken(w.text);
    if (!c) return;
    if (STOP_WORDS.has(c)) return;
    const isCapitalizedMid = i > 0 && /^[A-Z]/.test(w.text);
    const hasEndPunct = /[.!?]$/.test(w.text);
    const score = c.length + (isCapitalizedMid ? 3 : 0) + (hasEndPunct ? 1.5 : 0) + i * 0.15;
    if (score >= bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  });
  return bestIdx >= 0 ? bestIdx : words.length - 1;
}
