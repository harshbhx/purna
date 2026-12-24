// The therapist's own list of people (lib/clinic.ts) and the timing of a search (lib/search-time.ts).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { endWords } from "@/components/clinic/search-lanes";
import { byNeed, daysBetween, exampleToday, keyIn, mark, missingMore, missingOther, readPeople, reasonsOf, remember, savePeople, signalOf, type ExampleClinic, type Person } from "@/lib/clinic";
import { momentWords, searchTime } from "@/lib/search-time";
import { findings, headline } from "@/lib/findings";
import { measuresIn, roundLines } from "@/lib/i18n";
import { therapistRows } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import demoJson from "../web/public/demo/sessions.json";
import clinicJson from "../web/public/demo/clinic.json";

const demo = (demoJson as unknown as SessionJson[]).slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt)), clinic = clinicJson as unknown as ExampleClinic;
const KEY1 = "a".repeat(43), KEY2 = "b".repeat(43), soon = (days: number) => new Date(Date.now() + days * 864e5).toISOString(), ago = (days: number) => soon(-days);
const data = (name: string, sessions: SessionJson[] = demo) => ({ patient: { name }, expiresAt: soon(7), sessions });

describe("the list of people", () => {
  beforeEach(() => localStorage.clear());

  it("keeps the link and the names, and nothing about any round", () => {
    const { people, id } = remember([], KEY1, data("Papa"));
    expect(savePeople(people)).toBe(true);
    const kept = localStorage.getItem("purna.clinic")!;
    expect(readPeople()).toEqual(JSON.parse(JSON.stringify(people)));
    expect(id).toMatch(/^[a-z0-9]{6}$/);
    for (const secret of [demo[0].sessionId, demo[8].sessionId, demo[0].summary, demo[0].startedAt]) expect(kept).not.toContain(secret);
    expect(Object.keys(people[0]).sort()).toEqual(["expiresAt", "first", "id", "name", "openedAt", "stopped", "token"]);
  });

  it("knows the same person from next week's link, and keeps the name the therapist gave", () => {
    const first = remember([], KEY1, data("Papa", demo.slice(3)));
    const named = first.people.map((p): Person => ({ ...p, label: "Mr B", stopped: true }));
    const again = remember(named, KEY2, data("Papa"));
    expect(again.id).toBe(first.id);
    expect(again.people).toHaveLength(1);
    expect(again.people[0]).toMatchObject({ token: KEY2, label: "Mr B", stopped: undefined });
    // Someone else with the same name is someone else.
    expect(remember(named, KEY2, data("Papa", clinic.people[1].sessions)).people).toHaveLength(2);
    // The same link again changes nothing but the time.
    expect(remember(again.people, KEY2, data("Papa")).people).toHaveLength(1);
  });

  it("reads a key from a link, a message or by itself, and nothing else", () => {
    expect(keyIn(`https://purna.byharsh.cv/doctor#t=${KEY1}`)).toBe(KEY1);
    expect(keyIn(`Hi, here is his page: https://purna.tech/doctor#t=${KEY1} thank you`)).toBe(KEY1);
    expect(keyIn(`  ${KEY1}\n`)).toBe(KEY1);
    expect(keyIn("https://purna.byharsh.cv/doctor")).toBeNull();
    expect(keyIn("7K3 P9W")).toBeNull();
  });

  it("forgets everyone when the list is empty, and survives broken or blocked storage", () => {
    localStorage.setItem("purna.clinic", "{oops");
    expect(readPeople()).toEqual([]);
    localStorage.setItem("purna.clinic", JSON.stringify([{ id: 1 }, { id: "x", token: KEY1, name: "Papa", openedAt: "" }]));
    expect(readPeople()).toHaveLength(1);
    savePeople([]);
    expect(localStorage.getItem("purna.clinic")).toBeNull();
    const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(savePeople(remember([], KEY1, data("Papa")).people)).toBe(false);
    blocked.mockRestore();
  });
});

