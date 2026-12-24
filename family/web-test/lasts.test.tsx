// What a therapist sets, and that lasts, on the pages: a choice for every round, what puts it aside, and how much to practise. The
// server's side of it is in test/lasts.test.ts, and the rule itself in tools/test/next.test.ts.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HowMuch, type AmountForm } from "@/components/clinic/how-much";
import { Lately, Reasons } from "@/components/clinic/lately";
import { NextRound, type PlanForm } from "@/components/clinic/next-round";
import { Result } from "@/components/purna/play/result";
import { SiteProvider } from "@/components/site/site";
import { clearKey, setKey } from "@/lib/api";
import { reasonsOf, signalOf } from "@/lib/clinic";
import { starters } from "@/lib/family-note";
import { rememberFollowed } from "@/lib/follow";
import { readHere } from "@/lib/here";
import { everything } from "@/lib/my-data";
import { answer, openCopy, startOwn } from "@/lib/on-device";
import { keepSettings, USUAL } from "@/lib/play-settings";
import { progressNote } from "@/lib/progress-note";
import { forgetPlayed, markSaved, readPlayed, toCard } from "@/lib/session";
import { nextOf } from "@/lib/standing";
import { amountFor } from "@/lib/ten-minutes";
import type { DoctorData, Me, Plan, SessionJson, Standing } from "@/lib/types";
import { Family } from "@/pages/Family";
import { Play } from "@/pages/Play";
import { demo, fakeServer, KEY, meOf, opened, roundsUntil } from "./fake-family";
import { setReducedMotion } from "./setup";

const ago = (ms: number) => new Date(Date.now() - ms).toISOString(), MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const id = (x: string) => document.getElementById(x), text = (x: string) => id(x)?.textContent ?? null, click = (x: string) => act(async () => { fireEvent.click(id(x)!); });
const every = (more: Partial<Standing> = {}): Standing => ({ preset: "hard", hintDelayS: 10, side: "R", cueMode: "light", adaptiveDelay: true, bellVolume: "normal", feedback: "replay", check: false, stands: true, setAt: ago(2 * DAY), ...more });
const once = (more: Partial<Plan> = {}): Plan => ({ preset: "easy", hintDelayS: 4, side: "L", cueMode: "both", adaptiveDelay: true, bellVolume: "normal", feedback: "replay", check: false, setAt: ago(DAY), ...more });
const round = (n: number, more: Partial<SessionJson> = {}): SessionJson => ({ ...demo[0], sessionId: `s_lasts_${n}`, startedAt: ago((n + 1) * HOUR), comfort: "fine", ...more });

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); setReducedMotion(true); history.replaceState(null, "", "/"); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); clearKey(); setReducedMotion(false); });

