import { useState } from "react";
import { loadFont } from "@remotion/fonts";
import type { FontUrls } from "./types";

export const SANS = "BF Sans";
export const SERIF = "BF Serif";
export const SERIF_ITALIC = "BF Serif Italic";
export const EDITORIAL = "BF Editorial";
export const EDITORIAL_ITALIC = "BF Editorial Italic";
export const PLAYFAIR_ITALIC = "BF Playfair Italic";
export const DISPLAY = "BF Display";
export const SCRIPT = "BF Script";

/**
 * Load the caption fonts once per page from the URLs the render staged.
 * loadFont holds the render (delayRender) until each face is ready, so no
 * frame is captured in a fallback font.
 */
export function useFonts(fonts: FontUrls) {
  useState(() => {
    if (fonts.sans) loadFont({ family: SANS, url: fonts.sans, weight: "100 900" });
    if (fonts.serif) loadFont({ family: SERIF, url: fonts.serif, weight: "300 700" });
    if (fonts.serifItalic) loadFont({ family: SERIF_ITALIC, url: fonts.serifItalic, weight: "300 700", style: "italic" });
    if (fonts.editorial) loadFont({ family: EDITORIAL, url: fonts.editorial, weight: "400" });
    if (fonts.editorialItalic) loadFont({ family: EDITORIAL_ITALIC, url: fonts.editorialItalic, weight: "400", style: "italic" });
    if (fonts.playfairItalic) loadFont({ family: PLAYFAIR_ITALIC, url: fonts.playfairItalic, weight: "700", style: "italic" });
    if (fonts.display) loadFont({ family: DISPLAY, url: fonts.display, weight: "400" });
    if (fonts.script) loadFont({ family: SCRIPT, url: fonts.script, weight: "700" });
    return true;
  });
}
