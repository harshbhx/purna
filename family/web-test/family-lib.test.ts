// What the family's page works out for itself, without a screen: the week, change over time, places in the address, the
// reminder, the diary, and the example family.
import { describe, expect, it } from "vitest";
import { makeReminder, nextTime } from "@/lib/calendar";
import { checksOf, formOf, practiceOf } from "@/lib/checks";
import { loadExample } from "@/lib/example";
import { changeOf, dateOf, dayKey, daysFrom, noticedLately, weekOf } from "@/lib/family";
import { placeHash, readPlace } from "@/lib/family-place";
import { flowerOf, flowerOfCard, type Petal } from "@/lib/flower";
import { diary, everything, fileName, type DiaryWords } from "@/lib/my-data";
import { tapOn, withTaps } from "@/lib/noticed";
import { answer, toCard } from "@/lib/session";
import { NOTICED, type SessionCard, type SessionJson } from "@/lib/types";
import { petalsOf } from "../src/lib/petals";
import { NOTICED as SERVER_NOTICED } from "../src/lib/validate";
import demoJson from "../web/public/demo/sessions.json";

const demo = (demoJson as unknown as SessionJson[]).slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));
const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min);
const iso = (...a: Parameters<typeof at>) => at(...a).toISOString();

describe("This week", () => {
  const wednesday = at(2026, 12, 23, 9);
  it("runs Monday to Sunday, in the family's own days", () => {
    const w = weekOf([iso(2026, 12, 21, 0, 5), iso(2026, 12, 21, 23, 55), iso(2026, 12, 23, 8), iso(2026, 12, 20, 23, 59)], wednesday);
    expect(w.days.map((d) => d.key)).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
    expect(w.days.map((d) => +d.lit)).toEqual([1, 0, 1, 0, 0, 0, 0]);   // two rounds on Monday are one day
    expect(w.days.map((d) => +d.today)).toEqual([0, 0, 1, 0, 0, 0, 0]);
    expect(w.days.map((d) => +d.ahead)).toEqual([0, 0, 0, 1, 1, 1, 1]);
    expect(w).toMatchObject({ count: 2, before: 1 });
  });
  it("starts on the Monday just gone when today is Sunday, and today when it's Monday", () => {
    expect(weekOf([], at(2026, 12, 27, 23)).days[0].key).toBe("2026-12-21");
    expect(weekOf([], at(2026, 12, 28, 1)).days[0].key).toBe("2026-12-28");
  });
  it("counts seven days through a clock change and a new year", () => {
    for (const d of [at(2026, 3, 29), at(2026, 10, 25), at(2026, 11, 1), at(2027, 1, 1)]) expect(new Set(weekOf([], d).days.map((x) => x.key)).size).toBe(7);
    expect(dayKey(daysFrom(at(2026, 12, 31), 1))).toBe("2027-01-01");
    expect(dayKey(dateOf("2026-02-28"))).toBe("2026-02-28");
  });
});

describe("Is the side they miss changing?", () => {
  const card = (left: number, over: Partial<SessionCard> = {}): SessionCard => ({ ...toCard(demo[0]), leftHits: left, leftTotal: 6, rightHits: 6, rightTotal: 6, side: "L", ...over });
  const oldestFirst = (...left: number[]) => left.map((l) => card(l)).reverse();

  it("says nothing before four rounds", () => {
    expect(changeOf(oldestFirst(1, 2, 3))).toBeNull();
    expect(changeOf(oldestFirst(1, 2, 3, 4))).not.toBeNull();
  });
  it("only calls it a change when it's bigger than their usual ups and downs", () => {
    expect(changeOf(oldestFirst(1, 1, 2, 2, 5, 5, 6, 6))).toMatchObject({ is: "more", side: "L", k: 3 });
    expect(changeOf(oldestFirst(6, 6, 5, 5, 2, 2, 1, 1))).toMatchObject({ is: "less" });
    expect(changeOf(oldestFirst(2, 5, 2, 5, 2, 5))).toMatchObject({ is: "same" });
    expect(changeOf(oldestFirst(6, 6, 6, 6))).toMatchObject({ is: "all" });
  });
  it("follows the right side for someone who misses the right, and notices when the levels differ", () => {
    const right = [1, 1, 2, 5, 6, 6].map((r) => card(6, { rightHits: r, side: "R" })).reverse();
    expect(changeOf(right)).toMatchObject({ is: "more", side: "R", mixed: false });
    expect(changeOf([card(5, { preset: "hard" }), ...right.slice(1)])!.mixed).toBe(true);
  });
  it("agrees with what the therapist's page says about the same rounds", () => {
    const words = { all: /^Finding everything/, same: /^No clear change/, more: /^Finding more/, less: /^Finding less/ };
    for (let n = 4; n <= demo.length; n++) for (const list of [demo.slice(0, n), demo.slice(-n), demo.slice(-n).reverse()]) {
      const c = changeOf(list.map(toCard))!;
      expect(answer(list, "Papa").line).toMatch(words[c.is]);
      if (c.is === "more" || c.is === "less") expect(answer(list, "Papa").line).toContain(`${Math.round(c.from * 100)}%`);
    }
  });
});

