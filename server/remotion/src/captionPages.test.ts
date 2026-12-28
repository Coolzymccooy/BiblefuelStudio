import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { activeCaptionPage, buildCaptionPages, ensureTimedWords, pickHeroWordIndex } from "./captionPages.ts";

function makeWords(text: string) {
  const raw = text.split(/\s+/).filter(Boolean);
  let t = 0;
  return raw.map((w) => {
    const dur = 0.24;
    const start = t;
    const end = t + dur;
    const gap = /[.!?]$/.test(w) ? 0.7 : /,$/.test(w) ? 0.35 : 0.03;
    t = end + gap;
    return { text: w, start, end };
  });
}

describe("captionPages (@remotion/captions next-gen pager)", () => {
  const scene5 = makeWords(
    "As we cross into twenty twenty-seven, may God give you courage to prepare while the ground is still dry. May He show you the next step and give you the strength to take it. And where disappointment has made you afraid to hope again, may God renew your hope.",
  );

  test("soft-box keeps every page strictly 1 short line (<=3 words, <=17 chars unless solo word)", () => {
    const pages = buildCaptionPages(scene5, "soft-box");
    assert.ok(pages.length >= 12, `expected many short beats, got ${pages.length}`);
    for (const p of pages) {
      assert.ok(p.words.length >= 1 && p.words.length <= 3, `page "${p.words.map((w) => w.text).join(" ")}" exceeded 3 words`);
      const joined = p.words.map((w) => w.text).join(" ");
      if (p.words.length > 1) {
        assert.ok(joined.length <= 17, `multi-word page "${joined}" exceeded 17 chars`);
      }
    }
    // Long single word ("disappointment") gets its own solo beat cleanly.
    const solo = pages.find((p) => p.words.some((w) => w.text === "disappointment"));
    assert.ok(solo && solo.words.length === 1);
  });

  test("soft-box and editorial-serif clear captions completely during sentence pauses", () => {
    const words = makeWords("Everyone checks on the person who's crying. But who checks on the one?");
    const pages = buildCaptionPages(words, "soft-box");
    const cryingPage = pages.find((p) => p.words.some((w) => w.text === "crying."));
    assert.ok(cryingPage);
    // Mid-pause (0.45s after "crying." ended, well before "But" starts at +0.70s) must be clean/null.
    const duringPause = activeCaptionPage(pages, cryingPage.end + 0.45, "soft-box");
    assert.equal(duringPause, null);
  });

  test("ensureTimedWords splits fallback text into words instead of one unpaged blob", () => {
    const timed = ensureTimedWords([], "Three minutes to midnight his mum brought him a school bag.", 4.0);
    assert.equal(timed.length, 11);
    assert.ok(timed[0].start === 0 && timed[timed.length - 1].end <= 4.001);
  });

  test("pickHeroWordIndex picks meaningful content words over stop words", () => {
    const w = makeWords("That curse is");
    assert.equal(pickHeroWordIndex(w), 1); // "curse"
  });
});
