// Evens out the light in the camera's picture before the face tracker sees it. The tracker takes brightness as it comes, so a
// dark face, one dim bulb or a window behind somebody leaves it next to nothing to go on: with the picture as it is, it found
// nobody in such a room, light skin or dark. Here every part of the picture is divided by how bright it is around there, so a
// face looks as if it were well lit. It's only drawing, on the graphics chip, and works in every browser.

/** How many patches the longer side is split into: one is about half as wide as a face at arm's length. */
const PATCHES = 8;
/** In a dark room a camera's picture is full of grain: this much of the picture before stays in the next one, and evens it out. */
const KEEPS = 0.5;
/** Darker than this where a face is (0 to 1, as a screen counts it), and there's grain. Darker than that, and the camera may not make out
 *  a face at all. */
const GRAINY = 0.22;
export const DARK = 0.1;

type Ctx = CanvasRenderingContext2D;
const sheet = (w: number, h: number, more?: CanvasRenderingContext2DSettings): Ctx => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c.getContext("2d", { alpha: false, ...more })!;
};

export class EvenLight {
  /** What the tracker looks at. */
  readonly canvas: HTMLCanvasElement;
  private out: Ctx;
  private mix = sheet(1, 1);
  private half = sheet(1, 1);
  private small = sheet(1, 1);
  private read = sheet(1, 1, { willReadFrequently: true });
  private grainy = false;
  private fresh = true;
  /** Of the picture before: how near it was. */
  private zoom = 1;

  constructor(w: number, h: number, private patches = PATCHES) { this.out = sheet(1, 1); this.canvas = this.out.canvas; this.size(w, h); }

  size(w: number, h: number): void {
    const k = this.patches / Math.max(w, h), to = (c: Ctx, f: number) => { c.canvas.width = Math.max(1, Math.round(w * f)); c.canvas.height = Math.max(1, Math.round(h * f)); };
    to(this.out, 1); to(this.mix, this.grainy ? 0.5 : 1); to(this.half, 4 * k); to(this.small, k); to(this.read, k);
    this.fresh = true;
  }

  /** Draws `from` (the video, `w` by `h` points) with its light evened out. `zoom`: at 2, only the middle half of it, twice as large. */
  draw(from: CanvasImageSource, w: number, h: number, zoom = 1): void {
    const { out, mix, half, small } = this;
    const put = (c: Ctx, src: CanvasImageSource, how: GlobalCompositeOperation = "source-over", share = 1) => { c.globalCompositeOperation = how; c.globalAlpha = share; c.drawImage(src, 0, 0, c.canvas.width, c.canvas.height); };
    const fill = (c: Ctx, colour: string, how: GlobalCompositeOperation) => { c.globalCompositeOperation = how; if (c.globalCompositeOperation !== how) return; c.globalAlpha = 1; c.fillStyle = colour; c.fillRect(0, 0, c.canvas.width, c.canvas.height); };
    if (zoom !== this.zoom) { this.zoom = zoom; this.fresh = true; }
    const k = 1 / zoom;
    mix.globalAlpha = this.grainy && !this.fresh ? 1 - KEEPS : 1;
    mix.drawImage(from, (w * (1 - k)) / 2, (h * (1 - k)) / 2, w * k, h * k, 0, 0, mix.canvas.width, mix.canvas.height);
    this.fresh = false;
    put(out, mix.canvas);
    // How bright it is around each place: the picture made tiny, in two steps, so that no part of it is passed over.
    put(half, mix.canvas);
    put(small, half.canvas);
    // Twice as bright, then the other way round. Dodge divides by what's left of white, so by twice how bright it is around
    // there, drawn large and soft: the dark half of the scale comes up to the middle, and what's bright already stays as it is.
    put(small, small.canvas, "lighter");
    fill(small, "#fff", "difference");
    put(out, small.canvas, "color-dodge");
    if (!this.grainy) return;
    // Lamplight is red, and so is what dark skin gives back of it: the red of the picture has the face, the blue only grain. So the
    // red counts most in the grey that's made here, and that grey is brought back up to where it was.
    fill(out, "rgb(255 110 0)", "multiply");
    fill(out, "#808080", "saturation");
    put(out, out.canvas, "lighter", 0.85);
  }

  /** How bright it is around a place (from the middle of the whole picture, as shares of half of it: to the right, and up), 0 to 1. It
   *  has to be fetched from the graphics chip, so it's asked for once in a while. */
  around(x = 0, y = 0): number {
    const { read, half, zoom } = this, w = read.canvas.width, h = read.canvas.height, to = (at: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(((at * zoom + 1) / 2) * n)));
    read.drawImage(half.canvas, 0, 0, w, h);
    const [r, g, b] = read.getImageData(to(x, w), to(-y, h), 1, 1).data, bright = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, grainy = bright < GRAINY * (this.grainy ? 1.2 : 1);
    if (grainy !== this.grainy) { this.grainy = grainy; this.size(this.canvas.width, this.canvas.height); }
    return bright;
  }
}
