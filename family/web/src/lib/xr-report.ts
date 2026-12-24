// What a test of the headset itself comes to (/xr?test): what the browser gave, what was measured while someone went
// through five small steps, and what they said. How they got on is in it, but no measure of anybody's body, such as the
// distance between their eyes, which a headset knows. Nothing is sent by itself: whoever did it presses a button for it.
import type { Comfort, Side } from "../../../../Assets/Scripts/Core/PurnaTypes";
import type { Eased } from "./xr-pace";
import type { View } from "./xr-view";

/** One hand, controller, pair of eyes or finger, as the browser describes it. */
export interface InputSeen { way: string; hand: string; profiles: string[]; joints: boolean }

export interface HeadsetReport {
  schema: "purna.headset.v1";
  at: string;
  /** What the browser says it is, in its own words. */
  browser: string; model: string; gpu: string;
  mode: "immersive-ar" | "immersive-vr";
  /** What else it could have opened. */
  can: { ar: boolean; vr: boolean };
  /** "opaque", "alpha-blend" (cameras) or "additive" (clear lenses). */
  blend: string;
  features: string[];
  /** It opened only after being asked again for less: without the extras, or without layers. */
  second: "" | "plain" | "layers";
  view: View & { width: number; height: number };
  inputs: InputSeen[];
  /** Seconds until it knew of a level surface; null when it never did, or can't. */
  surface: number | null;
  sound: string;
  pace: { rate: number | null; frames: number; middle: number; slow: number; longest: number; late: number; eased: Eased };
  /** How often it lost track of the head, and for how long altogether (seconds). */
  lost: { times: number; seconds: number };
  /** The steps, null where they weren't reached. */
  read: boolean | null;
  reached: { at: "left" | "middle" | "right"; seconds: number; misses: number; head: number; by: string }[];
  stand: boolean | null;
  heard: { rang: Side; said: Side | null }[];
  held: boolean;
  well: Comfort | null;
}

export type Finding = "opened" | "read" | "reach" | "stand" | "sound" | "pace" | "track" | "well" | "surface" | "press";
/** yes: works. no: doesn't. so: works, with something to know. skip: not looked at, because the test ended before it. */
export type Verdict = "yes" | "no" | "so" | "skip";
export interface Line { id: Finding; is: Verdict }

/** What the headset can do for Purna, in the order someone would want to know it. */
export function judge(r: HeadsetReport): Line[] {
  const three = r.reached.length, turned = r.reached.filter((x) => Math.abs(x.head) > 3).length;
  const pressed = three > 0 || r.read !== null, bells = r.heard.filter((h) => h.said === h.rang).length;
  return [
    { id: "opened", is: r.second ? "so" : "yes" },
    { id: "read", is: r.read === null ? "skip" : r.read ? "yes" : "no" },
    { id: "press", is: !pressed ? "no" : r.held ? "so" : "yes" },
    { id: "reach", is: r.stand === null && !three ? "skip" : three < 3 ? "no" : turned ? "yes" : "so" },
    { id: "stand", is: r.stand === null ? "skip" : r.stand ? "yes" : "no" },
    ...(r.mode === "immersive-ar" ? [{ id: "surface", is: r.surface === null ? "so" : "yes" } as Line] : []),
    { id: "sound", is: !r.heard.length ? "skip" : bells === r.heard.length ? "yes" : "no" },
    { id: "pace", is: r.pace.frames < 200 ? "skip" : r.pace.late > 0.2 ? "no" : r.pace.late > 0.05 || r.pace.eased ? "so" : "yes" },
    { id: "track", is: r.lost.seconds > 3 ? "no" : r.lost.times ? "so" : "yes" },
    { id: "well", is: r.well === null ? "skip" : r.well === "fine" ? "yes" : "no" },
  ];
}
/** Whether a round can be played on it: the parts nobody can do without. */
export const ready = (lines: Line[]): boolean => (["opened", "press", "reach", "read"] as Finding[]).every((id) => { const l = lines.find((x) => x.id === id); return !!l && (l.is === "yes" || l.is === "so"); });

const YES: Record<Verdict, string> = { yes: "yes", no: "NO", so: "yes, but see below", skip: "not reached" };
const NAMES: Record<Finding, string> = {
  opened: "Opened", read: "Words can be read", press: "Pressing works", reach: "All three lamps lit, far left to far right", stand: "Lamps stand on the table",
  surface: "Finds the table by itself", sound: "Bell heard from the right side", pace: "Frames keep up", track: "Never lost the head", well: "Felt good",
};

/** The whole of it as plain text, in English, for whoever has to make sense of it. */
export function reportText(r: HeadsetReport): string {
  const n = (v: number, d = 0) => v.toFixed(d), lines = judge(r);
  return [
    `Purna headset test, ${r.at.slice(0, 16).replace("T", " ")}`,
    "",
    ...lines.map((l) => `${NAMES[l.id]}: ${YES[l.is]}`),
    "",
    `Headset: ${r.model || "not given"}`,
    `Browser: ${r.browser}`,
    `Graphics: ${r.gpu || "not given"}`,
    `Opened: ${r.mode}, ${r.blend}${r.second === "plain" ? " (only without extras)" : r.second === "layers" ? " (only without layers)" : ""}; it can open ${[r.can.ar && "AR", r.can.vr && "VR"].filter(Boolean).join(" and ") || "neither"}`,
    `Features: ${r.features.join(", ") || "not given"}`,
    `View: ${n(r.view.wide)} by ${n(r.view.tall)} degrees, ${r.view.eyes === 1 ? "one eye" : `${r.view.eyes} eyes`}, ${r.view.width} by ${r.view.height} pixels each, ${n(r.view.sharp, 1)} a degree`,
    `Pressed with: ${r.inputs.map((i) => `${i.way}${i.hand && i.hand !== "none" ? ` ${i.hand}` : ""}${i.joints ? " (hand)" : ""}${i.profiles[0] ? ` [${i.profiles[0]}]` : ""}`).join("; ") || "nothing seen"}${r.held ? "; look and hold" : ""}`,
    `Table: ${r.mode === "immersive-ar" ? (r.surface === null ? "no surface found" : `surface found after ${n(r.surface, 1)} s`) : "the evening room's"}`,
    `Lamps: ${r.reached.map((x) => `${x.at} in ${n(x.seconds, 1)} s, ${x.misses} missed, head at ${n(x.head)} degrees, by ${x.by}`).join("; ") || "none"}`,
    `Bell: ${r.heard.map((h) => `rang ${h.rang === "L" ? "left" : "right"}, heard ${h.said === null ? "nothing" : h.said === "L" ? "left" : "right"}`).join("; ") || "not played"}; sound ${r.sound}`,
    `Frames: ${r.pace.frames}, meant to be ${r.pace.rate ? `${n(r.pace.rate)} a second` : "not given"}; middle ${n(r.pace.middle)} ms, slow end ${n(r.pace.slow)} ms, longest ${n(r.pace.longest)} ms, late ${n(r.pace.late * 100, 1)}%; eased ${r.pace.eased} of 3 steps`,
    `Lost the head: ${r.lost.times} times, ${n(r.lost.seconds, 1)} s`,
    `Felt: ${r.well ?? "not asked"}`,
    "",
    "There are no names and no rounds in this: only the headset, and how these two minutes in it went.",
  ].join("\n");
}