describe("a round at home", () => {
  /** /play on a device with a family's page, which answers this. As after a reload, when it's called again. */
  const open = async (me: Partial<Me>) => {
    cleanup();
    setKey(KEY);
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify(meOf([], me)), { status: 200, headers: { "content-type": "application/json" } }));
    keepSettings({ ...USUAL, practice: false });
    await act(async () => { render(<SiteProvider><Play /></SiteProvider>); });
  };
  /** From wherever they are: the button, or the next table, which "Fine" has set already. */
  const play = async (feel = "fine", start = "play-start") => {
    if (id(start)) await click(start);
    await click("play-pause");
    await click("play-finish");
    await waitFor(() => expect(id("comfort-card")).toBeTruthy());
    await click(`comfort-${feel}`);
    return readPlayed()[0].settings;
  };
  const HARD = { preset: "hard", hintDelayS: 10, side: "R", cueMode: "light" }, OWN = { preset: "easy", side: "L", cueMode: "both" };

  it("is what the therapist chose, round after round, once the one they chose for the next round has been played", async () => {
    await open({ plan: once(), standing: every() });
    expect(text("play-chosen")).toContain("Your therapist chose this round: Easy, with a hint after 4 seconds.");
    expect(await play()).toMatchObject({ preset: "easy", hintDelayS: 4, side: "L" });
    expect(await play("fine", "play-again")).toMatchObject(HARD);
    expect(await play("fine", "play-again")).toMatchObject(HARD);
    expect(document.body.textContent).not.toMatch(/Next time there are (more|fewer) to find/);      // that would be Purna's rule, and it isn't asked
  });

  it("can be the usual ones for once: the choice is back the next time they come", async () => {
    await open({ plan: every(), standing: every() });
    await click("play-usual");
    expect(id("play-chosen")).toBeNull();
    expect(await play()).toMatchObject(OWN);
    await open({ plan: every(), standing: every() });
    expect(text("play-chosen")).toContain("Your therapist chose this round: Hard, with a hint after 10 seconds.");
  });

  it("goes back to it after a check, also when they'd rather not do the check", async () => {
    await open({ plan: once({ check: true, preset: "dense" }), standing: every() });
    expect(text("play-chosen")).toContain("Your therapist asked for this check.");
    await click("play-usual");
    expect(text("play-chosen")).toContain("Your therapist chose this round: Hard");
    expect(await play()).toMatchObject(HARD);
  });

  it("is Purna's own after a dizzy one: at once, after a reload, and in a new tab when nobody has saved it", async () => {
    const me = { plan: every(), standing: every() };
    await open(me);
    expect(await play("dizzy")).toMatchObject(HARD);
    await open(me);                                                            // the same tab, loaded again
    expect(id("play-chosen")).toBeNull();
    expect(await play()).toMatchObject(OWN);
    sessionStorage.clear();                                                    // closed after "Stop for today", and opened tomorrow
    await open(me);
    expect(id("play-chosen")).toBeNull();
    const anew = every({ setAt: new Date(Date.now() + 1000).toISOString() });
    await open({ plan: anew, standing: anew });                                // the therapist has set it again since
    expect(text("play-chosen")).toContain("Your therapist chose this round: Hard");
  });

  it("isn't put aside by a slip of the finger, by somebody else's try, or on another family's page", async () => {
    const me = { plan: every(), standing: every() };
    await open(me);
    await play("dizzy");
    await click("feel-slip");
    await click("comfort-fine");
    await open(me);
    expect(id("play-chosen")).toBeTruthy();
    await play("dizzy");
    act(() => forgetPlayed([readPlayed()[0].sessionId]));                      // "No, I was trying it"
    await open(me);
    expect(id("play-chosen")).toBeTruthy();
    await play("dizzy");
    expect(readHere().dizzy).toBe(readPlayed()[0].startedAt);
    setKey("X".repeat(43));
    expect(readHere().dizzy).toBeUndefined();
    setKey(KEY);
    markSaved([readPlayed()[0].sessionId]);                                    // on the page now, which knows by itself
    expect(readHere().dizzy).toBeUndefined();
  });

  it("is Purna's own after a warm-up that made them dizzy, and whenever the page says that it's put aside", async () => {
    rememberFollowed({ flickers: 3, hits: 2, misses: 0, s: 40, felt: "dizzy", at: ago(MIN) });
    await open({ plan: every(), standing: every() });
    expect(id("play-chosen")).toBeNull();
    localStorage.clear();
    await open({ plan: null, standing: every({ aside: true, unwell: true }) });
    expect(id("play-chosen")).toBeNull();
    expect(await play()).toMatchObject(OWN);
  });

  it("holds when this device's clock is years behind", async () => {
    const real = Date.now;
    vi.spyOn(Date, "now").mockImplementation(() => real() - 900 * DAY);
    const RealDate = Date;
    vi.stubGlobal("Date", class extends RealDate { constructor(...a: unknown[]) { if (a.length) super(...(a as [number])); else super(real() - 900 * DAY); } });
    const me = { plan: every({ setAt: new RealDate(real() - DAY).toISOString() }), standing: every({ setAt: new RealDate(real() - DAY).toISOString() }) };
    await open(me);
    await play("dizzy");
    await click("play-see");
    await waitFor(() => expect(history.state.purna).toBe(1));
    act(() => history.back());                                                 // to the first screen, in the same sitting
    await waitFor(() => expect(id("play-start")).toBeTruthy());
    expect(id("play-chosen")).toBeNull();
  });

  it("is never harder than Purna's own for a day after a tired one, and says why it isn't what the therapist chose", async () => {
    await open({ plan: every(), standing: every() });
    await click("play-usual");
    await play("tired");                                                       // the usual one, Easy
    await open({ plan: every(), standing: every() });
    expect(text("play-chosen")).toContain("You felt tired or dizzy, so this round is easier than the one your therapist chose.");
    expect(await play()).toMatchObject({ preset: "easy", hintDelayS: 6, side: "R", cueMode: "light" });
    // A day later it's what they chose. (Nothing of this tab is left by then.)
    sessionStorage.clear();
    await open({ plan: every(), standing: every() });
    expect(text("play-chosen")).toContain("Hard, with a hint after 10 seconds");
  });
});

