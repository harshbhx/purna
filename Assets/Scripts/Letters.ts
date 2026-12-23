// Words as triangles, in the brand's own typefaces, so they look right on the first run: a font file would have to be imported
// and assigned by hand in Lens Studio. Pure: no Lens calls. The letters are in Data/Letters.ts.

import { ATKINSON, FontData, GABARITO } from "./Data/Letters";
import { Shape } from "./Shapes";

/** Gabarito for titles, numbers and buttons; Atkinson Hyperlegible Next for the rest. */
export type Face = "bold" | "text";
interface Letter { wide: number; xy: number[]; tri: number[] }
interface Font { letters: { [code: number]: Letter }; pairs: { [ab: string]: number }; cap: number }

const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
/** Reads packed numbers (little-endian, base64), the way tools/scripts write them. */
export class Packed {
  private bytes: number[] = [];
  private at = 0;
  constructor(text: string) {
    const value: { [c: string]: number } = {};
    for (let i = 0; i < 64; i++) value[DIGITS.charAt(i)] = i;
    let bits = 0, held = 0;
    for (let i = 0; i < text.length; i++) {
      const v = value[text.charAt(i)];
      if (v === undefined) break; // "=" ends it
      held = (held << 6) | v;
      bits += 6;
      if (bits >= 8) { bits -= 8; this.bytes.push((held >> bits) & 255); held &= (1 << bits) - 1; }
    }
  }
  get left(): number { return this.bytes.length - this.at; }
  u8(): number { return this.bytes[this.at++]; }
  u16(): number { const a = this.u8(); return a | (this.u8() << 8); }
  i16(): number { const v = this.u16(); return v > 32767 ? v - 65536 : v; }
}

const FONTS: { [f in Face]?: Font } = {};
function font(face: Face): Font {
  const have = FONTS[face];
  if (have) return have;
  const from: FontData = face === "bold" ? GABARITO : ATKINSON, out: Font = { letters: {}, pairs: {}, cap: from.cap };
  const p = new Packed(from.letters);
  while (p.left > 7) {
    const code = p.u16(), wide = p.u16(), corners = p.u16(), triangles = p.u16(), xy: number[] = [], tri: number[] = [];
    for (let i = 0; i < corners * 2; i++) xy.push(p.i16());
    for (let i = 0; i < triangles * 3; i++) tri.push(corners < 256 ? p.u8() : p.u16());
    out.letters[code] = { wide, xy, tri };
  }
  const k = new Packed(from.pairs);
  while (k.left > 5) { const a = k.u16(), b = k.u16(); out.pairs[a + "," + b] = k.i16(); }
  FONTS[face] = out;
  return out;
}

/** A line's width, in capitals' heights. */
export function widthOf(line: string, face: Face): number {
  const f = font(face);
  let x = 0;
  for (let i = 0; i < line.length; i++) {
    const code = line.charCodeAt(i), l = f.letters[code] || f.letters[63];
    x += l.wide + (i + 1 < line.length ? f.pairs[code + "," + line.charCodeAt(i + 1)] || 0 : 0);
  }
  return x / f.cap;
}

/** From one line to the next, in capitals' heights. */
export const LINE = 1.72;

/** Words, centred, one unit to a capital's height, facing +z. A letter the fonts don't have shows as a question mark. */
export function words(text: string, face: Face): Shape {
  const f = font(face), lines = text.split("\n"), data: number[] = [], index: number[] = [];
  lines.forEach((line, n) => {
    let x = -widthOf(line, face) / 2;
    const y = ((lines.length - 1) / 2 - n) * LINE - 0.5;
    for (let i = 0; i < line.length; i++) {
      const code = line.charCodeAt(i), l = f.letters[code] || f.letters[63], first = data.length / 10;
      for (let k = 0; k < l.xy.length; k += 2) data.push(x + l.xy[k] / f.cap, y + l.xy[k + 1] / f.cap, 0, 0, 0, 1, 1, 1, 1, 1);
      for (const t of l.tri) index.push(first + t);
      x += (l.wide + (i + 1 < line.length ? f.pairs[code + "," + line.charCodeAt(i + 1)] || 0 : 0)) / f.cap;
    }
  });
  return { data, index };
}

/** Breaks a sentence into lines no wider than `max` capitals' heights: as few lines as it can, and about as long as each other. */
export function wrap(text: string, face: Face, max: number): string {
  const lay = (line: string, wide: number): string[] => {
    const out: string[] = [];
    let now = "";
    for (const word of line.split(" ")) {
      if (now && widthOf(now + " " + word, face) > wide) { out.push(now); now = word; }
      else now = now ? now + " " + word : word;
    }
    out.push(now);
    return out;
  };
  const all: string[] = [];
  for (const line of text.split("\n")) {
    let best = lay(line, max);
    // The same number of lines, narrower and narrower, until one more would be needed: that's the evenest way to break it.
    for (let k = 1; k < 12 && best.length > 1; k++) {
      const next = lay(line, max * (1 - k * 0.05));
      if (next.length > best.length) break;
      best = next;
    }
    all.push(...best);
  }
  return all.join("\n");
}
