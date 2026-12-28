import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useVideoConfig } from "remotion";
import {
  DEFAULT_HUMAN_TEMPLATE,
  resolveCaptionAccent,
  resolveCaptionPosition,
  resolveCaptionTemplate,
} from "../../src/lib/sceneScript/captionTemplates.js";
import { activeCaptionPage, buildCaptionPages, pickHeroWordIndex } from "./captionPages";
import { DISPLAY, EDITORIAL, EDITORIAL_ITALIC, PLAYFAIR_ITALIC, SANS, SCRIPT, SERIF_ITALIC } from "./fonts";
import type { CaptionStyle, Word } from "./types";

const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SHADOW_CINEMA = "0 4px 24px rgba(0,0,0,0.88), 0 2px 6px rgba(0,0,0,0.95)";
const SHADOW_EDITORIAL = "0 3px 16px rgba(0,0,0,0.82), 0 1px 4px rgba(0,0,0,0.92)";

let measureCtx: CanvasRenderingContext2D | null | undefined;
function getMeasurer(): CanvasRenderingContext2D | null {
  if (measureCtx === undefined) {
    try {
      measureCtx = document.createElement("canvas").getContext("2d");
    } catch {
      measureCtx = null;
    }
  }
  return measureCtx;
}

function measureWidth(text: string, font: string, fallbackCharPx: number): number {
  const ctx = getMeasurer();
  if (!ctx) return text.length * fallbackCharPx;
  ctx.font = font;
  return ctx.measureText(text).width;
}

/** Shrink fontSize proportionally so a single-line phrase never overflows maxWidth. */
function fitSingleLineSize(text: string, family: string, weight: number | string, baseSize: number, maxWidth: number, style = "normal"): number {
  const measured = measureWidth(text, `${style} ${weight} ${baseSize}px "${family}"`, baseSize * 0.54);
  if (measured <= maxWidth || measured <= 0) return baseSize;
  return Math.max(baseSize * 0.58, baseSize * (maxWidth / measured));
}

export interface KineticCaptionProps {
  /** Timed words in the same clock as `t` (line-local or film-global seconds). */
  words: readonly Word[];
  /** Current time in seconds on the same clock as `words`. */
  t: number;
  /** Latest timestamp this caption block may remain visible (same clock as `t`). */
  maxEnd?: number;
  /** Outer line opacity multiplier (e.g. from scheduleCaptions window). */
  outerOpacity?: number;
  /** Chosen template, accent, and vertical position. */
  style?: Partial<CaptionStyle>;
  /** Default template when style.template is omitted. */
  defaultTemplate?: string;
  /** Optional speaker eyebrow (Cartoon mode first-appearance speaker label). */
  speaker?: string;
}

function SpeakerTag({ speaker, s, color }: { speaker: string; s: number; color: string }) {
  return (
    <div style={{
      fontFamily: SANS,
      fontWeight: 600,
      fontSize: 30 * s,
      letterSpacing: "0.06em",
      color,
      marginBottom: 14 * s,
      textShadow: SHADOW_EDITORIAL,
    }}>
      {speaker}
    </div>
  );
}

/**
 * Shared next-gen Remotion kinetic caption renderer for Human & Cartoon Scene Scripts.
 * Supports all 8 native templates with deterministic 30/60fps spring physics and
 * surgical silence-clearing paging powered by @remotion/captions.
 */