describe("the signal beside a name", () => {
  const fresh = (over: Partial<SessionJson> = {}, days = 1): SessionJson => ({ ...demo[1], comfort: "fine", ...over, startedAt: ago(days) });
  const say = (ss: SessionJson[], p = {}) => signalOf(ss, { expiresAt: soon(6), ...p }).text;
  const left = (n: number, days: number, preset: SessionJson["settings"]["preset"] = "standard") => ({ ...demo[0], sessionId: `s_left_${n}_${days}`, comfort: "fine" as const, startedAt: ago(days), settings: { ...demo[0].settings, preset }, near: { ...demo[0].near, leftHits: n, leftTotal: 6 } });

  it("takes the first true one, most pressing first", () => {
    expect(say([], { stopped: true })).toBe("Link has stopped");
    expect(say([])).toBe("No rounds yet");
    expect(say([fresh({ comfort: "dizzy" }, 9)])).toBe("Felt dizzy last time");
    expect(say([fresh({ drift: { flickers: 5, hits: 2, misses: 0, felt: "dizzy" } })])).toBe("Felt dizzy in the warm-up last time");
    expect(say([fresh({}, 6)])).toBe("No round saved for 6 days");
    expect(say([fresh({}, 4)])).toBe("Found 5 of 6 on the left last time");
    expect(say([fresh()], { expiresAt: soon(2) })).toBe("Link stops in 2 days");
    expect(say([fresh()], { expiresAt: soon(1) })).toBe("Link stops tomorrow");
    expect(say([fresh()], { expiresAt: soon(0) })).toBe("Link stops today");
    expect(say([fresh(), { ...demo[2], startedAt: ago(2) }], { seen: mark(demo[2].sessionId) })).toBe("New round since you last looked");
    expect(say([fresh()], { seen: "a round the family has deleted" }), "the newest one left may be older than it").toBe("Found 5 of 6 on the left last time");
    expect(say([fresh()], { seen: mark(demo[1].sessionId) })).toBe("Found 5 of 6 on the left last time");
    expect(say([fresh({ comfort: "tired" }), fresh({ comfort: "tired" }, 2)])).toBe("Felt tired the last two times");
    expect(say([{ ...demo[0], startedAt: ago(1) }])).toBe("Found everything last time");
  });

  it("knows what has been dealt with, puts the open reasons first, and never takes a new round for one", () => {
    const dizzy = [fresh({ comfort: "dizzy" }, 2)], p = { expiresAt: soon(6) }, note = (days: number, over = {}) => ({ notes: [{ id: "n", text: "Rest.", createdAt: ago(days), ...over }], plan: null });
    const plan = { preset: "easy" as const, hintDelayS: 6, setAt: ago(1) };
    expect(signalOf(dizzy, p)).toMatchObject({ kind: "dizzy", look: true });
    expect(signalOf(dizzy, p, Date.now(), note(1))).toEqual({ kind: "dizzy", text: "Felt dizzy last time", look: false, done: "Note sent yesterday" });
    expect(signalOf(dizzy, p, Date.now(), { notes: [], plan }).done).toBe("Next round set yesterday");
    expect(signalOf(dizzy, p, Date.now(), note(3)).look, "a note from before that round says nothing about it").toBe(true);
    expect(signalOf(dizzy, p, Date.now(), note(1, { file: true })).look, "nor one that came with a file").toBe(true);
    // Missing things on the other side too can be a new stroke: a note isn't a call.
    const both = (r: number, days: number) => { const s = left(5, days); return { ...s, near: { ...s.near, rightHits: r, rightTotal: 6 } }; }, sudden = [...[3, 4, 3].map((n, i) => both(n, 1 + i)), ...[6, 6, 6, 6, 6, 6, 6, 6].map((n, i) => both(n, 4 + i))];
    expect(signalOf(sudden, p, Date.now(), note(0))).toMatchObject({ kind: "other", look: true, done: "Note sent today" });
    expect(signalOf([fresh(), { ...demo[2], startedAt: ago(2) }], { ...p, seen: mark(demo[2].sessionId) }).look).toBe(false);
    expect(reasonsOf(dizzy, { expiresAt: soon(1) }).map((r) => r.kind)).toEqual(["dizzy", "ending"]);

    const list = [{ n: "fine", ss: [fresh()] }, { n: "quiet", ss: [fresh({}, 7)] }, { n: "answered", ss: dizzy, d: note(1) }, { n: "gone", ss: [], p: { stopped: true, expiresAt: ago(40) } }, { n: "fine too", ss: [fresh()] }, { n: "dizzy", ss: dizzy }, { n: "sudden", ss: sudden }] as { n: string; ss: SessionJson[]; d?: ReturnType<typeof note>; p?: object }[];
    expect(byNeed(list, (x) => signalOf(x.ss, { ...p, ...x.p }, Date.now(), x.d)).map((x) => x.n)).toEqual(["sudden", "dizzy", "quiet", "answered", "fine", "fine too", "gone"]);
  });

  it("doesn't call it 'no clear change' when the last days are the reason to look", () => {
    const usual = [5, 5, 4, 5, 6, 5, 4, 5].map((n, i) => left(n, 4 + i)), low = [2, 3, 2].map((n, i) => left(n, 1 + i));
    expect(headline([...low, ...usual]).line).toBe("Missing more on the left over the last three days of practice.");
    expect(headline(usual).line).toMatch(/^No clear change on the left yet/);
  });

  it("says they miss more than usual when three days in a row are lower than the days before, at the same level", () => {
    const usual = [5, 5, 4, 5, 6, 5, 4, 5].map((n, i) => left(n, 4 + i)), low = [2, 3, 2].map((n, i) => left(n, 1 + i));
    expect(missingMore([...low, ...usual])).toBe(true);
    expect(say([...low, ...usual])).toBe("Missing more on the left than usual");
    expect(missingMore([low[0], ...usual])).toBe(false);                                                           // one bad day is only that
    expect(missingMore([...low, ...usual.slice(0, 4)])).toBe(false);                                               // too few before it
    expect(missingMore([...low.map((s) => ({ ...s, settings: { ...s.settings, preset: "hard" as const } })), ...usual])).toBe(false);   // a harder table
    expect(missingMore([...[4, 4, 4].map((n, i) => left(n, 1 + i)), ...usual])).toBe(false);                       // their usual ups and downs
    expect(missingMore([2, 3, 2, 5, 1, 5, 2, 6, 1, 5, 2].map((n, i) => left(n, 1 + i)))).toBe(false);              // it always jumps about
    expect(missingMore([low[0], low[1], ...[2, 2, 3].map((n) => ({ ...left(n, 2), sessionId: `again${n}` })), ...usual.slice(0, 5)].slice(0, 5))).toBe(false);   // many rounds on two days are two days
    expect(missingMore([...low, ...usual].map((s) => ({ ...s, settings: { ...s.settings, check: "A" as const } })))).toBe(false);
  });

  it("doesn't take rounds that were stopped at once, or that had another kind of hint, for missing more", () => {
    const usual = [5, 5, 4, 5, 6, 5, 4, 5].map((n, i) => left(n, 4 + i)), low = [0, 1, 0].map((n, i) => left(n, 1 + i));
    const stopped = low.map((s) => ({ ...s, durationS: 2, near: { ...s.near, rightHits: 0, endedBy: "finish" as const } }));
    expect(missingMore([...stopped, ...usual])).toBe(false);
    expect(missingMore([...stopped.map((s) => ({ ...s, durationS: 45 })), ...usual])).toBe(true);                   // they looked, and gave up
    expect(missingMore([...low.map((s) => ({ ...s, settings: { ...s.settings, cueMode: "sound" as const } })), ...usual])).toBe(false);
    expect(missingMore([...low, ...usual])).toBe(true);
    // Nothing was found on either side, but nobody had looked: that's no reason to call the family either.
    expect(missingOther([...stopped, ...usual])).toBe(false);
    expect(missingOther([...stopped.map((s) => ({ ...s, durationS: 45 })), ...usual])).toBe(true);
  });

  it("watches the side they usually notice as well, and says that before anything else", () => {
    // Four or five of six on the left, as ever; on the right everything, until three days ago.
    const both = (l: number, r: number, days: number): SessionJson => { const s = left(l, days); return { ...s, near: { ...s.near, rightHits: r, rightTotal: 6 } }; };
    const usual = [5, 4, 5, 4, 5, 5, 4, 5].map((n, i) => both(n, 6, 4 + i)), now = [3, 4, 3].map((n, i) => both(5, n, 1 + i));
    const mirrored = (ss: SessionJson[]) => ss.map((s): SessionJson => ({ ...s, settings: { ...s.settings, side: "R" }, near: { ...s.near, leftHits: s.near.rightHits, rightHits: s.near.leftHits } }));
    expect([missingMore([...now, ...usual]), missingOther([...now, ...usual])]).toEqual([false, true]);
    expect(say([...now, ...usual])).toBe("Suddenly missing more on the right too");
    expect(say(mirrored([...now, ...usual]))).toBe("Suddenly missing more on the left too");
    expect(say([{ ...now[0], comfort: "dizzy" }, ...now.slice(1), ...usual])).toBe("Suddenly missing more on the right too");
    expect(missingOther([now[0], ...usual])).toBe(false);                                                          // one bad day is only that
    expect(missingOther(usual)).toBe(false);
  });

  it("counts days on the calendar, not hours", () => {
    expect(daysBetween(new Date(2026, 11, 22, 23, 50).toISOString(), new Date(2026, 11, 23, 0, 10).toISOString())).toBe(1);
    expect(daysBetween(new Date(2026, 11, 23, 0, 5).toISOString(), new Date(2026, 11, 23, 23, 55).toISOString())).toBe(0);
  });
});

