// What a robot does next. It leans toward what people come for (a round played to its end, saved, seen on the family's page, shown to
// a therapist, deleted), and in between it does what people do on a bad day: presses the wrong thing, presses twice, goes back, loses
// the line, turns the phone. Things nobody has pressed yet come first.
import { PAGES } from "../scripts/pages";
import { CODES, LETTERS, NAMES, NOTES, type Dice } from "./chance";
import type { Handle, Robot, Start, Step } from "./robot";
import type { Thing } from "./in-page";

const PUBLIC = PAGES.filter((p) => !p.hidden).map((p) => p.path);
const MORE = ["/docs/safety", "/docs/privacy", "/docs/measures", "/docs/trouble", "/guides/eating-half-the-plate", "/guides/what-is-spatial-neglect", "/hi", "/gu", "/hi/for-families", "/words?in=gu", "/nowhere"];
const PLACES: [string, number][] = [["/play", 16], ["/play?check", 4], ["/family", 9], ["/family#example", 4], ["/family#example/rounds", 1], ["/family#therapist", 1.5], ["/family#family", 1.5], ["/family#rounds", 2], ["@round", 1], ["/doctor", 2], ["/doctor#demo", 3], ["/doctor#demo/papa", 1.5], ["/doctor#played", 1.5], ["/doctor#here", 1], ["@doctor", 4], ["@invite", 3], ["@other", 1.5], ["/join", 1], ["/along", 1], ["@along", 1.5], ["/xr", 1.2], ["/look", 0.8], ["/paper", 1.2], ["/words", 1], ["/install", 0.4], ["/", 2]];
export const SIZES: [number, number][] = [[390, 780], [412, 839], [320, 568], [360, 640], [780, 390], [667, 320], [820, 1180], [1180, 820], [1280, 800], [1440, 900], [280, 500], [1024, 420]];
const DAY = 86_400_000;

/** Whose device it is and what's on it, from the seed alone. */
export function begin(seed: number, d: Dice): Start {
  const who = d.by([["nobody", 45], ["family", 32], ["clinic", 14], ["own", 9]] as const)!, plain = d.odds(0.35);
  const settings: Record<string, unknown> = { view: d.odds(0.72) ? "drawing" : "table", practice: d.odds(0.35), aloud: d.odds(0.4) };
  if (!plain) for (const [k, v, p] of [["level", d.of(["easy", "standard", "hard", "dense"]), 0.35], ["side", "R", 0.25], ["theme", d.of(["daisies", "cups", "apples", "biscuits"]), 0.4], ["bisect", true, 0.12], ["dwell", true, 0.08], ["large", true, 0.2], ["simple", true, 0.12], ["cueMode", d.of(["sound", "light"]), 0.2], ["follow", "L", 0.15], ["hand", d.of(["L", "R"]), 0.2]] as const) if (d.odds(p)) settings[k] = v;
  return {
    seed, who, name: d.of(NAMES.filter((n) => n.trim())), rounds: d.of([1, 1, 2, 4, 9, 9]), settings: d.odds(0.1) ? null : settings, lang: d.odds(0.14) ? d.of(["es", "fr", "pt", "hi", "gu"]) : null, offlineToo: d.odds(0.5),
    zone: d.of(["Asia/Kolkata", "Asia/Kolkata", "America/New_York", "Europe/London", "America/St_Johns", "Pacific/Auckland", "Pacific/Kiritimati"]), locale: d.of(["en-IN", "en-US", "en-GB", "en-US", "de-DE", "ar-EG"]), dark: d.odds(0.35), calm: d.odds(0.3), now: d.odds(0.12) ? d.of(CLOCKS)[0]() : 0,
  };
}
/** Other times than now: how far the device's clock is moved (ms), and what to call it. */
const until = (y: number, m: number, day: number, h: number, min: number) => () => new Date(y, m, day, h, min).getTime() - Date.now();
const CLOCKS: [() => number, string][] = [
  [() => DAY, "the same time tomorrow"], [() => 31 * DAY, "a month later"], [() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate(), 23, 59, 20).getTime() - Date.now(); }, "20 seconds to a minute before midnight"],
  [until(2027, 2, 28, 0, 58), "the night the clocks change in Europe"], [until(2027, 2, 14, 1, 58), "the night the clocks change in America"], [until(2026, 11, 31, 23, 59), "a minute before New Year"], [() => -3 * DAY, "three days ago, by this device's clock"], [() => 400 * DAY, "a year and a month ahead, by this device's clock"], [() => 0, "now again"],
];

