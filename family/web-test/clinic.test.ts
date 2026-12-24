// The therapist's own list of people (lib/clinic.ts) and the timing of a search (lib/search-time.ts).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { daysBetween, exampleToday, keyIn, mark, missingMore, missingOther, readPeople, remember, savePeople, signalOf, type ExampleClinic, type Person } from "@/lib/clinic";
import { momentWords, searchTime } from "@/lib/search-time";
import type { SessionJson } from "@/lib/types";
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
    expect(keyIn("PETAL-7K3P")).toBeNull();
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
    expect(say([fresh({}, 6)])).toBe("No round for 6 days");
    expect(say([fresh({}, 4)])).toBe("Found 5 of 6 on the left last time");
    expect(say([fresh()], { expiresAt: soon(2) })).toBe("Link stops in 2 days");
    expect(say([fresh()], { expiresAt: soon(1) })).toBe("Link stops tomorrow");
    expect(say([fresh()], { expiresAt: soon(0) })).toBe("Link stops today");
    expect(say([fresh()], { seen: "something else" })).toBe("New round since you last looked");
    expect(say([fresh()], { seen: mark(demo[1].sessionId) })).toBe("Found 5 of 6 on the left last time");
    expect(say([fresh({ comfort: "tired" }), fresh({ comfort: "tired" }, 2)])).toBe("Felt tired the last two times");
    expect(say([{ ...demo[0], startedAt: ago(1) }])).toBe("Found everything last time");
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
      expect(signals).toEqual(["Found 5 of 6 on the left last time", "Felt dizzy last time", "No round for 6 days", "Link stops in 2 days"]);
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
  it("puts each moment in words", () => {
    const s = clinic.people[2].sessions[0], words = searchTime(s).moments.map((m) => momentWords(m, s));
    expect(words[0]).toMatch(/^Found number 1 \((left|right), (far|near) side\)$/);
    expect(words.join("\n")).toMatch(/Touched one broken on its left \(/);
    const rosa = clinic.people[1].sessions[0];
    expect(searchTime(rosa).moments.filter((m) => m.kind === "hint").map((m) => momentWords(m, rosa))[0]).toBe("The light, from the right");
  });
});