describe("A round's flower in a list", () => {
  it("is the same flower as the round's own, petal by petal", () => {
    for (const s of demo) {
      const c = toCard(s), pick = (p: Petal) => [p.angle, p.side, p.found];
      expect(flowerOfCard(c).map(pick)).toEqual(flowerOf(s).map(pick));
    }
  });
  it("falls back to the counts when the server has none, or it doesn't fit", () => {
    const c = toCard(demo[demo.length - 1]);
    for (const petals of [undefined, null, "", "/", "1/1", "abc/def", "11/111111"]) {
      const f = flowerOfCard({ ...c, petals });
      expect(f.filter((p) => p.side === "L" && p.found)).toHaveLength(c.leftHits);
      expect(f).toHaveLength(c.leftTotal + c.rightTotal);
    }
  });
});

describe("Where you are on the page", () => {
  it("reads and writes every place, for a family and for the example", () => {
    for (const demo of [false, true]) for (const tab of ["today", "rounds", "therapist", "family"] as const) {
      const place = { demo, tab, round: null };
      expect(readPlace(placeHash(place))).toEqual(place);
    }
    expect(placeHash({ demo: true, tab: "today" })).toBe("#example");             // the address people already have
    expect(readPlace("#example/rounds/s_abc123")).toEqual({ demo: true, tab: "rounds", round: "s_abc123" });
    expect(readPlace("#rounds/s_abc123")).toEqual({ demo: false, tab: "rounds", round: "s_abc123" });
  });
  it("falls back to Today for anything else", () => {
    for (const h of ["", "#", "#main", "#nowhere/else", "#today/s_abc123"]) expect(readPlace(h)).toEqual({ demo: false, tab: "today", round: null });
    expect(readPlace("#rounds/<script>").round).toBeNull();
  });
});

describe("What they noticed", () => {
  it("knows the same things as the server, in the same order", () => { expect([...NOTICED]).toEqual([...SERVER_NOTICED]); });
  it("a tap switches one thing on, another tap switches it off", () => {
    const on = tapOn([], {}, "plate");
    expect(withTaps([], on)).toEqual(["plate"]);
    expect(withTaps([], tapOn([], on, "plate"))).toEqual([]);
    expect(withTaps(["pills"], tapOn(["pills"], {}, "plate"))).toEqual(["plate", "pills"]);
    expect(withTaps(["pills"], tapOn(["pills"], {}, "pills"))).toEqual([]);
  });
  it("“nothing today” clears the rest, and goes as soon as there's something", () => {
    const none = tapOn(["plate", "pills"], { bumped: true }, "none");
    expect(withTaps(["plate", "pills"], none)).toEqual(["none"]);
    expect(withTaps(["none"], tapOn(["none"], {}, "reading"))).toEqual(["reading"]);
    expect(withTaps(["none"], tapOn(["none"], {}, "none"))).toEqual([]);
  });
  it("keeps what someone else added to the same day in the meantime", () => {
    const taps = tapOn([], {}, "plate");                    // tapped offline, when the day was empty
    expect(withTaps(["pills"], taps)).toEqual(["plate", "pills"]);
  });
  it("counts days, not taps, over the last two weeks", () => {
    const now = at(2026, 12, 23);
    expect(noticedLately([{ day: "2026-12-23", kinds: ["plate"] }, { day: "2026-12-22", kinds: ["none"] }, { day: "2026-12-10", kinds: ["pills", "plate"] }, { day: "2026-12-09", kinds: ["bumped"] }], 14, now))
      .toEqual([{ kind: "plate", days: 2 }, { kind: "pills", days: 1 }]);
  });
});

