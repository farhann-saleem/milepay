"use client";

// Sizes the big names like 8x: the longest line fills the card width exactly ("JAKA BAVDEK" is
// as wide as its card). Names use Anton (font.ts), a heavy condensed face close to 8x's; a long
// name breaks into the two most even lines first, and every card uses the same size.
import { useEffect, useState } from "react";
import { teamFont } from "./font";

/** Tracking used on the big names, in em (Anton is already condensed, so none). */
export const NAME_TRACKING = 0;
/** 8x's name cap height is 14% of the card width (63.5px on a 453px card at 1512 wide). */
const CAP_OF_CARD = 0.14;

let ctx: CanvasRenderingContext2D | null = null;
function family() {
  return teamFont.style.fontFamily;
}

/** Width of `text` at a 100px font, in px, with the name tracking. */
function width100(text: string) {
  ctx ??= document.createElement("canvas").getContext("2d");
  if (!ctx) return text.length * 66;
  ctx.font = `400 100px ${family()}`;
  // 2% spare so subpixel rounding never pushes a line past the card edge.
  return (ctx.measureText(text).width + NAME_TRACKING * 100 * text.length) * 1.02;
}

export function capRatio() {
  ctx ??= document.createElement("canvas").getContext("2d");
  if (!ctx) return 0.7;
  ctx.font = `400 100px ${family()}`;
  return (ctx.measureText("H").actualBoundingBoxAscent || 70) / 100;
}

/** The most even split of a name into at most `maxLines` lines. */
function bestSplit(name: string, maxLines: number): string[] {
  const words = name.split(/\s+/);
  let best = [words.join(" ")];
  let bestW = width100(best[0]!.toUpperCase());
  if (maxLines >= 2) {
    for (let i = 1; i < words.length; i++) {
      const lines = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
      const w = Math.max(...lines.map((l) => width100(l.toUpperCase())));
      if (w < bestW - 0.5) {
        best = lines;
        bestW = w;
      }
    }
  }
  return best;
}

/** size: font size in cqw; lines: each name's lines, in the name's own case (CSS uppercases). */
export type NameFit = { size: number; lines: string[][] };

/** Font size in cqw (percent of the card width) and the line breaks for every name. */
export function fitNames(names: string[], maxLines = 2): NameFit {
  const capMax = (CAP_OF_CARD / capRatio()) * 100;
  const oneLine = names.map((n) => [n]);
  const widest = (ls: string[][]) => Math.max(...ls.flat().map((l) => width100(l.toUpperCase())));
  // One line each if that still fits at 8x's size, else the most even two lines.
  if ((100 * 100) / widest(oneLine) >= capMax) return { size: capMax, lines: oneLine };
  const lines = names.map((n) => bestSplit(n, maxLines));
  return { size: Math.min(capMax, (100 * 100) / widest(lines)), lines };
}

/** One word per line, sized so the widest word fits `maxWidth` px (8x's opening name block). */
export function fitWords(name: string, maxWidth: number, maxSize: number) {
  const words = name.split(/\s+/);
  const w = Math.max(...words.map((x) => width100(x.toUpperCase())));
  return { size: Math.min(maxSize, (maxWidth * 100) / w), words };
}

/** fitNames, recomputed once the web font has loaded. Null before mount (CSS fallback then). */
export function useNameFit(names: string[]) {
  const key = names.join("|");
  const [fit, setFit] = useState<NameFit | null>(null);
  useEffect(() => {
    let live = true;
    const run = () => live && setFit(fitNames(key.split("|")));
    run();
    document.fonts?.ready.then(run);
    return () => {
      live = false;
    };
  }, [key]);
  return fit;
}
