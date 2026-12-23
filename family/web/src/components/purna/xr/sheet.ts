// One sheet for everything flat: words, faces, petals, outlines, soft shadows and glows, all white on black. Colour comes
// later, where a piece is used, so a word can be marigold in one place and white in another. One sheet means one texture
// and one draw for all the words in view, and one byte a point instead of four.
import { Box2, CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RedFormat, Vector2, type WebGLRenderer } from "three";
import { TYPE, type StyleName } from "./layout";

/** One line of pieces across the sheet: how high it is, how far it's filled, what's on it, and when any of it was last asked for.
 *  `kept`: pieces that are cut once and used for the whole sitting (shadows, rings, faces), so it's never given to anything else. */
interface Row { y: number; h: number; x: number; names: string[]; asked: number; kept: boolean }
/** A piece of the sheet: where it is (as shares of the sheet, from the top left), and how big it is in canvas pixels. */
export interface Cut { u: number; v: number; du: number; dv: number; w: number; h: number }
/** A word on the sheet, and what's round it: its real width and how far its baseline is below its middle, in type sizes. */
export interface Word extends Cut { wide: number; base: number; size: number }

const SIZE = 2048, GAP = 4;
/** More pieces than are ever asked for on one screen, and the one that's leaving. */
const IN_VIEW = 40;
/** The site's letters. Atkinson slashes its zero, which looks odd in "3 of 10", so figures come from Gabarito (styles.css). */
const FONTS = {
  display: `"Gabarito Variable", Mukta, "Atkinson Hyperlegible Next Variable", ui-rounded, system-ui, sans-serif`,
  text: `"Purna Digits", "Atkinson Hyperlegible Next Variable", Mukta, system-ui, sans-serif`,
};
export const fontOf = (s: { face: keyof typeof FONTS; weight: number }, px: number) => `${s.weight} ${px}px ${FONTS[s.face]}`;

export class Sheet {
  readonly texture: CanvasTexture;
  private canvas = document.createElement("canvas");
  private g: CanvasRenderingContext2D;
  private rows: Row[] = []; private y = GAP; private clock = 0;
  private had = new Map<string, { cut: Cut; row: Row }>();
  private sent = false;
  private fresh: Cut[] = [];

  constructor() {
    this.canvas.width = this.canvas.height = SIZE;
    this.g = this.canvas.getContext("2d", { alpha: false, willReadFrequently: false })!;
    const t = (this.texture = new CanvasTexture(this.canvas));
    t.format = RedFormat;
    t.colorSpace = NoColorSpace;
    t.flipY = false;
    t.minFilter = LinearMipmapLinearFilter;
    t.magFilter = LinearFilter;
    t.anisotropy = 8;
    this.wipe();
  }

  /** Empties the sheet: when the right letters arrive after the first words were drawn. */
  wipe() {
    this.g.fillStyle = "#000";
    this.g.fillRect(0, 0, SIZE, SIZE);
    this.rows = [];
    this.y = GAP;
    this.had.clear();
    this.fresh = [];
    this.sent = false;
    this.texture.needsUpdate = true;
  }

  /** A place for a piece: on a line about as high that has room, or on a new one. Every round brings words of its own, so a
   *  sitting fills the sheet in a few: then the line nobody has asked anything of for longest is used again. */
  private room(w: number, h: number, kept: boolean): Row {
    const words = this.rows.filter((r) => !r.kept), least = (all: Row[], by: "h" | "asked"): Row | undefined => all.sort((p, q) => p[by] - q[by])[0];
    const open = least(this.rows.filter((r) => r.kept === kept && r.x + w + GAP <= SIZE && r.h >= h && r.h <= h * 1.4), "h");
    if (open) return open;
    if (this.y + h + GAP > SIZE) {
      const high = words.filter((r) => r.h >= h), near = least(high.filter((r) => r.h <= h * 1.6), "asked"), old = near && this.clock - near.asked > IN_VIEW ? near : least(high, "asked");
      if (old) { this.forget(old); return old; }
      // None is high enough: all the lines of words make way together.
      for (const r of words) this.forget(r);
      this.rows = this.rows.filter((r) => r.kept);
      this.y = Math.max(GAP, ...this.rows.map((r) => r.y + r.h + GAP));
    }
    const r: Row = { y: this.y, h, x: GAP, names: [], asked: 0, kept };
    this.y += h + GAP;
    this.rows.push(r);
    return r;
  }
  private forget(r: Row) { for (const n of r.names) this.had.delete(n); r.names = []; r.x = GAP; }