describe("The reminder", () => {
  const wednesday = at(2026, 12, 23, 17, 30);
  it("starts at the next chosen time, today if it's still to come", () => {
    expect(nextTime([2], 18, 0, wednesday)).toEqual(at(2026, 12, 23, 18));
    expect(nextTime([2], 17, 0, wednesday)).toEqual(at(2026, 12, 30, 17));   // this Wednesday's has gone
    expect(nextTime([0, 4], 9, 0, wednesday)).toEqual(at(2026, 12, 25, 9));
  });
  it("is a calendar file any phone can open: weekly, at local time, linking to a round", () => {
    const ics = makeReminder({ days: [4, 0, 2], time: "18:05", url: "https://purna.byharsh.cv/play", title: "A round with Purna", body: "A few minutes, side by side; when they’re rested", now: wednesday });
    const lines = ics.split("\r\n");
    expect(lines[0]).toBe("BEGIN:VCALENDAR");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(lines).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR");
    expect(lines).toContain("DTSTART:20261223T180500");                       // no Z and no zone: their own six o'clock
    expect(lines).toContain("URL:https://purna.byharsh.cv/play");
    expect(ics.replace(/\r\n /g, "")).toContain("DESCRIPTION:A few minutes\\, side by side\\; when they’re rested\\nhttps://purna.byharsh.cv/play");
    expect(ics).toContain("BEGIN:VALARM");
    for (const l of lines) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
  });
});

describe("Download everything", () => {
  const words: DiaryWords = { head: ["Date", "Time", "What", "Level", "Left found", "of", "Right found", "of", "Hints", "Felt", "In words"], round: "Round", noticed: "Noticed", note: "Note", kind: (k) => k, level: (p) => p, felt: (c) => c, found: () => "found" };
  it("the spreadsheet has a line for every round, day and note, oldest first, and nothing a spreadsheet would run", async () => {
    const { me } = await loadExample(at(2026, 12, 23));
    me.notes[0].text = "=HYPERLINK(\"http://evil\")";
    const csv = diary(me, me.noticed!, words), rows = csv.slice(1).trimEnd().split("\r\n");
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(rows).toHaveLength(1 + me.sessions.length + me.notes.length + me.noticed!.length);
    expect(csv).toContain(`"'=HYPERLINK(""http://evil"")"`);
    const dates = rows.slice(1).map((r) => r.slice(1, 11));
    expect(dates).toEqual(dates.slice().sort());
  });
  it("the JSON holds every round in full", async () => {
    const { me, sessions } = await loadExample();
    const all = JSON.parse(everything(me, me.noticed!, sessions));
    expect(all.rounds).toHaveLength(9 + 2);                  // nine rounds of practice and two checks
    expect(all.rounds[0].near.items.length).toBeGreaterThan(10);
    expect(all).toMatchObject({ name: "Papa", from: "Purna" });
  });
  it("names the file so any computer can hold it", () => {
    const d = at(2026, 12, 23);
    expect(fileName("Papa", ".csv", d)).toBe("purna-papa-2026-12-23.csv");
    expect(fileName("José / 2", ".json", d)).toBe("purna-jose-2-2026-12-23.json");
    expect(fileName("दादी", ".csv", d)).toMatch(/^purna-.+-2026-12-23\.csv$/);
    expect(fileName("//", ".csv", d)).toBe("purna-2026-12-23.csv");
  });
});

describe("The example family", () => {
  it("always ends today, so the page looks the way it does for a family", async () => {
    for (const now of [at(2026, 12, 23, 15), at(2026, 12, 21, 7, 10), at(2027, 3, 1, 23, 50)]) {
      const { me } = await loadExample(now);
      expect(dayKey(new Date(me.sessions[0].startedAt))).toBe(dayKey(now));
      expect(new Date(me.sessions[0].startedAt) < now).toBe(true);
      expect(weekOf(me.sessions.map((s) => s.startedAt), now).count).toBeGreaterThan(0);
      expect(practiceOf(me.sessions)).toHaveLength(9);
      expect(checksOf(me.sessions).map(formOf)).toEqual(["B", "A"]);
    }
    const midnight = at(2026, 12, 23, 0, 10), { me } = await loadExample(midnight);
    expect(new Date(me.sessions[0].startedAt) < midnight).toBe(true);
  });
  it("only notices known things, once a day, and a good round doesn't mean a clear plate", async () => {
    const { me } = await loadExample();
    expect(new Set(me.noticed!.map((d) => d.day)).size).toBe(me.noticed!.length);
    for (const d of me.noticed!) for (const k of d.kinds) expect(NOTICED).toContain(k);
    expect(me.noticed![0].kinds).toContain("plate");
    expect(me.sessions[0].leftHits).toBe(me.sessions[0].leftTotal);
  });
});
