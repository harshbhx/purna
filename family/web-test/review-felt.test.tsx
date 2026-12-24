// "Nothing may make a round harder on a day somebody felt tired or dizzy." Each of these does, until it's mended.
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { clearKey, setKey } from "@/lib/api";
import { followSide, rememberFollowed, takeFollowed } from "@/lib/follow";
import { getReady } from "@/lib/new-person";
import { keepSettings, nextRound, readSettings, USUAL, withPlan } from "@/lib/play-settings";
import { markSaved, savePlayed } from "@/lib/session";
import type { Me, SessionJson, Standing } from "@/lib/types";
import { standingHere, useFamily } from "@/lib/use-family";
import { useFollowing } from "@/components/purna/follow";
import { Family } from "@/pages/Family";
import { PRESET_CHOICES } from "../../Assets/Scripts/Core/Next";
import { demo, json, KEY, meOf, refusal } from "./fake-family";

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR, ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const every = (more: Partial<Standing> = {}): Standing => ({ preset: "easy", hintDelayS: 4, side: "L", cueMode: "both", adaptiveDelay: true, bellVolume: "normal", feedback: "replay", check: false, follow: false, stands: true, setAt: ago(5 * DAY), ...more });
/** A round in which everything was found without a hint. */
const clean = (n: number, at: number, more: Partial<SessionJson> = {}, set: Partial<SessionJson["settings"]> = {}): SessionJson => {
  const d = demo[0];
  return { ...d, sessionId: `s_review_${n}`, startedAt: ago(at), comfort: "fine", settings: { ...d.settings, preset: "easy", hintDelayS: 4, side: "L", check: undefined, ...set }, cues: { ...d.cues, hint1: 0, hint2: 0 }, near: { ...d.near, leftHits: d.near.leftTotal, rightHits: d.near.rightTotal }, ...more } as SessionJson;
};
const page = (rounds: SessionJson[], standing: Standing | null): Me => meOf(rounds, { standing } as Partial<Me>);
const level = (p: { preset: string }) => PRESET_CHOICES.indexOf(p.preset as (typeof PRESET_CHOICES)[number]);
/** What the next round on this device is, the way /play works it out (round.ts setTable). */
const coming = (me: Me, asked = Date.now()) => { const p = standingHere(me, asked); return p ?? nextRound(withPlan(readSettings(), p).level, [], me.sessions); };

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); setKey(KEY); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); clearKey(); });

// therapists.md: "your choice for every round steps aside, and Purna's own easy round comes instead. A dizzy warm-up counts too."
describe("E. a therapist's Easy steps aside after Dizzy", () => {
  it("and what comes instead isn't harder: the warm-up made them dizzy just now", () => {
    const me = page([clean(1, DAY), clean(2, DAY + HOUR)], every());
    expect(coming(me)).toMatchObject({ preset: "easy", hintDelayS: 4 });                 // as their therapist has set it
    rememberFollowed({ flickers: 3, hits: 2, misses: 0, s: 40, felt: "dizzy", at: ago(MIN) });
    expect(coming(me).preset).toBe("easy");
  });
  it("and it's an easy one, whatever level they were at", () => {
    const me = page([clean(1, DAY, {}, { preset: "hard", hintDelayS: 10 })], every({ preset: "hard", hintDelayS: 10 }));
    rememberFollowed({ flickers: 3, hits: 2, misses: 0, s: 40, felt: "dizzy", at: ago(MIN) });
    expect(coming(me).preset).toBe("easy");
  });
  it("and it isn't harder on the days after either, while nobody has set it again", () => {
    const dizzy = clean(0, 3 * DAY, { comfort: "dizzy" }), since = [clean(1, DAY, {}, { hintDelayS: 6 }), clean(2, DAY + HOUR, {}, { hintDelayS: 6 }), dizzy];
    const next = coming(page(since, every({ aside: true })));
    expect(level(next)).toBeLessThanOrEqual(level(every()));
  });
});

// therapists.md: "For a day after Tired or Dizzy it's never harder than Purna's own round: no bigger table, no longer wait before a hint, and no warm-up."
describe("F. no warm-up for a day after Dizzy", () => {
  it("the choice that brought it has switched it on here too, and that stays on when the choice steps aside", () => {
    keepSettings({ ...USUAL, follow: "L", side: "L" });                                  // what `ended` in follow/index.tsx leaves behind
    const me = page([clean(0, 2 * HOUR, { comfort: "dizzy" })], every({ follow: true, aside: true, unwell: true }));
    const plan = standingHere(me, Date.now());
    expect(followSide(withPlan(readSettings(), plan))).toBeNull();
  });
});