export const KineticCaption: React.FC<KineticCaptionProps> = ({
  words,
  t,
  maxEnd = Infinity,
  outerOpacity = 1,
  style,
  defaultTemplate = DEFAULT_HUMAN_TEMPLATE,
  speaker,
}) => {
  const { fps, width, height } = useVideoConfig();
  if (outerOpacity <= 0 || !words.length) return null;

  const tpl = resolveCaptionTemplate(style?.template, defaultTemplate);
  const accent = resolveCaptionAccent(style?.accent);
  const pos = resolveCaptionPosition(style?.position);
  const s = Math.min(width, height) / 1080;

  const pages = buildCaptionPages(words, tpl.id);
  const active = activeCaptionPage(pages, t, tpl.id, maxEnd);
  if (!active) return null;

  const { page, showFrom, showTo, hardNext } = active;
  const fadeEdge = tpl.clearOnSilence ? 0.08 : 0.12;
  const fadeIn = interpolate(t, [showFrom, showFrom + fadeEdge], [0, 1], CLAMP);
  const fadeOut = hardNext ? 1 : interpolate(t, [showTo - fadeEdge, showTo], [1, 0], CLAMP);
  const opacity = outerOpacity * Math.min(fadeIn, fadeOut);
  if (opacity <= 0.001) return null;

  const padBottom = height * pos.paddingBottomRatio;
  const padX = width * 0.072;
  const maxLineW = width - padX * 2;
  const phraseText = page.words.map((w) => w.text).join(" ");
  const heroIdx = pickHeroWordIndex(page.words);
  const pageProg = interpolate(t, [page.start, Math.max(page.start + 0.12, page.end)], [0, 1], CLAMP);

  let content: React.ReactNode = null;

  if (tpl.id === "soft-box") {
    const fs = fitSingleLineSize(phraseText, SANS, 500, 46 * s, maxLineW - 56 * s);
    content = (
      <div style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        columnGap: "0.3em",
        whiteSpace: "nowrap",
        background: "rgba(10, 10, 12, 0.60)",
        backdropFilter: "blur(10px)",
        borderRadius: 16 * s,
        padding: `${12 * s}px ${28 * s}px`,
        boxShadow: "0 8px 28px rgba(0,0,0,0.34)",
      }}>
        {page.words.map((w, i) => {
          const isAct = t >= w.start - 0.02 && t <= w.end + 0.05;
          return (
            <span key={i} style={{
              fontFamily: SANS,
              fontWeight: 500,
              fontSize: fs,
              lineHeight: 1.2,
              letterSpacing: "-0.005em",
              color: isAct ? accent.hex : "#FFFFFF",
              display: "inline-block",
            }}>
              {w.text}
            </span>
          );
        })}
      </div>
    );
  } else if (tpl.id === "editorial-serif") {
    const baseFs = fitSingleLineSize(phraseText, EDITORIAL, 400, 62 * s, maxLineW);
    content = (
      <div style={{
        display: "inline-flex",
        alignItems: "baseline",
        justifyContent: "center",
        columnGap: "0.24em",
        whiteSpace: "nowrap",
        textShadow: SHADOW_EDITORIAL,
      }}>
        {page.words.map((w, i) => {
          const isKey = i === heroIdx && page.words.length > 1;
          const spoken = t >= w.start - 0.03;
          return (
            <span key={i} style={{
              fontFamily: isKey ? EDITORIAL_ITALIC : EDITORIAL,
              fontStyle: isKey ? "italic" : "normal",
              fontWeight: 400,
              fontSize: isKey ? baseFs * 1.1 : baseFs,
              lineHeight: 1.12,
              letterSpacing: "-0.015em",
              color: "#FFFFFF",
              opacity: spoken ? 1 : 0.8,
              display: "inline-block",
            }}>
              {w.text}
            </span>
          );
        })}
      </div>
    );
  } else if (tpl.id === "cinema-focus") {
    content = (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: `0 ${padX}px` }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "baseline", columnGap: 18 * s, rowGap: 6 * s, textAlign: "center" }}>
          {page.words.map((w, i) => {
            const isHero = i === heroIdx;
            const p = spring({ frame: Math.round((t - (w.start - 0.14)) * fps), fps, config: { damping: 22, stiffness: 150 } });
            const isAct = t >= w.start && t < w.end + 0.12;
            const blurPx = Math.max(0, (1 - Math.min(1, p)) * 12 * s);
            const y = (1 - p) * 16 * s - (isAct ? 3 * s : 0);
            return (
              <span key={i} style={{
                fontFamily: isHero ? SERIF_ITALIC : SANS,
                fontStyle: isHero ? "italic" : "normal",
                fontWeight: isHero ? 700 : 500,
                fontSize: isHero ? 72 * s : 50 * s,
                lineHeight: isHero ? 1.08 : 1.24,
                color: isHero ? accent.hex : (isAct ? "#FFFFFF" : "rgba(246, 240, 230, 0.88)"),
                textShadow: isHero
                  ? `0 0 ${isAct ? 34 * s : 16 * s}px ${accent.glow}, ${SHADOW_CINEMA}`
                  : SHADOW_CINEMA,
                opacity: Math.min(1, p * 1.15),
                filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
                transform: `translateY(${y.toFixed(1)}px) scale(${isAct && isHero ? 1.04 : 1})`,
                display: "inline-block",
              }}>
                {w.text}
              </span>
            );
          })}
        </div>
        <div style={{ marginTop: 22 * s, width: 128 * s, height: 3 * s, borderRadius: 4 * s, background: "rgba(255,255,255,0.16)", overflow: "hidden" }}>
          <div style={{ width: "100%", height: "100%", background: accent.hex, transformOrigin: "left center", transform: `scaleX(${pageProg})` }} />
        </div>
      </div>
    );
  } else if (tpl.id === "liquid-pill") {
    const gap = 16 * s;
    const padWordX = 14 * s;
    const padWordY = 8 * s;
    const wrapPadX = 24 * s;
    const wrapPadY = 14 * s;
    const fs = fitSingleLineSize(phraseText, SANS, 700, 46 * s, maxLineW - wrapPadX * 2 - page.words.length * (padWordX * 2 + gap));
    const fontStr = `normal 700 ${fs}px "${SANS}"`;

    // Deterministic per-word layout offsets so the pill glides cleanly across parallel Chrome workers.
    const boxes: { left: number; width: number }[] = [];
    let cursor = wrapPadX;
    for (const w of page.words) {
      const ww = measureWidth(w.text, fontStr, fs * 0.56) + padWordX * 2;
      boxes.push({ left: cursor, width: ww });
      cursor += ww + gap;
    }

    let activeIdx = 0;
    page.words.forEach((w, i) => { if (t >= w.start - 0.04) activeIdx = i; });
    const prevIdx = Math.max(0, activeIdx - 1);
    const glide = activeIdx === 0
      ? 1
      : spring({ frame: Math.round((t - (page.words[activeIdx].start - 0.04)) * fps), fps, config: { damping: 20, stiffness: 280 } });
    const pillLeft = interpolate(glide, [0, 1], [boxes[prevIdx].left, boxes[activeIdx].left]);
    const pillWidth = interpolate(glide, [0, 1], [boxes[prevIdx].width, boxes[activeIdx].width]);

    content = (
      <div style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        columnGap: gap,
        whiteSpace: "nowrap",
        padding: `${wrapPadY}px ${wrapPadX}px`,
        borderRadius: 22 * s,
        background: "rgba(12, 10, 8, 0.52)",
        backdropFilter: "blur(12px)",
        border: "1px solid rgba(255,255,255,0.16)",
        boxShadow: "0 10px 30px rgba(0,0,0,0.4)",
      }}>
        <div style={{
          position: "absolute",
          left: pillLeft,
          top: wrapPadY - 2 * s,
          bottom: wrapPadY - 2 * s,
          width: pillWidth,
          borderRadius: 14 * s,
          background: `linear-gradient(135deg, ${accent.hex}, ${accent.deep})`,
          boxShadow: "0 8px 22px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.45)",
          zIndex: 0,
        }} />
        {page.words.map((w, i) => {
          const isAct = i === activeIdx;
          const spoken = t >= w.start - 0.04;
          return (
            <span key={i} style={{
              position: "relative",
              zIndex: 1,
              display: "inline-block",
              padding: `${padWordY}px ${padWordX}px`,
              fontFamily: SANS,
              fontWeight: 700,
              fontSize: fs,
              lineHeight: 1.15,
              color: isAct ? accent.ink : (spoken ? "#FFFFFF" : "rgba(255,255,255,0.75)"),
              textShadow: isAct ? "none" : "0 2px 10px rgba(0,0,0,0.8)",
            }}>
              {w.text}
            </span>
          );
        })}
      </div>
    );
  } else if (tpl.id === "editorial-sweep") {
    const splitAt = page.words.length >= 4 ? Math.floor(page.words.length * 0.42) : (page.words.length === 3 ? 1 : 0);
    const topWords = page.words.slice(0, splitAt);
    const botWords = page.words.slice(splitAt);
    const botHeroLocal = Math.max(0, pickHeroWordIndex(botWords));
    const heroWord = botWords[botHeroLocal] || page.words[page.words.length - 1];
    const drawP = interpolate(t, [heroWord.start, heroWord.start + 0.34], [0, 1], { ...CLAMP, easing: Easing.out(Easing.cubic) });

    content = (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: `0 ${padX}px`, textAlign: "center" }}>
        {topWords.length > 0 ? (
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 14 * s, marginBottom: 10 * s }}>
            {topWords.map((w, i) => {
              const p = spring({ frame: Math.round((t - (w.start - 0.1)) * fps), fps, config: { damping: 21, stiffness: 190 } });
              return (
                <span key={i} style={{ display: "inline-block", overflow: "hidden", padding: "0.06em 0" }}>
                  <span style={{
                    display: "inline-block",
                    fontFamily: SANS,
                    fontWeight: 600,
                    fontSize: 30 * s,
                    letterSpacing: "0.22em",
                    textTransform: "uppercase",
                    color: "#EADEC9",
                    textShadow: SHADOW_CINEMA,
                    transform: `translateY(${((1 - p) * 112).toFixed(1)}%)`,
                    opacity: Math.min(1, p * 1.4),
                  }}>
                    {w.text}
                  </span>
                </span>
              );
            })}
          </div>
        ) : null}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "baseline", columnGap: 18 * s, rowGap: 6 * s }}>
          {botWords.map((w, j) => {
            const p = spring({ frame: Math.round((t - (w.start - 0.1)) * fps), fps, config: { damping: 21, stiffness: 190 } });
            const isAct = t >= w.start && t < w.end + 0.12;
            const isUl = j === botHeroLocal;
            return (
              <span key={j} style={{ position: "relative", display: "inline-block" }}>
                <span style={{ display: "inline-block", overflow: "hidden", padding: "0.06em 0.04em" }}>
                  <span style={{
                    display: "inline-block",
                    fontFamily: PLAYFAIR_ITALIC,
                    fontStyle: "italic",
                    fontWeight: 700,
                    fontSize: 64 * s,
                    lineHeight: 1.15,
                    color: isAct ? accent.hex : (isUl ? "#FFF5DE" : "#FAF3E4"),
                    textShadow: SHADOW_CINEMA,
                    transform: `translateY(${((1 - p) * 112).toFixed(1)}%)`,
                    opacity: Math.min(1, p * 1.4),
                  }}>
                    {w.text}
                  </span>
                </span>
                {isUl ? (
                  <svg viewBox="0 0 120 12" preserveAspectRatio="none" style={{ position: "absolute", left: 0, bottom: -6 * s, width: "100%", height: 12 * s, overflow: "visible" }}>
                    <path
                      d="M 2 7 Q 45 2, 118 6"
                      fill="none"
                      stroke={accent.hex}
                      strokeWidth={3.4}
                      strokeLinecap="round"
                      pathLength={100}
                      strokeDasharray={100}
                      strokeDashoffset={100 * (1 - drawP)}
                    />
                  </svg>
                ) : null}
              </span>
            );
          })}
        </div>
      </div>
    );
  } else if (tpl.id === "kinetic-slam") {
    const tilt = page.index % 2 === 0 ? -1.6 : 1.4;
    const rawFs = page.words.length <= 2 ? 90 * s : 72 * s;
    const fs = fitSingleLineSize(phraseText.toUpperCase(), DISPLAY, 400, rawFs, maxLineW - 24 * s);
    const sparkWord = page.words[heroIdx] || page.words[page.words.length - 1];
    const sparkAge = t - sparkWord.start;
    const sparkSpring = sparkAge >= 0 ? spring({ frame: Math.round(sparkAge * fps), fps, config: { damping: 14, stiffness: 280 } }) : 0;
    const sparkFade = sparkAge >= 0 && sparkAge < 0.55 ? interpolate(sparkAge, [0.22, 0.55], [1, 0], CLAMP) : 0;
    const sparkOpacity = Math.min(1, sparkSpring * 2) * sparkFade;

    content = (
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", columnGap: 20 * s, rowGap: 6 * s, padding: `0 ${padX}px`, transform: `rotate(${tilt}deg)` }}>
        {page.words.map((w, i) => {
          const p = spring({ frame: Math.round((t - (w.start - 0.05)) * fps), fps, config: { damping: 13, stiffness: 290 } });
          const isAct = t >= w.start && t < w.end + 0.09;
          const scale = (0.72 + p * 0.28) * (isAct ? 1.1 : 1);
          const hasSpark = i === heroIdx;
          return (
            <span key={i} style={{ position: "relative", display: "inline-block" }}>
              <span style={{
                display: "inline-block",
                fontFamily: DISPLAY,
                fontWeight: 400,
                fontSize: fs,
                lineHeight: 1.04,
                letterSpacing: "0.02em",
                textTransform: "uppercase",
                color: isAct ? accent.hex : "#FFFFFF",
                WebkitTextStroke: `${5 * s}px rgba(8, 6, 4, 0.94)`,
                paintOrder: "stroke fill",
                textShadow: `0 ${10 * s}px ${28 * s}px rgba(0,0,0,0.92), 0 ${3 * s}px ${8 * s}px rgba(0,0,0,0.98)`,
                opacity: Math.min(1, p * 2.2),
                transform: `scale(${scale.toFixed(3)}) translateY(${((1 - Math.min(1, p)) * 18 * s).toFixed(1)}px)`,
              }}>
                {w.text}
              </span>
              {hasSpark && sparkOpacity > 0.01 ? (
                <svg viewBox="0 0 60 60" style={{
                  position: "absolute",
                  top: -28 * s,
                  right: -28 * s,
                  width: 56 * s,
                  height: 56 * s,
                  overflow: "visible",
                  opacity: sparkOpacity,
                  transform: `scale(${(0.45 + sparkSpring * 0.7).toFixed(2)}) rotate(${(-10 + sparkSpring * 12).toFixed(1)}deg)`,
                }}>
                  <g stroke={accent.hex} strokeWidth={3.4} strokeLinecap="round">
                    <line x1="30" y1="24" x2="30" y2="6" />
                    <line x1="36" y1="28" x2="52" y2="16" />
                    <line x1="38" y1="36" x2="54" y2="42" />
                  </g>
                </svg>
              ) : null}
            </span>
          );
        })}
      </div>
    );
  } else if (tpl.id === "whisper-script") {
    content = (
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "baseline", columnGap: 18 * s, rowGap: 10 * s, padding: `0 ${padX}px`, textAlign: "center" }}>
        {page.words.map((w, i) => {
          const isHeart = i === heroIdx;
          const isAct = t >= w.start && t < w.end + 0.1;
          const spoken = t >= w.start;
          const p = spring({ frame: Math.round((t - w.start + 0.04) * fps), fps, config: { damping: 19, stiffness: 180 } });
          if (isHeart) {
            const hlP = interpolate(t, [w.start, w.start + 0.28], [0, 1], { ...CLAMP, easing: Easing.out(Easing.cubic) });
            return (
              <span key={i} style={{ position: "relative", display: "inline-block", padding: `0 ${10 * s}px` }}>
                <span style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 6 * s,
                  height: "40%",
                  borderRadius: 6 * s,
                  background: accent.hex,
                  opacity: 0.28,
                  transformOrigin: "left center",
                  transform: `scaleX(${hlP.toFixed(3)}) rotate(-1.2deg)`,
                  zIndex: 0,
                }} />
                <span style={{
                  position: "relative",
                  zIndex: 1,
                  display: "inline-block",
                  fontFamily: SCRIPT,
                  fontWeight: 700,
                  fontSize: 78 * s,
                  lineHeight: 1.05,
                  color: spoken ? accent.hex : "rgba(255, 245, 224, 0.35)",
                  textShadow: SHADOW_CINEMA,
                  transform: `translateY(${isAct ? -6 * s : 0}px) scale(${(spoken ? 0.94 + p * 0.08 : 0.94).toFixed(3)})`,
                }}>
                  {w.text}
                </span>
              </span>
            );
          }
          return (
            <span key={i} style={{
              display: "inline-block",
              fontFamily: SANS,
              fontWeight: 500,
              fontSize: 50 * s,
              lineHeight: 1.26,
              color: isAct ? "#FFFFFF" : (spoken ? "rgba(255,250,242,0.92)" : "rgba(255,250,242,0.34)"),
              textShadow: SHADOW_CINEMA,
              transform: `translateY(${isAct ? -5 * s : 0}px)`,
            }}>
              {w.text}
            </span>
          );
        })}
      </div>
    );
  } else {
    // "classic-paged" — Cartoon mode's clean gold-highlighted Montserrat bold phrases
    content = (
      <div style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        columnGap: "0.28em",
        rowGap: "0.05em",
        fontFamily: SANS,
        fontWeight: 800,
        fontSize: 62 * s,
        lineHeight: 1.15,
        color: "#FFFFFF",
        textAlign: "center",
        padding: `0 ${padX}px`,
        textShadow: SHADOW_CINEMA,
      }}>
        {page.words.map((w, i) => {
          const appear = spring({ frame: Math.round((t - w.start + 0.06) * fps), fps, config: { damping: 18, stiffness: 180 } });
          const isAct = t >= w.start && t < w.end + 0.08;
          return (
            <span key={i} style={{
              display: "inline-block",
              opacity: appear,
              color: isAct ? accent.hex : "#FFFFFF",
              transform: `translateY(${(1 - appear) * 22 * s}px) scale(${0.92 + appear * 0.08})`,
            }}>
              {w.text}
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: padBottom, opacity }}>
      {speaker ? <SpeakerTag speaker={speaker} s={s} color={accent.hex} /> : null}
      {content}
    </AbsoluteFill>
  );
};
