// One sheet for everything flat: words, faces, petals, outlines, soft shadows and glows, all white on black. Colour comes
// later, where a piece is used, so a word can be marigold in one place and white in another. One sheet means one texture
// and one draw for all the words in view, and one byte a point instead of four.
import { Box2, CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RedFormat, Vector2, type WebGLRenderer } from "three";
import { TYPE, type StyleName } from "./layout";

/** A piece of the sheet: where it is (as shares of the sheet, from the top left), and how big it is in canvas pixels. */
export interface Cut { u: number; v: number; du: number; dv: number; w: number; h: number }
/** A word on the sheet, and what's round it: its real width and how far its baseline is below its middle, in type sizes. */
export interface Word extends Cut { wide: number; base: number; size: number }

const SIZE = 2048, GAP = 4;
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
  private x = GAP; private y = GAP; private row = 0;
  private kept = new Map<string, Cut>();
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
    this.x = this.y = GAP;
    this.row = 0;
    this.kept.clear();
    this.fresh = [];
    this.sent = false;
    this.texture.needsUpdate = true;
  }

  /** Finds a piece by name, or draws it. `draw` gets the canvas with its origin at the piece's top left, ready for white. */
  cut(name: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): Cut {
    const had = this.kept.get(name);
    if (had) return had;
    w = Math.ceil(w);
    h = Math.ceil(h);
    if (this.x + w + GAP > SIZE) { this.x = GAP; this.y += this.row + GAP; this.row = 0; }
    // Full: start again at the top. What was there first is long gone from view by then.
    if (this.y + h + GAP > SIZE) { this.x = this.y = GAP; this.row = 0; this.kept.clear(); }
    const { g, x, y } = this;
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
    this.x += w + GAP;
    this.row = Math.max(this.row, h);
    this.kept.set(name, c);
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
      this.texture.mipmapsAutoUpdate = c === this.fresh[this.fresh.length - 1];             // the smaller sizes of the whole sheet are made once, not for every word
      const x = Math.round(c.u * SIZE), y = Math.round(c.v * SIZE), piece = document.createElement("canvas");
      piece.width = c.w;
      piece.height = c.h;
      piece.getContext("2d", { alpha: false })!.drawImage(this.canvas, x, y, c.w, c.h, 0, 0, c.w, c.h);
      const t = new CanvasTexture(piece);
      t.format = RedFormat;
      t.colorSpace = NoColorSpace;
      t.flipY = false;
      renderer.copyTextureToTexture(t, this.texture, new Box2(new Vector2(0, 0), new Vector2(c.w, c.h)), new Vector2(x, y));
      t.dispose();
    }
    this.fresh = [];
  }

  dispose() { this.texture.dispose(); this.canvas.width = this.canvas.height = 1; }
}