const has = (r: Robot, id: string) => r.things.find((t) => t.id === id);
const handle = ({ tag, id, name, nth }: Thing): Handle => ({ tag, id, name, nth });
/** How often each thing has been pressed, by all the lives of this robot. */
export type Pressed = Map<string, number>;

/** How someone in this life presses: with a finger or a mouse, or with the keyboard for a while. */
export interface Mood { hurry: number; keysFor: number; pressed: Pressed }

export function choose(r: Robot, d: Dice, mood: Mood): Step {
  const l = r.look, how = (): "mouse" | "touch" | "keys" => (mood.keysFor > 0 ? "keys" : r.touch && d.odds(0.92) ? "touch" : "mouse");
  if (mood.keysFor > 0) mood.keysFor--;
  const press = (id: string): Step | null => { const t = has(r, id); return t ? { do: "press", thing: handle(t), how: how(), ...(d.odds(0.07) && { twice: true }), ...(d.odds(0.3) && { at: [d.next() * 0.6 - 0.3, d.next() * 0.6 - 0.3] as [number, number] }) } : null; };
  if (!r.trail.length) return { do: "open", where: d.by(PLACES)! };
  if (!l) return r.line.how !== "up" ? (d.odds(0.6) ? { do: "line", how: "up" } : { do: "open", where: "/play" }) : d.odds(0.5) ? { do: "reload" } : { do: "open", where: d.by(PLACES)! };
  // The line comes back after a few steps, more often than it goes.
  if (r.line.how !== "up" && d.odds(0.16)) return { do: "line", how: "up" };
  const place = (): [number, number] => [0.06 + d.next() * 0.88, 0.2 + d.next() * 0.62];
  const wide = r.page.viewportSize() ?? { width: 390, height: 780 };

  // What people do anywhere.
  const odd = (): Step | null => d.by<Step>([
    [{ do: "back" }, 5], [{ do: "forward" }, 1.6], [{ do: "reload" }, 3], [{ do: "size", w: wide.height, h: wide.width }, 2.4], [{ do: "size", ...(([w, h]) => ({ w, h }))(d.of(SIZES)) }, 2.2],
    [{ do: "line", how: d.by([["down", 6], ["slow", 2], ["swallows", 2]] as const)! }, r.line.how === "up" ? 2.6 : 0], [{ do: "hide", ms: d.of([200, 1500, 5000]) }, 2.2], [{ do: "open", where: d.by(PLACES)! }, 5], [{ do: "open", where: d.of(d.odds(0.6) ? PUBLIC : MORE) }, 2.2],
    [{ do: "key", key: "Escape", times: 1 }, 2], [{ do: "key", key: d.of(["Tab", "Tab", "Shift+Tab", "ArrowDown", "ArrowRight", "Enter", "Space", "End", "Home", "p", "Backspace"]), times: d.int(1, 4) }, 2.4], [{ do: "scroll", by: d.of([300, 700, 1500, -500, 6000, -6000]) }, 6], [{ do: "two", a: place(), b: place() }, 1.2],
    [{ do: "tab", what: "new" }, r.tabs.length < 3 ? 1.4 : 0], [{ do: "tab", what: "next" }, r.tabs.length > 1 ? 5 : 0], [{ do: "tab", what: "close" }, r.tabs.length > 1 ? 1.6 : 0], [((c) => ({ do: "clock", ms: c[0](), why: c[1] }) as Step)(d.of(CLOCKS)), 1.1], [{ do: "wait", ms: d.of([500, 2000, 4000]) }, 1.5],
  ]);
  // Anything in view, what nobody has pressed first. Links that lead off this page are pressed less.
  const anything = (): Step | null => {
    const dialog = r.things.some((t) => t.part === "dialog");
    const t = d.by(r.things.filter((t) => !(t.tag === "a" && /^(mailto|tel|https?:\/\/(?!localhost))/.test(t.href)) && (!dialog || t.part === "dialog")).map((t) => [t, (t.part === "footer" ? 0.25 : t.part === "header" ? 0.5 : 1) * (t.tag === "a" ? 0.6 : 1) * (t.tag === "label" ? 0.5 : 1) / (1 + (mood.pressed.get(`${l.path}|${t.tag}|${t.id}|${t.name}`) ?? 0))] as const));
    if (!t) return null;
    const k = `${l.path}|${t.tag}|${t.id}|${t.name}`;
    mood.pressed.set(k, (mood.pressed.get(k) ?? 0) + 1);
    if (t.type === "file" || /copy-file/.test(t.id)) return { do: "file", thing: handle(t), which: d.of(["a copy", "a copy", "half a copy", "nothing"]) };
    if (t.tag === "select") return { do: "choose", thing: handle(t), n: d.int(0, 12) };
    if (t.tag === "textarea" || (t.tag === "input" && !/^(radio|checkbox|range|button|submit)$/.test(t.type))) return { do: "type", thing: handle(t), text: words(t) };
    return { do: "press", thing: handle(t), how: how(), ...(d.odds(0.09) && { twice: true }) };
  };
  const words = (t: Thing): string => {
    if (/code/i.test(t.id + t.name)) return d.odds(0.5) && r.code ? r.code : d.of(CODES);
    if (t.id === "along-room") return d.odds(0.6) && r.letters ? r.letters : d.of(LETTERS);
    if (t.tag === "textarea") return d.of(NOTES);
    if (t.part === "dialog" && d.odds(0.7)) return /[“"«„]([^”"»“]+)[”"»“]/.exec(t.name)?.[1] ?? r.begin.name;
    return d.of(NAMES);
  };
  const type = (id: string, text?: string): Step | null => { const t = has(r, id); return t ? { do: "type", thing: handle(t), text: text ?? words(t) } : null; };

  if (d.odds(l.stage === "task" ? 0.1 : 0.2)) { const s = odd(); if (s) return s; }
  if (d.odds(0.012)) mood.keysFor = d.int(5, 25);

  // Where they are in a round, and what they came for.
  const want = (): Step | null => {
    if (l.dialogs.includes("along-card") && d.odds(0.5)) return { do: "tab", what: "new" };
    if (l.stage === "intro" && !l.dialogs.length) return d.by<Step | null>([[press("play-start"), 10], [press("play-settings"), 2], [press("play-last"), 4], [press("along-open"), 1.2], [press("play-usual"), 1], [press("play-start-too"), 1], [anything(), 4]]);
    if (l.stage === "practice") return d.by<Step | null>([[{ do: "find", n: d.int(1, 3) }, 5], [{ do: "tap", at: place() }, 4], [press("play-skip"), 3], [anything(), 2]]);
    if (l.stage === "task" && l.paused) return d.by<Step | null>([[press("play-resume"), 4], [press("play-finish"), 5], [anything(), 1.5]]);
    if (l.stage === "task") return d.by<Step | null>([[{ do: "find", n: d.of([1, 2, 5, 12, 30]) }, 6], [{ do: "tap", at: place() }, 4], [anything(), 4], [{ do: "drag", from: place(), to: place(), flick: d.odds(0.5) }, 2], [press("look-left"), 1.5], [press("look-right"), 1.5], [press("play-pause"), 3.2], [press("play-done"), 2.5], [press("play-enough"), 6], [press("bisect-skip"), 2], [{ do: "wait", ms: d.of([1000, 3000, 9000, 16_000]) }, 0.8]]);
    if (l.stage === "feel") return d.by<Step | null>([[press("comfort-fine"), 6], [press("comfort-tired"), 2], [press("comfort-dizzy"), 1.4], [press("feel-enough"), 2.5], [press("play-see"), 4], [press("feel-slip"), 3], [anything(), 1]]);
    if (l.stage === "result") return d.by<Step | null>([[press("save-open"), 7], [type("save-name"), 5], [press("save-go"), 8], [press("save-only"), 1.4], [press("save-not"), 1.2], [press("save-also"), 0.6], [press("play-again"), 5], [press("play-stop"), 1], [press("play-share"), 0.7], [press("play-doctor"), 1], [press("play-back"), 0.5], [anything(), 4], [{ do: "scroll", by: d.of([500, 1200, -900]) }, 2]]);
    if (l.path === "/family" && !r.has?.key && r.has?.own === null) return d.by<Step | null>([[type("pair-code"), 4], [type("pair-name"), 4], [anything(), 6], [{ do: "scroll", by: d.of([600, -400]) }, 3]]);
    return null;
  };
  return (d.odds(0.72) ? want() : null) ?? (d.odds(0.8) ? anything() : null) ?? (d.odds(0.5) ? { do: "scroll", by: d.of([400, 900, -600]) } : odd()) ?? { do: "open", where: d.by(PLACES)! };
}