describe("I. Tired, said in the warm-up", () => {
  it("counts for the round right after it", () => {
    const me = page([clean(1, 2 * DAY, {}, { preset: "standard" })], every({ preset: "hard", hintDelayS: 10, follow: true }));
    rememberFollowed({ flickers: 9, hits: 5, misses: 0, s: 90, felt: "tired", at: ago(5_000) });
    expect(level(coming(me))).toBeLessThanOrEqual(level({ preset: "standard" }));
  });
});

// safety.md: "Dizzy shows this advice straight away, and makes the next round an easy one."
describe("J. a level somebody picked in Settings", () => {
  it("the round after a dizzy one is an easy one all the same", () => {
    expect(nextRound("hard", [clean(0, HOUR, { comfort: "dizzy" }, { preset: "hard" })]).preset).toBe("easy");
  });
});

describe("S. Purna's own rule", () => {
  it.each(["dizzy", "tired"] as const)("a round that felt %s doesn't count towards a harder one on the same day", (c) => {
    expect(nextRound("auto", [clean(1, HOUR), clean(2, 2 * HOUR, { comfort: c }, c === "dizzy" ? { hintDelayS: 4 } : {})]).preset).toBe("easy");
  });
});

describe("H. a page that stays open for days", () => {
  it("doesn't forget a dizzy round of its own after nine more, so the choice doesn't come back by itself", async () => {
    // As /play keeps them: nine, and any older one that isn't saved yet.
    const setAt = ago(3 * DAY), said = [page([], every({ preset: "hard", setAt })), page([], every({ preset: "hard", setAt, aside: true }))];
    vi.stubGlobal("fetch", async () => json(said.shift() ?? said[0]));
    const { result } = renderHook(() => useFamily());
    await waitFor(() => expect(result.current.page).toBeTruthy());
    for (let i = 10; i >= 0; i--) { const s = clean(i, 2 * DAY + i * HOUR - (i < 10 ? DAY : 0), { comfort: i === 10 ? "dizzy" : "fine" }); savePlayed(s, false); markSaved([s.sessionId]); }
    const real = Date.now;
    vi.spyOn(Date, "now").mockImplementation(() => real() + HOUR);
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); await new Promise((r) => setTimeout(r, 20)); });
    expect(result.current.next(false)?.preset).not.toBe("hard");
  });

  it("asks again what the therapist has set, when it's looked at the next day", async () => {
    let asks = 0;
    vi.stubGlobal("fetch", async () => { asks++; return json(page([], every({ preset: "hard" }))); });
    const { result } = renderHook(() => useFamily());
    await waitFor(() => expect(result.current.page).toBeTruthy());
    const real = Date.now;
    vi.spyOn(Date, "now").mockImplementation(() => real() + DAY);
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("pageshow")); window.dispatchEvent(new Event("focus")); result.current.take(false); await new Promise((r) => setTimeout(r, 20)); });
    expect(asks).toBe(2);
  });
});

// therapists.md: "The next person starts clean: another side, the rule shown again, and none of the rounds before."
describe("G. what the person before left in the warm-up", () => {
  it("doesn't go onto the next person's page", async () => {
    clearKey();
    getReady({ name: "Papa", side: "L", agreed: true });
    rememberFollowed({ flickers: 5, hits: 1, misses: 3, s: 60, felt: "dizzy", at: ago(MIN) });      // Papa stopped there, and played no round
    getReady({ name: "Mummy", side: "R", agreed: true });
    const { result } = renderHook(() => useFollowing({ set: readSettings(), own: readSettings(), change: () => {}, lang: "en", calm: false, checking: false, dizzy: () => false, drawn: true, begin: () => {}, play: () => {}, say: () => {}, hush: () => {} }));
    act(() => result.current.begins());
    const hers = result.current.into({ ...clean(9, 0), drift: null } as SessionJson);
    expect(hers.drift).toBeNull();
  });
  it("nor puts aside what her therapist chose, on a phone where his page was forgotten and hers was opened", async () => {
    rememberFollowed({ flickers: 5, hits: 1, misses: 3, s: 60, felt: "dizzy", at: ago(MIN) });
    vi.stubGlobal("fetch", async () => refusal("This family link isn't valid any more.", 401, "bad_key"));
    await act(async () => { render(<SiteProvider><Family /></SiteProvider>); });
    fireEvent.click(await screen.findByRole("button", { name: "Forget this page" }));     // signing out and "Delete everything" go the same way
    setKey("M".repeat(43));
    expect(standingHere(page([], every({ preset: "standard" })), Date.now())).toMatchObject({ preset: "standard" });
    expect(takeFollowed()).toBeNull();
  });
});
