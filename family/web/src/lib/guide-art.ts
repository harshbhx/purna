// The flat pictures on a guide's panel, for what the still-life kit (lib/kit.ts) doesn't have: a doorway, a sleeve, an armchair.
// Each is a list of shapes, so the page (components/reading/drawn-art.tsx) and the picture a shared link shows
// (scripts/brand/make.ts) draw the same one. `lit` is the side they miss, or the thing the guide is about: marigold, and
// white on a marigold panel. `ink` is the colour of the panel's words.
import { MARK, MARK_ANGLES } from "./flower";

export type Paint = "ink" | "lit" | "soft";
export interface Shape { d: string; paint: Paint; /** Drawn as a line this thick, and not filled. */ line?: number; /** An SVG transform. */ move?: string }
/** `box`: left, top, width, height. `card`: where it stands on the picture of a shared link: left, top and height in pixels, on
 *  1200 x 630, and the part of the box it shows, if not all of it. */
export interface Drawn { box: [number, number, number, number]; card: { at: [number, number, number]; box?: [number, number, number, number] }; shapes: Shape[] }

const ink = (d: string, line?: number): Shape => ({ d, paint: "ink", line }), lit = (d: string, line?: number): Shape => ({ d, paint: "lit", line });
const SPOON = "M0 0C7.8 0 12.5 8 12.5 16.5C12.5 25.5 7.5 31.5 3.2 33.5L4.8 110H-4.8L-3.2 33.5C-7.5 31.5 -12.5 25.5 -12.5 16.5C-12.5 8 -7.8 0 0 0Z";
const FORK = "M-12 2.6A2.6 2.6 0 0 1 -6.8 2.6V21H-2.6V2.6A2.6 2.6 0 0 1 2.6 2.6V21H6.8V2.6A2.6 2.6 0 0 1 12 2.6V25C12 33.5 7.5 37.5 3.2 39L4.8 110H-4.8L-3.2 39C-7.5 37.5 -12 33.5 -12 25Z";
export const DRAWN: Record<string, Drawn> = {
  // A doorway whose left edge is the one that's bumped.
  door: {
    box: [0, 0, 100, 100], card: { at: [760, 64, 566], box: [16, 4, 68, 89] },
    shapes: [{ d: "M71 93V20.5L45 31V93Z", paint: "soft" }, ink("M47.9 60A2.6 2.6 0 1 1 53.1 60A2.6 2.6 0 1 1 47.9 60Z"), ink("M50 6H67A15 15 0 0 1 82 21V93H71V22A5 5 0 0 0 66 17H50Z"), lit("M50 6H33A15 15 0 0 0 18 21V93H29V22A5 5 0 0 1 34 17H50Z"), ink("M5 94.6H95", 3.2)],
  },
  // Someone on their way through it, seen from behind, with a shoulder on the frame.
  bump: {
    box: [0, 0, 104, 96], card: { at: [622, 52, 578], box: [0, 4, 96, 100] },
    shapes: [
      ink("M58 6H81A15 15 0 0 1 96 21V130H85V22A5 5 0 0 0 80 17H58Z"), lit("M58 6H35A15 15 0 0 0 20 21V130H31V22A5 5 0 0 1 36 17H58Z"),
      ink("M38 40A10.5 10.5 0 1 1 59 40A10.5 10.5 0 1 1 38 40Z"), ink("M24.5 130V72A17 17 0 0 1 41.5 55H55.5A17 17 0 0 1 72.5 72V130Z"), ink("M13 58L5.5 53M11.5 69.5H2.5M13 81L5.5 86", 3.8),
    ],
  },
  // What a search on a tray needs from the kitchen drawer.
  cutlery: {
    box: [0, 0, 112, 100], card: { at: [628, 110, 520] },
    shapes: [{ ...lit(SPOON), move: "translate(17 9) rotate(-13)" }, { ...ink(FORK), move: "translate(56 5)" }, { ...ink(SPOON), move: "translate(95 9) rotate(13)" }],
  },
  // A daisy nobody has noticed is half gone.
  "half-daisy": { box: [50, 0, 50, 100], card: { at: [850, 50, 530] }, shapes: MARK_ANGLES.slice(0, 4).map((a) => ({ ...ink(MARK), move: `rotate(${a} 50 50)` })) },
  // A jumper from behind. The left sleeve has come away, and nobody has noticed.
  sleeve: {
    box: [0, 6, 100, 90], card: { at: [672, 74, 480] },
    shapes: [
      ink("M35 12Q50 21 65 12C72 13 76 17 78 23L93.4 62A4 4 0 0 1 91 67.2L83.4 70A4 4 0 0 1 78.4 67.6L69 43V88A4 4 0 0 1 65 92H36A4 4 0 0 1 32 88V13.5Z"),
      lit("M26.5 17.5C21.5 18.6 18.4 21.6 16.8 26L3.2 64A4 4 0 0 0 5.6 69.2L13.2 72A4 4 0 0 0 18.2 69.6L27 46Z"),
    ],
  },
  wheel: {
    box: [0, 0, 100, 100], card: { at: [664, 60, 510] },
    shapes: [
      lit("M50 2.5A47.5 47.5 0 0 0 50 97.5V86.5A36.5 36.5 0 0 1 50 13.5Z"), ink("M50 2.5A47.5 47.5 0 0 1 50 97.5V86.5A36.5 36.5 0 0 0 50 13.5Z"), lit("M13 51H36", 9), ink("M64 51H87M50 66V88", 9),
      ink("M38 40H62A8 8 0 0 1 70 48V52A18 18 0 0 1 52 70H48A18 18 0 0 1 30 52V48A8 8 0 0 1 38 40Z"),
    ],
  },
  // Glasses with a patch over the right half of each lens, as someone wears them.
  patches: {
    box: [-3, 0, 130, 60], card: { at: [668, 214, 236] },
    shapes: [
      ...[0, 62].flatMap((x) => [lit(`M${x + 31} 10H${x + 22}A15 15 0 0 0 ${x + 7} 25V35A15 15 0 0 0 ${x + 22} 50H${x + 31}Z`), ink(`M${x + 31} 10H${x + 40}A15 15 0 0 1 ${x + 55} 25V35A15 15 0 0 1 ${x + 40} 50H${x + 31}Z`), ink(`M${x + 22} 10H${x + 40}A15 15 0 0 1 ${x + 55} 25V35A15 15 0 0 1 ${x + 40} 50H${x + 22}A15 15 0 0 1 ${x + 7} 35V25A15 15 0 0 1 ${x + 22} 10Z`, 6)]),
      ink("M55 26Q62 18 69 26", 6), ink("M7 24L1 19M117 24L123 19", 6),
    ],
  },
  // An armchair with nobody in it.
  armchair: {
    box: [2, 4, 96, 92], card: { at: [676, 88, 454] },
    shapes: [
      ink("M27 48V25A17 17 0 0 1 44 8H56A17 17 0 0 1 73 25V48Z"), lit("M34 52H66A5 5 0 0 1 71 57V64A5 5 0 0 1 66 69H34A5 5 0 0 1 29 64V57A5 5 0 0 1 34 52Z"),
      ink("M15.5 39A9.5 9.5 0 0 1 25 48.5V73H75V48.5A9.5 9.5 0 0 1 94 48.5V79A6 6 0 0 1 88 85H12A6 6 0 0 1 6 79V48.5A9.5 9.5 0 0 1 15.5 39Z"), ink("M18 85V92M82 85V92", 7),
    ],
  },
};