  /** Finds a piece by name, or draws it. `draw` gets the canvas with its origin at the piece's top left, ready for white.
   *  `kept`: it's used for the whole sitting. */
  cut(name: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, kept = false): Cut {
    const had = this.had.get(name);
    if (had) { had.row.asked = ++this.clock; return had.cut; }
    w = Math.ceil(w);
    h = Math.ceil(h);
    const row = this.room(w, h, kept), { g } = this, { x, y } = row;
    g.save();
    g.beginPath();
    g.rect(x - GAP / 2, y - GAP / 2, w + GAP, h + GAP);
    g.clip();
    g.fillStyle = "#000";
    g.fillRect(x - GAP / 2, y - GAP / 2, w + GAP, h + GAP);
    g.translate(x, y);
    g.fillStyle = g.strokeStyle = "#fff";
    draw(g);
    g.restore();
    const c: Cut = { u: x / SIZE, v: y / SIZE, du: w / SIZE, dv: h / SIZE, w, h };
    row.x += w + GAP;
    row.asked = ++this.clock;
    row.names.push(name);
    this.had.set(name, { cut: c, row });
    this.fresh.push(c);
    return c;
  }

  private font = "";
  private set(s: { face: "display" | "text"; weight: number }, px: number) { this.g.font = this.font = fontOf(s, px); }
  /** How wide words are, in type sizes. */
  wide(text: string, s: { face: "display" | "text"; weight: number }): number {
    this.set(s, 100);
    return this.g.measureText(text).width / 100;
  }
  /** The width of words on the shelf (cm), for its layout. */
  measure = (sizeOf: (s: StyleName) => number) => (text: string, style: StyleName) => this.wide(text, TYPE[style]) * sizeOf(style);

  /** One line of words, drawn with capitals `px * 0.68` pixels tall. */
  word(text: string, s: { face: "display" | "text"; weight: number }, px: number): Word {
    px = Math.round(px);
    const wide = this.wide(text, s), pad = Math.ceil(px * 0.12), h = Math.ceil(px * 1.3), base = Math.round(px * 0.97);
    const c = this.cut(`${s.face}|${s.weight}|${px}|${text}`, wide * px + pad * 2, h, (g) => {
      g.font = fontOf(s, px);
      g.textBaseline = "alphabetic";
      g.fillText(text, pad, base);
    });
    return { ...c, wide: c.w / px, base: (base - h / 2) / px, size: px };
  }

  /** Sends what's new to the graphics card: the whole sheet the first time, then only the new pieces. */
  flush(renderer: WebGLRenderer) {
    if (!this.fresh.length) return;
    if (!this.sent) { this.texture.needsUpdate = true; this.sent = true; this.fresh = []; return; }
    for (const c of this.fresh) {
      this.texture.mipmapsAutoUpdate = c === this.fresh[this.fresh.length - 1];             // the smaller sizes are worked out once for all of them
      // With the empty edge round it: what was there before may have been a word.
      const x = Math.round(c.u * SIZE) - GAP / 2, y = Math.round(c.v * SIZE) - GAP / 2, w = c.w + GAP, h = c.h + GAP, piece = document.createElement("canvas");
      piece.width = w;
      piece.height = h;
      piece.getContext("2d", { alpha: false })!.drawImage(this.canvas, x, y, w, h, 0, 0, w, h);
      const t = new CanvasTexture(piece);
      t.format = RedFormat;
      t.colorSpace = NoColorSpace;
      t.flipY = false;
      renderer.copyTextureToTexture(t, this.texture, new Box2(new Vector2(0, 0), new Vector2(w, h)), new Vector2(x, y));
      t.dispose();
    }
    this.fresh = [];
  }

  dispose() { this.texture.dispose(); this.canvas.width = this.canvas.height = 1; }
}
