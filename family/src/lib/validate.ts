// Validation for purna.session.v1 (docs/03-ARCHITECTURE.md §5 and §6.4).
// Strict on shape and limits so nothing odd is stored; the web app renders text with textContent anyway.

import type { SessionJson } from "../../../Assets/Scripts/Core/Report";
import { HttpError } from "./http";
import { FIRST_ROUNDS } from "./round";

export const SCHEMA = "purna.session.v1";
const PRESETS = ["easy", "standard", "hard", "dense", "challenge"];
const ENDED_BY = ["complete", "timeout", "finish"];
const RESULTS = ["lit", "chipped", "revisit"];
const MAX_ITEMS = 64;
const MAX_EVENTS = 600;
const MAX_STRING = 300;
const MAX_DEPTH = 6;
const MAX_KEYS = 40;
const DAY_MS = 86400000;

type Obj = Record<string, unknown>;

function bad(path: string, why: string): never {
  throw new HttpError(400, "bad_session", `${path}: ${why}`);
}

/** Walks any JSON value: every number finite, every string short, bounded depth and width. */
function walk(v: unknown, path: string, depth: number): void {
  if (depth > MAX_DEPTH) bad(path, "nested too deeply");
  if (typeof v === "number") {
    if (!Number.isFinite(v)) bad(path, "must be a finite number");
  } else if (typeof v === "string") {
    if (v.length > MAX_STRING) bad(path, `longer than ${MAX_STRING} characters`);
  } else if (Array.isArray(v)) {
    if (v.length > MAX_EVENTS) bad(path, "too many entries");
    v.forEach((x, i) => walk(x, `${path}[${i}]`, depth + 1));
  } else if (v && typeof v === "object") {
    const keys = Object.keys(v);
    if (keys.length > MAX_KEYS) bad(path, "too many keys");
    for (const k of keys) walk((v as Obj)[k], `${path}.${k}`, depth + 1);
  }
}

function obj(v: unknown, path: string): Obj {
  if (!v || typeof v !== "object" || Array.isArray(v)) bad(path, "must be an object");
  return v as Obj;
}

function num(o: Obj, k: string, path: string, min = -1e6, max = 1e6): number {
  const v = o[k];
  if (typeof v !== "number") bad(`${path}.${k}`, "must be a number");
  if (v < min || v > max) bad(`${path}.${k}`, `must be between ${min} and ${max}`);
  return v;
}

function int(o: Obj, k: string, path: string, min: number, max: number): number {
  const v = num(o, k, path, min, max);
  if (!Number.isInteger(v)) bad(`${path}.${k}`, "must be a whole number");
  return v;
}

function numOrNull(o: Obj, k: string, path: string, min = -1e6, max = 1e6): number | null {
  if (o[k] === null) return null;
  return num(o, k, path, min, max);
}

function oneOf(o: Obj, k: string, path: string, allowed: string[]): string {
  const v = o[k];
  if (typeof v !== "string" || !allowed.includes(v)) bad(`${path}.${k}`, `must be one of ${allowed.join(", ")}`);
  return v;
}

function bool(o: Obj, k: string, path: string): boolean {
  if (typeof o[k] !== "boolean") bad(`${path}.${k}`, "must be true or false");
  return o[k] as boolean;
}

