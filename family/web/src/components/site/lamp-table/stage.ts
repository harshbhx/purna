// The table on the home page, lit in the browser. Blender drew the room once per light (family/scripts/hero/hero.py);
// light adds up, so this sums those pictures with a weight each. Turning a lamp's weight up lights the real wood, wall
// and clay around it. Then it draws the flames, lets bright things glow the way a lens does, and maps the result to the
// screen. Each picture is stored as one grey channel (the cube root of its brightness, so the dark end survives eight
// bits); one small picture holds the colour of every surface.

export interface PlateLamp {
  /** Foot of the flame, as a share of the picture's width and height, and the flame's height as a share of its height. */
  x: number; y: number; h: number;
  /** Middle of the bowl and its radius (share of the width), for tapping. */
  cx: number; cy: number; r: number;
  side: "L" | "R";
}
export interface Plate {
  id: string; aspect: number;
  /** The light pictures, in layer order: "moon", "beam", then one per lamp. `max` is the brightness white stands for;
   *  `tint` replaces the light's usual colour (daylight in the devices picture, scripts/hero/draw.mjs). */
  layers: { name: string; max: number; tint?: number[] }[];
  chroma: number;
  lamps: PlateLamp[];
}
export interface Frame {
  /** How lit each lamp is: 0 dark, 1 lit, a little over 1 while it catches. */
  lamps: number[];
  moon: number;
  /** The hint: how strong the light from the left is, and how far across it has reached (0 left edge, 1 right). */
  beam: number; reach: number;
  /** Seconds, for the flames' slow sway. */
  t: number;
}

import { FLAME, Gl, Glow, GOLD, MOON, VS, type Target } from "@/lib/gl";

const SCENE = `#version 300 es
precision highp float; precision highp sampler2DArray;
in vec2 vUv; out vec4 o;
uniform sampler2DArray uLight; uniform sampler2D uChroma; uniform float uChromaMax;
uniform int uN; uniform vec4 uGain[14]; uniform vec2 uReach; uniform float uAspect; uniform float uT;
uniform int uF; uniform vec4 uFlame[10]; uniform float uSeed[10];

${FLAME}

void main() {
  vec3 chroma = texture(uChroma, vUv).rgb; chroma = chroma * chroma * uChromaMax;
  vec3 c = vec3(0.);
  for (int k = 0; k < 14; k++) {
    if (k >= uN) break;
    float t = texture(uLight, vec3(vUv, float(k))).r;
    vec3 g = uGain[k].rgb;
    // The hint comes in from the left: past its front it hasn't arrived yet.
    if (uGain[k].a > 0.5) g *= smoothstep(uReach.x + uReach.y, uReach.x - uReach.y, vUv.x);
    c += t * t * t * g * chroma;
  }
  for (int k = 0; k < 10; k++) {
    if (k >= uF) break;
    vec4 f = uFlame[k];
    vec2 l = vec2((vUv.x - f.x) * uAspect, (vUv.y - (1.0 - f.y))) / f.z;
    vec4 fl = flame(l, f.w, uSeed[k], uT);
    c = c * (1.0 - fl.a * 0.85) + fl.rgb;
  }
  o = vec4(max(c, 0.), 1.);
}`;

type Source = ImageBitmap | HTMLImageElement;

export class Stage {
  private g: Gl;
  private glow: Glow;
  private light: WebGLTexture;
  private chroma: WebGLTexture;
  private scene: Target;

  constructor(canvas: HTMLCanvasElement, private plate: Plate, light: Source[], chroma: Source, keep = false) {
    const g = (this.g = new Gl(canvas, { preserveDrawingBuffer: keep })), gl = g.gl;
    g.add("scene", VS, SCENE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const w = light[0].width, h = light[0].height;
    this.light = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.light);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.R8, w, h, light.length);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    light.forEach((im, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RED, gl.UNSIGNED_BYTE, im));
    g.params(gl.TEXTURE_2D_ARRAY);
    this.chroma = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.chroma);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, chroma);
    g.params(gl.TEXTURE_2D);
    this.scene = g.target(canvas.width, canvas.height);
    this.glow = new Glow(g);
  }

  draw(f: Frame) {
    const { g } = this, gl = g.gl, { layers, lamps, aspect } = this.plate;
    // 1. Add up the lights and draw the flames.
    const u = g.use("scene");
    const gain: number[] = [];
    layers.forEach((l, i) => {
      const w = l.name === "moon" ? f.moon : l.name === "beam" ? f.beam : f.lamps[i - 2] ?? 0;
      const tint = l.tint ?? (l.name === "moon" ? MOON : GOLD);
      gain.push(tint[0] * w * l.max, tint[1] * w * l.max, tint[2] * w * l.max, l.name === "beam" ? 1 : 0);
    });
    while (gain.length < 56) gain.push(0);
    g.bind(0, this.light, gl.TEXTURE_2D_ARRAY);
    g.bind(1, this.chroma);
    gl.uniform1i(u("uLight"), 0);
    gl.uniform1i(u("uChroma"), 1);
    gl.uniform1f(u("uChromaMax"), this.plate.chroma);
    gl.uniform1i(u("uN"), layers.length);
    gl.uniform4fv(u("uGain[0]"), gain);
    gl.uniform2f(u("uReach"), f.reach, 0.22);
    gl.uniform1f(u("uAspect"), aspect);
    gl.uniform1f(u("uT"), f.t);
    const fl: number[] = [], seed: number[] = [];
    lamps.forEach((l, i) => { const a = f.lamps[i] ?? 0; if (a > 0.02) { fl.push(l.x, l.y, l.h, Math.min(1.2, a)); seed.push(i * 1.7 + 0.3); } });
    const n = seed.length;
    while (seed.length < 10) { seed.push(0); fl.push(0, 0, 1, 0); }
    gl.uniform1i(u("uF"), n);
    gl.uniform4fv(u("uFlame[0]"), fl.slice(0, 40));
    gl.uniform1fv(u("uSeed[0]"), seed.slice(0, 10));
    g.quad(this.scene);
    // 2. Let it glow, and put it on the screen.
    this.glow.toScreen(this.scene);
  }

  dispose() { this.g.dispose(); }
}