describe("the example clinic", () => {
  it("moves to today, at the same times of day, so its signals stay true", () => {
    for (const now of [new Date(2026, 11, 23, 9), new Date(2027, 6, 1, 21, 30)]) {
      const c = exampleToday(clinic, now), signals = c.people.map((p) => signalOf(p.sessions, p, now.getTime()).text);
      expect(signals).toEqual(["Found 5 of 6 on the left last time", "Felt dizzy last time", "No round saved for 6 days", "Link stops in 2 days"]);
      const latest = new Date(c.people[0].sessions[0].startedAt);
      expect([latest.getHours(), latest.getMinutes()]).toEqual([10, 9]);
      expect(daysBetween(latest.toISOString(), now.toISOString())).toBe(1);
      expect(c.people[0].noticed[0].day > c.people[0].noticed[1].day).toBe(true);
    }
  });
  it("lists rounds newest first, each from the real engine", () => {
    for (const p of clinic.people) {
      expect(p.sessions.map((s) => s.startedAt)).toEqual(p.sessions.map((s) => s.startedAt).sort().reverse());
      for (const s of p.sessions) { expect(s.schema).toBe("purna.session.v1"); expect(s.summary).toMatch(s.settings.check ? /^Check, table [A-D]\. Found \d+ of 10 on the left/ : /^Found \d of \d on the left/); }
    }
  });
});