function field(v: unknown, path: string): void {
  const f = obj(v, path);
  oneOf(f, "endedBy", path, ENDED_BY);
  if (!Array.isArray(f.items)) bad(`${path}.items`, "must be a list");
  if (f.items.length > MAX_ITEMS) bad(`${path}.items`, `more than ${MAX_ITEMS} diyas`);
  f.items.forEach((it, i) => {
    const p = `${path}.items[${i}]`;
    const o = obj(it, p);
    int(o, "id", p, 0, 1e5);
    num(o, "x", p, -500, 500);
    num(o, "u", p, -500, 500);
    oneOf(o, "kind", p, ["whole", "chipped"]);
    if (o.chip !== null) oneOf(o, "chip", p, ["L", "R"]);
    oneOf(o, "side", p, ["L", "R"]);
  });
  if (!Array.isArray(f.events)) bad(`${path}.events`, "must be a list");
  if (f.events.length > MAX_EVENTS) bad(`${path}.events`, `more than ${MAX_EVENTS} pinches`);
  f.events.forEach((ev, i) => {
    const p = `${path}.events[${i}]`;
    const o = obj(ev, p);
    num(o, "t", p, 0, 3600);
    int(o, "id", p, 0, 1e5);
    oneOf(o, "r", p, RESULTS);
    num(o, "yaw", p, -180, 180);
    if (o.slip !== undefined) bool(o, "slip", p);
    if (o.hand !== undefined) oneOf(o, "hand", p, ["L", "R"]);
    if (o.cued !== undefined) bool(o, "cued", p);
  });
  if (f.possibleSlips !== undefined) int(f, "possibleSlips", path, 0, 1000);
  if (f.hands !== undefined) {
    const h = obj(f.hands, `${path}.hands`);
    int(h, "left", `${path}.hands`, 0, MAX_EVENTS);
    int(h, "right", `${path}.hands`, 0, MAX_EVENTS);
  }
  if (f.cuedFinds !== undefined) {
    const cf = obj(f.cuedFinds, `${path}.cuedFinds`);
    int(cf, "left", `${path}.cuedFinds`, 0, 1000);
    int(cf, "right", `${path}.cuedFinds`, 0, 1000);
    if (num(cf, "left", `${path}.cuedFinds`) > num(f, "leftHits", path)) bad(`${path}.cuedFinds.left`, "more than leftHits");
    if (num(cf, "right", `${path}.cuedFinds`) > num(f, "rightHits", path)) bad(`${path}.cuedFinds.right`, "more than rightHits");
  }
  for (const k of ["leftHits", "leftTotal", "rightHits", "rightTotal", "fpChipLeft", "fpChipRight", "revisits", "crossings"]) {
    int(f, k, path, 0, 1000);
  }
  if (num(f, "leftHits", path) > num(f, "leftTotal", path)) bad(`${path}.leftHits`, "more than leftTotal");
  if (num(f, "rightHits", path) > num(f, "rightTotal", path)) bad(`${path}.rightHits`, "more than rightTotal");
  num(f, "egoAsym", path, -1, 1);
  int(f, "alloAsym", path, -1000, 1000);
  numOrNull(f, "coc", path, -1, 1);
  numOrNull(f, "bestR", path, 0, 1);
  numOrNull(f, "meanStepCm", path, 0, 1000);
  if (!Array.isArray(f.timeByColumnS) || f.timeByColumnS.length !== 3) bad(`${path}.timeByColumnS`, "must be 3 numbers or nulls");
  f.timeByColumnS.forEach((t, i) => {
    if (t !== null && (typeof t !== "number" || t < 0)) bad(`${path}.timeByColumnS[${i}]`, "must be a number ≥ 0 or null");
  });
}

/** Throws HttpError(400) with a readable reason, or returns the session typed. A tablet's clock can be years off. A round that says
 *  it's from later than tomorrow, or from before there was a Purna, is dated the moment it arrived: turned away it would be lost, and
 *  as it is it would stay "the latest round" for years, or never be it. */