describe("how much, wherever the family reads it", () => {
  const show = (more: object) => render(<Result session={round(0)} comfort="fine" step={null} lang="en" known="Papa" calm onAgain={() => {}} table={null} missed={false} onTried={() => {}} onSee={() => {}} {...more} />);
  const saved = (minutes: number) => Array.from({ length: minutes }, (_, i) => ({ ...toCard(round(0)), id: `m${i}`, startedAt: new Date().toISOString(), durationS: 60 }));
  const amount = (minutes: number, days: number) => amountFor({ amount: { minutes, days, setAt: ago(DAY) } });

  it("is the therapist's in place of Purna's after a round, and all of it is a place to stop", () => {
    show({ saved: saved(3), amount: amount(15, 5), went: "Papa" });
    expect(text("play-today")).toBe("3 minutes today. Your therapist suggests about 15, on 5 days a week.");
    cleanup();
    show({ saved: saved(3), amount: amount(5, 7) });
    expect(id("next-one")).toBeNull();
    cleanup();
    show({ saved: saved(5), amount: amount(5, 7) });
    expect([!!id("next-one"), !!id("break-due")]).toEqual([true, false]);
  });

  it("still suggests a rest after ten minutes when the therapist's amount is longer, with their words beside it", () => {
    show({ saved: saved(12), amount: amount(30, 1) });
    expect(text("break-due")).toBe("You’ve been practising for about ten minutes. A short rest helps. 12 minutes today. Your therapist suggests about 30, on one day a week.");
    cleanup();
    show({ saved: saved(12) });
    expect(text("break-due")).toBe("You’ve been practising for about ten minutes. A short rest helps.");
  });

  it("stands on the first screen of a round and on their page, where resting stays fine and nothing counts what's missing", async () => {
    const rounds = roundsUntil(10), a = { minutes: 15, days: 5, setAt: ago(DAY) };
    setKey(KEY);
    fakeServer(() => meOf(rounds, { amount: a }), rounds);
    await act(async () => { render(<SiteProvider><Play /></SiteProvider>); });
    await waitFor(() => expect(text("play-amount")).toBe("The therapist suggests about 15 minutes, on 5 days a week."));
    cleanup();
    history.replaceState(null, "", "/family");
    render(<SiteProvider><Family /></SiteProvider>);
    await opened();
    expect(text("amount-note")).toBe("The therapist suggests about 15 minutes, on 5 days a week.");
    expect(text("week")).not.toMatch(/few minutes|ten|missed|only|of 5/i);
    cleanup();
    fakeServer(() => meOf(rounds, {}), rounds);
    render(<SiteProvider><Family /></SiteProvider>);
    await opened();
    expect(id("amount-note")).toBeNull();
  });

  it("their page says what was chosen for every round, and why it isn't followed just now", async () => {
    setKey(KEY);
    const rounds = roundsUntil(0), said = async (me: Partial<Me>) => { cleanup(); fakeServer(() => meOf(rounds, me), rounds); render(<SiteProvider><Family /></SiteProvider>); await opened(); return text("plan-note"); };
    history.replaceState(null, "", "/family");
    expect(await said({ plan: every(), standing: every() })).toBe("The therapist’s choice for every round: Hard, a hint after 10 s.");
    expect(await said({ plan: every({ preset: "easy", eased: true }), standing: every({ unwell: true }) })).toBe("A round felt tired or dizzy. So for a day, the rounds are easier than the therapist’s choice.");
    expect(await said({ plan: null, standing: every({ aside: true, unwell: true }) })).toBe("A round felt dizzy, so Purna chooses the next ones, until the therapist has set them again. Let them know about it.");
    expect(await said({ plan: once(), standing: every() })).toBe("The therapist chose your next round: Easy, a hint after 4 s.");
    expect(await said({ plan: null, standing: null })).toBeNull();
  });
});

