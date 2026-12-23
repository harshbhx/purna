// The pieces on the sheet that aren't words: a petal of the mark, the corner of the outline, felt, rings, dots and a soft
// round light. Each is drawn once, white on black, the first time it's asked for, and stays for the whole sitting.
import { MARK } from "@/lib/flower";
import type { Cut, Sheet } from "./sheet";

type Draw = (g: CanvasRenderingContext2D) => void;
const kept = (name: string, w: number, h: number, draw: Draw) => (s: Sheet): Cut => s.cut(name, w, h, draw, true);
const TURN = Math.PI * 2, circle = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, TURN); };

/** Light or shadow with no edge. */
export const soft = kept("soft", 128, 128, (g) => {
  const f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 8; i++) { const v = i / 8; f.addColorStop(v, `rgba(255,255,255,${(1 - v * v) ** 2 * (1 - v * 0.35)})`); }
  g.fillStyle = f;
  g.fillRect(0, 0, 128, 128);
});
/** One petal of the mark, pointing up: 25 wide and 42 tall in the mark's box of 100, with its tip at the top. */
export const petal = kept("petal", 125, 200, (g) => { const k = 200 / 43; g.scale(k, k); g.translate(125 / 2 / k - 50, 0); g.fill(new Path2D(MARK)); });
/** The top right corner of the outline, 9 cm each way. */
export const corner = kept("corner", 180, 180, (g) => {
  g.scale(20, 20);
  g.lineWidth = 0.75;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(0.6, 0.6);
  g.lineTo(4.4, 0.6);
  g.arc(4.4, 4.6, 4, -Math.PI / 2, 0);
  g.lineTo(8.4, 8.4);
  g.stroke();
});
/** A round of felt with a stitched edge, for a table without the model of one. */
export const felt = kept("felt", 320, 320, (g) => {
  circle(g, 160, 160, 150);
  g.fill();
  for (let i = 0; i < 5200; i++) {
    const a = i * 2.399963, r = 156 * Math.sqrt((i + 0.5) / 5200), b = a * 7.3, x = 160 + r * Math.cos(a), y = 160 + r * Math.sin(a);
    g.strokeStyle = i % 2 ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.14)";
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 7 * Math.cos(b), y + 7 * Math.sin(b));
    g.stroke();
  }
  g.strokeStyle = "rgba(0,0,0,0.28)";
  g.lineWidth = 3;
  g.setLineDash([9, 7]);
  circle(g, 160, 160, 138);
  g.stroke();
});
const round = (name: string, size: number, line: number) => kept(name, size, size, (g) => { g.lineWidth = line; circle(g, size / 2, size / 2, size / 2 - line / 2 - 6); g.stroke(); });
/** Rings: round what's chosen, where a ray lands, and the one that fills while something is looked at. */
export const halo = round("halo", 256, 6), ring = round("ring", 96, 11), gauge = round("gauge", 128, 15);
export const dot = kept("dot", 48, 48, (g) => { circle(g, 24, 24, 20); g.fill(); });