export function validateSession(v: unknown): SessionJson {
  walk(v, "session", 0);
  const s = obj(v, "session");
  if (s.schema !== SCHEMA) bad("session.schema", `must be "${SCHEMA}"`);
  if (typeof s.sessionId !== "string" || !/^[A-Za-z0-9_-]{4,64}$/.test(s.sessionId)) {
    bad("session.sessionId", "must be 4-64 letters, digits, _ or -");
  }
  if (typeof s.lensVersion !== "string") bad("session.lensVersion", "must be text");
  if (typeof s.startedAt !== "string" || Number.isNaN(Date.parse(s.startedAt))) bad("session.startedAt", "must be an ISO date");
  num(s, "durationS", "session", 0, 7200);
  const st = obj(s.settings, "session.settings");
  oneOf(st, "preset", "session.settings", PRESETS);
  num(st, "hintDelayS", "session.settings", 0, 60);
  int(st, "beamStart", "session.settings", 0, 3);
  bool(st, "drift", "session.settings");
  bool(st, "far", "session.settings");
  int(st, "seed", "session.settings", 0, 2 ** 32);
  // Optional (older builds leave them out): the neglected side and what sits on the table.
  if (st.side !== undefined) oneOf(st, "side", "session.settings", ["L", "R"]);
  if (st.theme !== undefined) oneOf(st, "theme", "session.settings", ["lamps", "flowers", "cups", "apples", "biscuits"]);
  if (st.bisect !== undefined) bool(st, "bisect", "session.settings");
  if (st.large !== undefined) bool(st, "large", "session.settings");
  if (st.input !== undefined) oneOf(st, "input", "session.settings", ["pinch", "dwell"]);
  // Optional (from Dec 2026): how hints reached the person and whether the wait followed their pace.
  if (st.cueMode !== undefined) oneOf(st, "cueMode", "session.settings", ["both", "sound", "light"]);
  if (st.bellVolume !== undefined) oneOf(st, "bellVolume", "session.settings", ["soft", "normal", "loud"]);
  if (st.hand !== undefined) oneOf(st, "hand", "session.settings", ["L", "R", "either"]);
  if (st.feedback !== undefined) oneOf(st, "feedback", "session.settings", ["replay", "simple"]);
  if (st.adaptiveDelay !== undefined) bool(st, "adaptiveDelay", "session.settings");
  if (st.alertTone !== undefined) bool(st, "alertTone", "session.settings");
  // Only on a check (Core/Check.ts): which of its four tables it was.
  if (st.check !== undefined) oneOf(st, "check", "session.settings", ["A", "B", "C", "D"]);
  field(s.near, "session.near");
  if (s.far !== null) field(s.far, "session.far");
  if (s.drift !== null) {
    const d = obj(s.drift, "session.drift");
    for (const k of ["flickers", "hits", "misses"]) int(d, k, "session.drift", 0, 10000);
    // Optional, from a browser (web/src/lib/follow.ts): how long it took, how it felt, and when it ended.
    if (d.s !== undefined) int(d, "s", "session.drift", 0, 7200);
    if (d.felt !== undefined) oneOf(d, "felt", "session.drift", ["fine", "tired", "dizzy"]);
    if (d.at !== undefined && (typeof d.at !== "string" || Number.isNaN(Date.parse(d.at)))) bad("session.drift.at", "must be an ISO date");
  }
  const h = obj(s.head, "session.head");
  num(h, "maxLeftDeg", "session.head", 0, 180);
  num(h, "maxRightDeg", "session.head", 0, 180);
  num(h, "pctTimeLeft", "session.head", 0, 1);
  if (h.attention !== undefined) {
    if (!Array.isArray(h.attention) || h.attention.length < 1 || h.attention.length > 32) {
      bad("session.head.attention", "must be a list of 1 to 32 shares");
    }
    for (const v of h.attention) {
      if (typeof v !== "number" || !isFinite(v) || v < 0 || v > 1) {
        bad("session.head.attention", "must hold numbers from 0 to 1");
      }
    }
  }
  // Optional: line halving, pauses and the comfort check (older builds leave them out).
  if (s.bisection !== undefined && s.bisection !== null) {
    const b = obj(s.bisection, "session.bisection");
    if (!Array.isArray(b.lines) || b.lines.length > 12) bad("session.bisection.lines", "must be a list of up to 12 lines");
    b.lines.forEach((ln, i) => {
      const p = `session.bisection.lines[${i}]`;
      const o = obj(ln, p);
      const x0 = num(o, "x0", p, -500, 500);
      const x1 = num(o, "x1", p, -500, 500);
      if (x1 <= x0) bad(`${p}.x1`, "must be right of x0");
      num(o, "u", p, -500, 500);
      numOrNull(o, "mark", p, -500, 500);
    });
    numOrNull(b, "meanDevPct", "session.bisection", -1000, 1000);
    if (b.corrections !== undefined) num(b, "corrections", "session.bisection", 0, 1000);
  }
  if (s.rest !== undefined) {
    const rr = obj(s.rest, "session.rest");
    int(rr, "pauses", "session.rest", 0, 1000);
    num(rr, "pausedS", "session.rest", 0, 86400);
  }
  if (s.hand !== undefined) {
    const h = obj(s.hand, "session.hand");
    int(h, "asked", "session.hand", 1, 100);
    num(h, "waitedS", "session.hand", 0, 86400);
  }
  if (s.comfort !== undefined) oneOf(s as Obj, "comfort", "session", ["fine", "tired", "dizzy"]);
  const c = obj(s.cues, "session.cues");
  for (const k of ["hint1", "hint2", "beamEnd"]) int(c, k, "session.cues", 0, 10000);
  if (st.check !== undefined && num(c, "hint1", "session.cues") + num(c, "hint2", "session.cues") > 0) bad("session.cues", "a check has no hints");
  if (c.waits !== undefined) {
    if (!Array.isArray(c.waits) || c.waits.length > 100) bad("session.cues.waits", "must be a list of up to 100 waits");
    for (const w of c.waits) {
      if (typeof w !== "number" || !isFinite(w) || w < 0 || w > 60) bad("session.cues.waits", "must hold seconds from 0 to 60");
    }
  }
  if (c.delayEndS !== undefined) num(c, "delayEndS", "session.cues", 0, 60);
  if (c.firstHintS !== undefined && c.firstHintS !== null) num(c, "firstHintS", "session.cues", 0, 3600);
  if (c.centreTones !== undefined) {
    int(c, "centreTones", "session.cues", 0, 10000);
    if (num(c, "centreTones", "session.cues") > num(c, "hint1", "session.cues")) bad("session.cues.centreTones", "more than hint1");
  }
  if (s.soundCheck !== undefined) {
    const sc = obj(s.soundCheck, "session.soundCheck");
    for (const k of ["leftCorrect", "leftTotal", "rightCorrect", "rightTotal", "wrongSide", "missed"]) int(sc, k, "session.soundCheck", 0, 100);
    if (num(sc, "leftCorrect", "session.soundCheck") > num(sc, "leftTotal", "session.soundCheck")) bad("session.soundCheck.leftCorrect", "more than leftTotal");
    if (num(sc, "rightCorrect", "session.soundCheck") > num(sc, "rightTotal", "session.soundCheck")) bad("session.soundCheck.rightCorrect", "more than rightTotal");
    oneOf(sc, "suggested", "session.soundCheck", ["both", "sound", "light"]);
  }
  if (typeof s.summary !== "string" || s.summary.trim().length === 0) bad("session.summary", "must be text");
  const now = Date.now(), at = Date.parse(s.startedAt);
  return (at > now + DAY_MS || at < FIRST_ROUNDS ? { ...s, startedAt: new Date(now).toISOString() } : s) as unknown as SessionJson;
}

