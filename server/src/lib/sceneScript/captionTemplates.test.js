import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  CAPTION_TEMPLATES,
  DEFAULT_CARTOON_TEMPLATE,
  DEFAULT_HUMAN_TEMPLATE,
  mergeCaptionsEdit,
  normaliseCaptions,
  resolveCaptionAccent,
  resolveCaptionPosition,
  resolveCaptionTemplate,
} from "./captionTemplates.js";

describe("captionTemplates", () => {
  test("includes both reference single-line templates plus next-gen kinetic lineup", () => {
    const ids = CAPTION_TEMPLATES.map((t) => t.id);
    assert.ok(ids.includes("soft-box"));
    assert.ok(ids.includes("editorial-serif"));
    assert.ok(ids.includes("cinema-focus"));
    assert.ok(ids.includes("liquid-pill"));
    assert.ok(ids.includes("editorial-sweep"));
    assert.ok(ids.includes("kinetic-slam"));
    assert.ok(ids.includes("whisper-script"));
    assert.ok(ids.includes("classic-paged"));
  });

  test("normaliseCaptions keeps backwards compatibility for legacy { enabled } objects", () => {
    assert.deepEqual(normaliseCaptions({ enabled: true }, DEFAULT_HUMAN_TEMPLATE), {
      enabled: true,
      template: "soft-box",
      accent: "gold",
      position: "lower",
    });
    assert.deepEqual(normaliseCaptions({ enabled: false }, DEFAULT_CARTOON_TEMPLATE), {
      enabled: false,
      template: "classic-paged",
      accent: "gold",
      position: "lower",
    });
  });

  test("mergeCaptionsEdit updates only valid fields and ignores prototype/unknown values", () => {
    const start = { enabled: true, template: "soft-box", accent: "gold", position: "lower" };
    const next = mergeCaptionsEdit(start, {
      template: "editorial-serif",
      accent: "amber",
      position: "safe",
    });
    assert.deepEqual(next, {
      enabled: true,
      template: "editorial-serif",
      accent: "amber",
      position: "safe",
    });
    const safe = mergeCaptionsEdit(next, {
      template: "__proto__",
      accent: "constructor",
      position: "invalid",
      enabled: false,
    });
    assert.deepEqual(safe, {
      enabled: false,
      template: "editorial-serif",
      accent: "amber",
      position: "safe",
    });
  });

  test("resolvers always return safe defaults on unknown ids", () => {
    assert.equal(resolveCaptionTemplate("nope").id, DEFAULT_HUMAN_TEMPLATE);
    assert.equal(resolveCaptionAccent("nope").id, "gold");
    assert.equal(resolveCaptionPosition("nope").id, "lower");
  });
});
