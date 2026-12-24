// The page after a round, and where a sitting ends: one yellow thing at a time, whatever came before it. Keeping the flower first; then
// another round, while today has room for one; and at the end when the next one is, with how today was above that. Everything else is
// there, and quiet.
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Result } from "@/components/purna/play/result";
import { clearKey, setKey } from "@/lib/api";
import { PLAY } from "@/lib/play-text";
import { markSaved, toCard } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import demoJson from "../web/public/demo/sessions.json";
import { setReducedMotion } from "./setup";

const t = PLAY.en, demo = (demoJson as unknown as SessionJson[])[0], id = (x: string) => document.getElementById(x), text = (x: string) => id(x)?.textContent;
const click = (x: string) => act(async () => { fireEvent.click(id(x)!); });
const now = new Date(), at = (daysAgo: number, minutesAgo = 0) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, 12, 0 - minutesAgo).toISOString();
let n = 0;
const played = (left: number, right: number, more: Partial<SessionJson> = {}): SessionJson => ({ ...demo, sessionId: `s_${++n}`, startedAt: at(0), durationS: 52, settings: { ...demo.settings, feedback: "replay", check: undefined }, near: { ...demo.near, leftHits: left, leftTotal: 4, rightHits: right, rightTotal: 4, endedBy: "finish" }, ...more }) as SessionJson;
/** What's in this tab, newest first, with the first one on the page. */
function show(rounds: SessionJson[], more: Partial<Parameters<typeof Result>[0]> = {}) {
  sessionStorage.setItem("purna.played", JSON.stringify(rounds));
  return render(<Result session={rounds[0]} comfort="fine" step={null} lang="en" calm onAgain={() => {}} things={<div id="play-things" />} table={null} missed={false} onTried={() => {}} onSee={() => {}} {...more} />);
}
/** Whatever is yellow and can be pressed, or asks something: by its own name. */
const yellow = () => [...document.querySelectorAll("#play-result .on-marigold, #play-result button[class*='bg-marigold '], #play-result a[class*='bg-marigold ']")].map((e) => e.id);

beforeEach(() => { sessionStorage.clear(); localStorage.clear(); clearKey(); setReducedMotion(true); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); setReducedMotion(false); clearKey(); });