describe("the therapist's page", () => {
  const rounds = [round(0), round(30), round(60)], f = () => within(id("plan-form")!), press = (name: string) => act(async () => { fireEvent.click(f().getByRole("button", { name })); }), pick = (name: string) => fireEvent.click(f().getByRole("radio", { name }));
  /** The form, keeping what's saved the way the page does. */
  function Form({ sessions = rounds, plan = null as Plan | null, standing = null as Standing | null, saved }: { sessions?: SessionJson[]; plan?: Plan | null; standing?: Standing | null; saved: unknown[] }) {
    const [now, setNow] = useState({ plan, standing }), one = now.plan && !now.plan.stands ? now.plan : null, at = new Date().toISOString();
    return <NextRound sessions={sessions} plan={now.plan} standing={now.standing} example={false} onSave={async (x: PlanForm) => { saved.push(x); setNow(x.stands ? nextOf(one, { ...x, setAt: at }, sessions) : nextOf({ ...x, setAt: at }, now.standing, sessions)); }} onClear={async (stands) => { saved.push({ clear: stands }); setNow(stands ? nextOf(one, null, sessions) : nextOf(null, now.standing, sessions)); }} />;
  }
  const states = () => [text("next-step"), text("next-more"), text("then-step")];

  it("sets one for every round, one before it for the next, and takes either back", async () => {
    const saved: any[] = [];
    render(<Form saved={saved} />);
    await click("plan-open");
    expect((f().getByRole("radio", { name: "Their next round" }) as HTMLInputElement).checked).toBe(true);
    pick("Every round, until I change it");
    expect(text("plan-for")).toMatch(/If a round makes them dizzy, your choice steps aside until you’ve set it again\. For a day after Tired or Dizzy, it’s never harder than what Purna itself would give\./);
    pick("Hard");
    await press("Set every round");
    expect(saved[0]).toMatchObject({ preset: "hard", stands: true, check: false });
    expect((await f().findByRole("status")).textContent).toMatch(/^Saved\. Every round will be Hard, .*, until you change it\.$/);
    expect(states()).toEqual([expect.stringMatching(/^Set by you on .+, for every round: Hard, hint after \d+ s/), expect.stringContaining("It stays until you change it, or the family stops your link."), null]);

    pick("Their next round");
    pick("Easy");
    await press("Set the next round");
    expect(saved[1]).toMatchObject({ preset: "easy", stands: false });
    expect(states()).toEqual([expect.stringMatching(/^Set by you on [^,]+: Easy, /), expect.stringContaining("It’s waiting for their next round."), expect.stringMatching(/^After that, set by you on .+, for every round: Hard, /)]);
    pick("Every round, until I change it");                                    // what's set for every round, not the next one's Easy
    expect((f().getByRole("radio", { name: "Hard" }) as HTMLInputElement).checked).toBe(true);
    await press("Update every round");
    expect((await f().findByRole("status")).textContent).toContain("The one you chose for their next round comes first.");
    pick("Their next round");
    await press("Clear");
    expect(saved[3]).toEqual({ clear: false });
    expect((await f().findByRole("status")).textContent).toBe("Cleared. What you chose for every round comes next.");
    expect(states()[0]).toMatch(/for every round: Hard/);
    await press("Clear");
    expect(saved[4]).toEqual({ clear: true });
    expect(states()[0]).toMatch(/^Purna suggests: /);
  });

  it("never lets a check stand", async () => {
    const saved: any[] = [];
    render(<Form saved={saved} />);
    await click("plan-open");
    pick("Every round, until I change it");
    pick("A check");
    expect(id("plan-for")).toBeNull();
    await press("Set the next round");
    expect(saved[0]).toMatchObject({ check: true, stands: false });
  });

  it("says when it has stepped aside, or is easier for a day, and offers to set it again", async () => {
    const saved: any[] = [], dizzy = [round(0, { comfort: "dizzy" }), ...rounds.slice(1)];
    render(<Form saved={saved} sessions={dizzy} {...nextOf(null, every(), dizzy)} />);
    expect(states()).toEqual(["Purna suggests: Felt dizzy last time. Rest first, then try Easy.", expect.stringMatching(/^You chose Hard, hint after 10 s for every round\. That has stepped aside, because the round on .+ made them dizzy\. It’s back once you’ve set it again\.$/), null]);
    await press("Set it again");
    expect(saved[0]).toMatchObject({ preset: "hard", hintDelayS: 10, side: "R", stands: true });
    expect(states()).toEqual(["Easier for a day: Easy, hint after 6 s.", expect.stringContaining("for a day it’s never harder than what Purna itself would give. Then it’s yours again."), null]);
  });

  it("tells the reason to look what became of it, and counts setting it as an answer", () => {
    const dizzy = [round(0, { comfort: "dizzy" }), ...rounds.slice(1)], d: DoctorData = { patient: { name: "Papa" }, expiresAt: ago(-30 * DAY), sessions: dizzy, notes: [], ...nextOf(null, every(), dizzy) };
    render(<Reasons person={{ id: "a", token: "", name: "Papa", openedAt: "", expiresAt: d.expiresAt }} data={d} onWrite={() => {}} onNext={() => {}} />);
    expect(text("reasons")).toContain("What you chose for every round has stepped aside until you set it again.");
    expect(reasonsOf(dizzy, {}, Date.now(), d)[0]).toMatchObject({ kind: "dizzy", look: true });
    expect(reasonsOf(dizzy, {}, Date.now(), { ...d, ...nextOf(null, every({ setAt: new Date().toISOString() }), dizzy) })[0]).toMatchObject({ kind: "dizzy", look: false, done: "Every round set today" });
  });

  it("keeps reminding them that it's aside, on the list too, when later rounds felt fine or a note was written", () => {
    const fine = [round(0), round(1, { comfort: "dizzy" }), round(30)], d = { notes: [], ...nextOf(null, every(), fine) }, kinds = (x: object) => reasonsOf(fine, {}, Date.now(), { ...d, ...x }).map((r) => [r.kind, r.look]);
    expect(kinds({})).toEqual([["aside", true]]);
    expect(kinds({ notes: [{ id: "n", text: "Rest.", createdAt: new Date().toISOString() }] })).toEqual([["aside", true]]);
    expect(signalOf(fine, {}, Date.now(), d)).toMatchObject({ kind: "aside", text: "Your choice for every round stepped aside", look: true });
    expect(kinds(nextOf(null, every({ setAt: new Date().toISOString() }), fine))).toEqual([]);
    expect(kinds(nextOf(null, null, fine))).toEqual([]);
  });

  it("still says that a check is due while something stands", () => {
    const old = Array.from({ length: 5 }, (_, i) => round(i * 26)), d: DoctorData = { patient: { name: "Papa" }, expiresAt: ago(-30 * DAY), sessions: old, notes: [], ...nextOf(null, every(), old) };
    render(<Lately data={d} onGo={() => {}} />);
    expect(text("lately")).toContain("A check is due");
    expect(text("lately")).toContain("Every round after it: hard, beam only, hint after 10 s");
  });

  it("sets how much, in whole choices, and gives it back", async () => {
    const saved: (AmountForm | null)[] = [];
    function Panel() { const [amount, set] = useState<Me["amount"]>(null); return <HowMuch amount={amount ?? null} example={false} onSave={async (a) => { saved.push(a); set(a && { ...a, setAt: "2026-12-20T10:00:00.000Z" }); }} />; }
    render(<Panel />);
    expect(text("amount-now")).toBe("Purna suggests: about ten minutes, most days.");
    await click("amount-open");
    const form = within(id("amount-form")!);
    fireEvent.click(within(form.getByRole("group", { name: "Minutes a day, about" })).getByRole("radio", { name: "20" }));
    fireEvent.click(within(form.getByRole("group", { name: "Days a week" })).getByRole("radio", { name: "4" }));
    expect(text("amount-sum")).toContain("That’s about 80 minutes a week.");
    await act(async () => { fireEvent.click(form.getByRole("button", { name: "Set the amount" })); });
    expect(text("amount-now")).toMatch(/^Set by you on .+: about 20 minutes, on 4 days a week\.$/);
    expect(text("amount-said")).toBe("Saved. The family reads about 20 minutes, on 4 days a week, on their page and after a round.");
    await click("amount-clear");
    expect(saved).toEqual([{ minutes: 20, days: 4 }, null]);
    expect(text("amount-now")).toBe("Purna suggests: about ten minutes, most days.");
  });

  it("lays what they did beside that amount, and carries both into a note and a record", () => {
    const amount = { minutes: 20, days: 4, setAt: "2026-12-20T10:00:00.000Z" }, d: DoctorData = { patient: { name: "Papa" }, expiresAt: ago(-30 * DAY), sessions: rounds, notes: [], ...nextOf(once(), every(), rounds), amount };
    render(<Lately data={d} onGo={() => {}} />);
    expect(text("lately")).toMatch(/Since .+ you suggest about 20 minutes, on 4 days a week\. No study has compared amounts\./);
    expect(screen.getByRole("img", { name: /beside a line at 20\./ })).toBeTruthy();
    expect(starters("Papa", d).find((s) => s.id === "going")!.text).toContain("Please go on with about 20 minutes, on 4 days a week. Resting days are fine.");
    const note = progressNote({ name: "Papa", sessions: rounds, plan: d.plan!, standing: d.standing, amount, headings: false });
    expect(note).toMatch(/Next round set on .+: Easy level, left side, .+\. Every round set on .+: Hard level, right side, beam only, hint after 10 s, following their pace\. Amount suggested to the family, set on .+: about 20 minutes, on 4 days a week\.$/);
    const aside = [round(0, { comfort: "dizzy" })];
    expect(progressNote({ name: "Papa", sessions: aside, ...nextOf(null, every(), aside), headings: false })).toMatch(/Put aside since a round that felt dizzy, until it’s set again\. Purna suggests: Felt dizzy last time\. Rest first, then try Easy\.$/);
  });
});