export function validDeviceId(v: unknown): v is string {
  return typeof v === "string" && /^[0-9a-f]{32}$/.test(v);
}

// Characters nobody can see, or that flip the direction of text: they can make one name or address look like another.
const INVISIBLE = /[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/;

/** Display name: 1-40 characters after trimming, no control characters. */
export function cleanName(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim().replace(/\s+/g, " ");
  if (s.length < 1 || s.length > 40) return null;
  if (INVISIBLE.test(s)) return null;
  return s;
}

/** An address an email could reach, in lower case: one @, a dot in the domain, no spaces, 254 characters at most. */
export function cleanEmail(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim().toLowerCase();
  if (s.length > 254 || INVISIBLE.test(s)) return null;
  return /^[^\s@<>()[\]\\,;:"]{1,64}@(?:[^\s@<>()[\]\\,;:"./]{1,63}\.)+[^\s@<>()[\]\\,;:"./]{2,63}$/.test(s) ? s : null;
}

export function cleanNote(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.replace(/\r\n/g, "\n").trim();
  if (s.length < 1 || s.length > 1000) return null;
  if (/[\u0000-\u0008\u000b-\u001f\u007f]/.test(s)) return null;
  return s;
}

/** What a family can say they noticed, in the order it's shown. "none": they looked, and there was nothing that day. */
export const NOTICED = ["plate", "bumped", "person", "dressing", "reading", "pills", "none"] as const;
export type Noticed = (typeof NOTICED)[number];
export const NOTICED_BACK_DAYS = 60;

/**
 * One day of what a family noticed: a real date in the last 60 days (or tomorrow, for families whose day starts before
 * UTC's), and known kinds, each once and in a fixed order. "none" stands alone. An empty list clears the day.
 */
export function cleanNoticed(v: Obj, now: number): { day: string; kinds: Noticed[] } {
  const { day, kinds } = v;
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new HttpError(400, "bad_day", "day must look like 2026-12-23.");
  const at = Date.parse(day + "T00:00:00Z");
  if (Number.isNaN(at) || new Date(at).toISOString().slice(0, 10) !== day) throw new HttpError(400, "bad_day", "That date doesn't exist.");
  const ahead = at / DAY_MS - Math.floor(now / DAY_MS);
  if (ahead > 1 || ahead < -NOTICED_BACK_DAYS) throw new HttpError(400, "bad_day", `day must be within the last ${NOTICED_BACK_DAYS} days.`);
  if (!Array.isArray(kinds) || kinds.length > NOTICED.length || !kinds.every((k) => (NOTICED as readonly unknown[]).indexOf(k) >= 0)) {
    throw new HttpError(400, "bad_kinds", `kinds must be a list of ${NOTICED.join(", ")}.`);
  }
  const said = NOTICED.filter((k) => kinds.indexOf(k) >= 0);
  if (said.length > 1 && said.indexOf("none") >= 0) throw new HttpError(400, "bad_kinds", "none can't go with anything else.");
  return { day, kinds: said };
}