describe("the page after a round", () => {
  it("has one yellow thing at a time, and the right one, in everything that can have come before it", () => {
    const kept = (rounds: SessionJson[], more = {}) => { markSaved(rounds.map((r) => r.sessionId)); return show(rounds, more); };
    const ways: [string, () => unknown, string[]][] = [
      ["the very first round", () => show([played(0, 3)]), ["save-open"]],
      ["the third one that nobody saved", () => show([played(4, 4), played(2, 4), played(1, 4)]), ["save-open"]],
      ["tired, and not saved", () => show([played(4, 4)], { comfort: "tired" }), ["save-open"]],
      ["a page they have already", () => { setKey("k".repeat(43)); show([played(4, 4)], { known: "Papa" }); }, ["save"]],
      ["the very first, and kept", () => kept([played(4, 4)], { known: "Papa" }), ["next-one"]],
      ["kept, with room for more today", () => kept([played(4, 4), played(3, 4, { startedAt: at(1) })], { known: "Papa" }), ["play-again"]],
      ["a check, and kept", () => kept([played(4, 4), played(3, 4, { startedAt: at(1) })], { known: "Papa", checkBefore: null }), ["next-one"]],
      ["kept, and tired", () => kept([played(4, 4), played(3, 4)], { went: "Papa", comfort: "tired" }), ["next-one"]],
      ["enough for today, said between two rounds", () => kept([played(4, 4), played(3, 4)], { went: "Papa", done: true }), ["next-one"]],
      ["the last one went to his page, one before it didn't", () => { const rounds = [played(4, 4), played(3, 4)]; markSaved([rounds[0].sessionId]); show(rounds, { went: "Papa", done: true }); }, ["save"]],
      ["nothing found, and stopped", () => show([played(0, 0)]), ["play-again"]],
      ["nothing found, and tired", () => show([played(0, 0)], { comfort: "tired" }), ["next-one"]],
      ["dizzy", () => show([played(4, 4)], { comfort: "dizzy" }), ["save-open"]],
      ["dizzy, and kept already", () => show([played(4, 4)], { comfort: "dizzy", went: "Papa" }), []],
      ["one from before, not saved", () => show([played(4, 4)], { older: true }), ["save"]],
      ["one from before, kept meanwhile", () => kept([played(4, 4)], { older: true, known: "Papa" }), ["play-again"]],
    ];
    for (const [what, open, want] of ways) { open(); expect(yellow(), what).toEqual(want); cleanup(); sessionStorage.clear(); clearKey(); }
  });

  it("leads on after the first round of a day, says how much there has been, and stops at one press", async () => {
    const rounds = [played(4, 4), played(3, 4, { startedAt: at(1) }), played(2, 4, { startedAt: at(2) })];
    markSaved(rounds.map((r) => r.sessionId));
    show(rounds, { known: "Papa" });
    expect(text("play-today")).toBe("1 minute today. Purna suggests about ten, on most days.");
    expect([id("next-one"), id("day-flowers")]).toEqual([null, null]);
    expect(id("play-things")).toBeTruthy();
    expect(text("play-stop")).toBe("That’s enough for today");
    await click("play-stop");
    expect(document.activeElement!.id).toBe("next-h");
    expect([yellow(), id("play-stop"), id("play-things")]).toEqual([["next-one"], null, null]);
    expect(id("play-again")).toBeTruthy();                                         // and it takes nothing away
  });

  it("asks nothing before the button is pressed; then for a name; then, in the same place, when the next one is", async () => {
    vi.stubGlobal("fetch", async (url: string) => new Response(JSON.stringify(String(url).endsWith("/sessions") ? { pairCode: "7K3 P9W" } : { familyKey: "k".repeat(43), patient: { name: "Papa" } }), { status: 201 }));
    show([played(0, 3)]);
    expect([id("save-name"), id("save-goes"), id("next-one"), id("play-today")]).toEqual([null, null, null, null]);
    expect(text("save-open")).toBe("Keep this flower");
    await click("save-open");
    expect(document.activeElement!.id).toBe("save-h");
    expect(text("save-goes")).toMatch(/^It goes to Purna’s server, maybe in another country\. Save it only if whoever played agrees\./);
    fireEvent.change(id("save-name")!, { target: { value: "Papa" } });
    await act(async () => { fireEvent.submit(document.querySelector("#save form")!); });
    await waitFor(() => expect(text("save-done")).toBe("It’s on Papa’s page."));
    expect(document.activeElement!.id).toBe("save-done");                          // the button that was pressed is gone
    expect(within(id("save")!).getByRole("link", { name: "Open the page" }).getAttribute("href")).toBe("/family");
    expect(yellow()).toEqual(["next-one"]);
    expect(text("play-today")).toBe("For a first day, one round is plenty.");
    expect(id("play-again")).toBeTruthy();                                         // and nobody is stopped
  });

  it("looks back on today where a sitting ends: a flower for each of today's rounds, the oldest first, and the minutes in words", () => {
    const [last, before, first] = [played(4, 4), played(2, 4, { startedAt: at(0, 5), durationS: 70 }), played(0, 3, { startedAt: at(0, 9), durationS: 70 })];
    show([last], { went: "Papa", done: true, saved: [last, before, first, played(1, 1, { startedAt: at(1), durationS: 600 })].map(toCard) });
    expect(within(id("day-flowers")!).getAllByRole("img").map((f) => f.getAttribute("aria-label"))).toEqual(["Found 0 of 4 on the left and 3 of 4 on the right.", "Found 2 of 4 on the left and 4 of 4 on the right.", "Found them all, on both sides."]);
    expect(text("play-today")).toBe("3 minutes today. Purna suggests about ten, on most days.");
    expect(text("save-done")).toBe("It’s on Papa’s page.");
    expect([id("save-open"), id("petals-say")]).toEqual([null, null]);             // they've seen what a petal is
  });

  it("says a rest after ten minutes, and to somebody who's tired nothing about ten", () => {
    const long = Array.from({ length: 8 }, (_, i) => played(4, 4, { startedAt: at(0, 2 * i), durationS: 80 }));
    markSaved(long.map((r) => r.sessionId));
    show(long, { went: "Papa" });
    expect(text("break-due")).toBe(t.rest);
    cleanup();
    show(long.slice(0, 3), { went: "Papa", comfort: "tired" });
    expect(text("play-today")).toBe("4 minutes today.");
    cleanup();
    sessionStorage.clear();
    show([played(4, 4)], { comfort: "tired" });                                    // not kept yet: the question is there all the same, and quiet
    expect([!!id("next-one"), !!id("save-open")]).toEqual([true, true]);
  });

  it("offers a dizzy person nothing more today, and says what to do first", () => {
    show([played(4, 4)], { comfort: "dizzy", went: "Papa", step: "more" });
    expect([id("next-one"), id("play-again"), id("play-things"), id("play-today")]).toEqual([null, null, null, null]);
    expect(document.querySelector("#play-result [role=alert]")!.textContent).toBe(t.dizzyB);
  });

  it("says that the next one brings more beside the question about it, once", () => {
    show([played(4, 4)], { went: "Papa", done: true, step: "more" });
    expect(text("next-more")).toBe("Next time there are more to find.");
    expect(document.body.textContent!.split("Next time there are more to find.")).toHaveLength(2);
    cleanup();
    show([played(4, 4)], { step: "more" });
    expect(document.body.textContent!.split("Next time there are more to find.")).toHaveLength(2);
  });
});