describe("a page that's only on this device", () => {
  const me = () => answer("GET", "/me", null) as Me, doctor = () => answer("GET", "/doctor", null) as DoctorData, add = (s: SessionJson) => answer("POST", "/me/import", { session: s });
  const later = (ms: number) => new Date(Date.now() + ms).toISOString(), set = (b: object) => answer("POST", "/doctor/plan", b) as { plan: Plan; standing: Standing };
  const HARD = { preset: "hard", hintDelayS: 10, side: "R" };

  it("keeps by the same rules as the server: one before the other, aside after dizzy, easier for a day after tired", () => {
    startOwn("Nani");
    const { standing } = set({ ...HARD, stands: true });
    expect(standing).toMatchObject({ ...HARD, stands: true });
    set({ preset: "easy", hintDelayS: 4 });
    expect(me().plan).toMatchObject({ preset: "easy" });
    add(round(1, { startedAt: later(1000) }));
    for (let i = 2; i < 5; i++) { expect(me().plan).toMatchObject(HARD); add(round(i, { startedAt: later(i * 1000) })); }
    add(round(5, { startedAt: later(5000), comfort: "tired", settings: { ...demo[0].settings, preset: "easy", hintDelayS: 6 } }));
    expect(me().plan).toMatchObject({ preset: "easy", hintDelayS: 6, side: "R", eased: true });
    add(round(6, { startedAt: later(6000), comfort: "dizzy" }));
    expect([me().plan, doctor().plan, doctor().standing]).toEqual([null, null, expect.objectContaining({ ...HARD, aside: true, unwell: true })]);
    answer("DELETE", "/me/sessions/s_lasts_6", null);
    expect(me().plan).toMatchObject({ side: "R", stands: true });
    expect(() => set({ check: true, side: "R", stands: true })).toThrow();
    expect(answer("DELETE", "/doctor/plan", { stands: true })).toEqual({ plan: null, standing: null });
  });

  it("goes with a copy, as it was set, and comes back with it: also that a dizzy round had put it aside", () => {
    startOwn("Nani");
    set({ ...HARD, stands: true });
    answer("PUT", "/doctor/amount", { minutes: 15, days: 5 });
    expect(() => answer("PUT", "/doctor/amount", { minutes: 45, days: 5 })).toThrow();
    const dizzy = round(1, { startedAt: later(1000), comfort: "dizzy" });
    add(dizzy);
    const copy = everything(answer("GET", "/me/all", null) as Me, [], [dizzy]), was = me();
    expect(JSON.parse(copy)).toMatchObject({ nextRound: null, everyRound: { ...HARD, stands: true }, amount: { minutes: 15, days: 5 } });
    expect(copy).not.toMatch(/"(aside|unwell)"/);
    localStorage.clear();
    openCopy(copy);
    expect([me().plan, me().standing, me().amount]).toEqual([null, was.standing, was.amount]);
    expect(was.standing).toMatchObject({ aside: true });
    answer("DELETE", "/doctor/amount", null);
    expect(me().amount).toBeNull();
    // A copy from before there was any of this.
    const { everyRound: _, amount: _a, ...old } = JSON.parse(copy) as Record<string, unknown>;
    localStorage.clear();
    openCopy(JSON.stringify(old));
    expect([me().standing, me().amount]).toEqual([null, null]);
  });
});