describe("a round as a run of moments", () => {
  const every = [...clinic.people.flatMap((p) => p.sessions), ...demo];
  it("works out when every hint came, and agrees with the counts the round kept", () => {
    for (const s of every) {
      const t = searchTime(s), hints = t.moments.filter((m) => m.kind === "hint"), sweeps = t.moments.filter((m) => m.kind === "sweep");
      expect(t.allHints, s.sessionId).toBe(true);
      expect([hints.length, sweeps.length]).toEqual([s.cues.hint1, s.cues.hint2]);
      if (typeof s.cues.firstHintS === "number") expect(Math.abs(hints[0].t - s.cues.firstHintS)).toBeLessThan(0.2);
      expect(t.moments.map((m) => m.t)).toEqual(t.moments.map((m) => m.t).sort((a, b) => a - b));
      expect(t.moments.filter((m) => m.kind === "found").map((m) => m.n)).toEqual(Array.from({ length: s.near.leftHits + s.near.rightHits }, (_, i) => i + 1));
    }
  });
  it("shows only the first hint when the rest can't be told", () => {
    const s = every.find((x) => x.cues.hint1 > 1)!, old = { ...s, near: { ...s.near, cuedFinds: undefined } }, wrong = { ...s, cues: { ...s.cues, hint1: 9 } };
    for (const x of [old, wrong]) {
      const t = searchTime(x);
      expect(t.allHints).toBe(false);
      expect(t.moments.filter((m) => m.kind === "hint").map((m) => m.t)).toEqual([s.cues.firstHintS]);
    }
  });
  it("knows when the search ended, unless a warm-up came first", () => {
    const by = (f: (s: SessionJson) => boolean) => searchTime(every.find(f)!);
    expect(by((s) => s.near.endedBy === "timeout").ended).toBe(90);
    const done = every.find((s) => s.near.endedBy === "complete")!;
    expect(searchTime(done).ended).toBe(searchTime(done).moments.filter((m) => m.kind === "found").pop()!.t);
    const stopped = every.find((s) => s.near.endedBy === "finish" && !s.settings.bisect)!;
    expect(searchTime(stopped).ended).toBe(stopped.durationS);
    expect(by((s) => s.near.endedBy === "finish" && !!s.settings.bisect).ended).toBeNull();
  });
  it("lets a check run its own five minutes", () => {
    const e = new PurnaEngine({ check: "A" }), one = e.items("near").find((i) => i.kind === "whole")!;
    e.start(0);
    e.tick(1, 0);
    e.pinch(2, one.id, 0);
    for (let t = 3; e.phase === "near"; t++) e.tick(t, 0);
    const s = e.report(ago(1), "s_check"), t = searchTime(s);
    expect([s.near.endedBy, t.ended, t.length]).toEqual(["timeout", 300, 300]);
    expect(endWords(s, t)).toBe("Time ran out at 300 s");
  });
  it.each([["both", "The bell and the light, from the left"], ["sound", "The bell, from the left"]] as const)("tells a bell from the middle as one, when every second hint is (%s)", (cueMode, from) => {
    const e = new PurnaEngine({ preset: "easy", alertTone: true, hintDelayS: 4, seed: 3, cueMode }), whole = e.items("near").filter((i) => i.kind === "whole"), real: string[] = [];
    e.start(0);
    for (let i = 1, n = 0; i < 600; i++) { const f = e.tick(i / 10, 0); if (f.cue === "hint1") real.push(f.cueCentre ? "The bell, from straight ahead" : from); if (i % 100 === 55) e.pinch(i / 10, whole[n++].id, 0); }
    e.finish(60);
    const s = e.report(ago(1), "s_middle"), t = searchTime(s), said = t.moments.filter((m) => m.kind === "hint").map((m) => momentWords(m, s));
    expect(said).toEqual(real);
    expect(said.filter((w) => w.includes("ahead"))).toHaveLength(s.cues.centreTones!);
    expect(new Set(said).size).toBe(2);
  });
  it("tells pressing the same broken one again apart from going back to one that was found", () => {
    // Two broken ones pressed twice each, as if they ought to light, and one found that was touched again. Five days of it.
    const one = (days: number) => {
      const e = new PurnaEngine({ preset: "easy", seed: 50 + days }), its = e.items("near"), whole = its.filter((i) => i.kind === "whole"), broken = its.filter((i) => i.chip === "L"), order = [whole[0], whole[0], broken[0], broken[1], broken[0], broken[1]];
      e.start(0);
      order.forEach((it, i) => { e.tick(i + 1, 0); e.pinch(i + 1, it.id, 0); });
      e.finish(20);
      return JSON.parse(JSON.stringify(e.report(ago(days), `s_again${days}`))) as SessionJson;
    };
    const five = [1, 2, 3, 4, 5].map(one), s = five[0], steps = searchTime(s).moments.map((m) => momentWords(m, s).replace(/ \(.*/, ""));
    expect(steps).toEqual(["Found number 1", "Went back to one already found", "Touched one broken on its left", "Touched one broken on its left", "Pressed the same broken one again", "Pressed the same broken one again"]);
    expect(findings(five).map((f) => f.id)).not.toContain("back");
    // A round kept before the two were counted apart reads the same.
    for (const x of [s, { ...s, near: { ...s.near, revisits: 3 } }]) {
      expect(roundLines(x, "en").slice(1, 3).map((l) => l.value)).toEqual(["2 with the gap on the left, pressed again twice", "Too short to say"]);
      expect(roundLines({ ...x, near: { ...x.near, bestR: 0.8 } }, "en")[2].value).toBe("Went back to 1 already found");
      expect(therapistRows(x).filter(([k]) => /Revisits|again/.test(k))).toEqual([["Revisits", "1"], ["Broken ones pressed again", "2"]]);
      for (const [l, words] of [["es", "2 con el hueco a la izquierda, y las volvió a tocar dos veces"], ["fr", "2 avec un morceau en moins à gauche, touchés de nouveau deux fois"], ["pt", "2 com o pedaço faltando à esquerda, e tocou de novo duas vezes"], ["hi", "2 बाईं तरफ़ से टूटे, और दो बार दोबारा छुआ"], ["gu", "2 ડાબી બાજુથી તૂટેલાં, અને બે વાર ફરી અડ્યા"]] as const) {
        expect(roundLines(x, l)[1].value).toBe(words);
        expect(measuresIn(x, l)[1].value, l).toContain(words.split(", ")[1]);
      }
    }
  });
  it("puts each moment in words", () => {
    const s = clinic.people[2].sessions[0], words = searchTime(s).moments.map((m) => momentWords(m, s));
    expect(words[0]).toMatch(/^Found number 1 \((left|right), (far|near) side\)$/);
    expect(words.join("\n")).toMatch(/Touched one broken on its left \(/);
    const rosa = clinic.people[1].sessions[0];
    expect(searchTime(rosa).moments.filter((m) => m.kind === "hint").map((m) => momentWords(m, rosa))[0]).toBe("The light, from the right");
  });
});
