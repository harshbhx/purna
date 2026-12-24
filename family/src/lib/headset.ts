// A report from a test of a headset, checked before it's kept. It's built up again from the fields we know, so whatever else
// was in the message is left behind, and nothing in it can be longer than it has any reason to be. (Until 24 December 2026 pages
// also sent the distance between the wearer's eyes. Some may still, and it's left behind too.)
import type { HeadsetReport } from "../../web/src/lib/xr-report";
import { HttpError } from "./http";

const bad = (what: string): never => { throw new HttpError(400, "bad_report", `${what} doesn't look right.`); };
const text = (v: unknown, most: number, what: string): string => (typeof v === "string" && v.length <= most ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim() : bad(what));
const num = (v: unknown, least: number, most: number, what: string): number => (typeof v === "number" && Number.isFinite(v) && v >= least && v <= most ? Math.round(v * 1000) / 1000 : bad(what));
const maybe = <T>(v: unknown, read: (v: unknown) => T): T | null => (v === null || v === undefined ? null : read(v));
const yes = (v: unknown, what: string): boolean => (typeof v === "boolean" ? v : bad(what));
const oneOf = <T extends string>(v: unknown, of: readonly T[], what: string): T => (of.includes(v as T) ? (v as T) : bad(what));
const list = <T>(v: unknown, most: number, what: string, read: (v: unknown) => T): T[] => (Array.isArray(v) && v.length <= most ? v.map(read) : bad(what));
const part = (v: unknown, what: string): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : bad(what));

export function readHeadset(b: Record<string, unknown>, now = new Date()): HeadsetReport {
  if (b.schema !== "purna.headset.v1") bad("schema");
  const can = part(b.can, "can"), view = part(b.view, "view"), pace = part(b.pace, "pace"), lost = part(b.lost, "lost");
  return {
    schema: "purna.headset.v1", at: now.toISOString(),
    browser: text(b.browser, 400, "browser"), model: text(b.model, 120, "model"), gpu: text(b.gpu, 200, "gpu"),
    mode: oneOf(b.mode, ["immersive-ar", "immersive-vr"], "mode"), can: { ar: yes(can.ar, "can"), vr: yes(can.vr, "can") },
    blend: text(b.blend, 20, "blend"), features: list(b.features, 40, "features", (x) => text(x, 40, "features")), second: oneOf(b.second, ["", "plain", "layers"], "second"),
    view: { wide: num(view.wide, 0, 360, "view"), tall: num(view.tall, 0, 360, "view"), sharp: num(view.sharp, 0, 200, "view"), eyes: num(view.eyes, 0, 8, "view"), width: num(view.width, 0, 20_000, "view"), height: num(view.height, 0, 20_000, "view") },
    inputs: list(b.inputs, 16, "inputs", (x) => { const i = part(x, "inputs"); return { way: text(i.way, 40, "inputs"), hand: text(i.hand, 10, "inputs"), profiles: list(i.profiles, 12, "inputs", (p) => text(p, 80, "inputs")), joints: yes(i.joints, "inputs") }; }),
    surface: maybe(b.surface, (v) => num(v, 0, 3600, "surface")), sound: text(b.sound, 20, "sound"),
    pace: { rate: maybe(pace.rate, (v) => num(v, 0, 1000, "pace")), frames: num(pace.frames, 0, 1e7, "pace"), middle: num(pace.middle, 0, 1000, "pace"), slow: num(pace.slow, 0, 1000, "pace"), longest: num(pace.longest, 0, 1e6, "pace"), late: num(pace.late, 0, 1, "pace"), eased: num(pace.eased, 0, 3, "pace") as 0 | 1 | 2 | 3 },
    lost: { times: num(lost.times, 0, 1e6, "lost"), seconds: num(lost.seconds, 0, 1e5, "lost") },
    read: maybe(b.read, (v) => yes(v, "read")), stand: maybe(b.stand, (v) => yes(v, "stand")), held: yes(b.held, "held"), well: maybe(b.well, (v) => oneOf(v, ["fine", "tired", "dizzy"], "well")),
    reached: list(b.reached, 3, "reached", (x) => { const r = part(x, "reached"); return { at: oneOf(r.at, ["left", "middle", "right"], "reached"), seconds: num(r.seconds, 0, 3600, "reached"), misses: num(r.misses, 0, 10_000, "reached"), head: num(r.head, -180, 180, "reached"), by: text(r.by, 40, "reached") }; }),
    heard: list(b.heard, 2, "heard", (x) => { const h = part(x, "heard"); return { rang: oneOf(h.rang, ["L", "R"], "heard"), said: maybe(h.said, (v) => oneOf(v, ["L", "R"], "heard")) }; }),
  };
}
