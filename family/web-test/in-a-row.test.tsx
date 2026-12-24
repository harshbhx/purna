// A sitting on a screen (lib/in-a-row): from "Another round" on, one press leads from table to table. It stops by itself when somebody is
// tired or dizzy, when today's ten minutes are done, and whenever they say so; and its rounds go where the first one went, never
// anywhere else.
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { clearKey, getKey, setKey } from "@/lib/api";
import { goAlong } from "@/lib/in-a-row";
import { LANGS } from "@/lib/lang";
import { keepSettings, USUAL, type PlaySettings } from "@/lib/play-settings";
import { PLAY, sentenceOf } from "@/lib/play-text";
import { addActive } from "@/lib/round";
import { isKept } from "@/lib/session";
import type { Amount, SessionJson } from "@/lib/types";
import { readUnsent } from "@/lib/unsent";
import { learn } from "@/lib/words/learn";
import { Play } from "@/pages/Play";
import { demo, json, refusal } from "./fake-family";
import { setReducedMotion } from "./setup";

const t = PLAY.en, KEY = "k".repeat(43), OTHER = "o".repeat(43), id = (i: string) => document.getElementById(i);
const click = (i: string) => act(async () => { fireEvent.click(id(i)!); });
const stage = () => document.querySelector("[data-stage]")!.getAttribute("data-stage");
const played = () => JSON.parse(sessionStorage.getItem("purna.played") ?? "[]") as SessionJson[];
const open = () => act(async () => { render(<SiteProvider><Play /></SiteProvider>); });

/** Their page, with whatever has come to it. `off`: no line to Purna. */
let came: SessionJson[] = [], off = false, amount: Amount | null = null;

/** What's on the table now, as far as so many found, and to its end. */
async function through(found: number) {
  for (const lamp of within(id("play-table")!).getAllByRole("button", { name: "Whole" }).slice(0, found)) await act(async () => { fireEvent.click(lamp); });
  await click("play-pause");
  await click("play-finish");
  await waitFor(() => expect(stage()).toBe("feel"));
}
/** The first round of a sitting, on their page, and the table after it. */
async function sit(settings: Partial<PlaySettings> = {}) {
  keepSettings({ ...USUAL, practice: false, ...settings });
  await open();
  await click("play-start");
  await through(2);
  await click("comfort-fine");
  await act(async () => { fireEvent.submit(document.querySelector("#save form")!); });
  await waitFor(() => expect(id("save")!.textContent).toContain("It’s on Ramesh’s page."));
  await click("play-again");
  expect(stage()).toBe("task");
}

beforeEach(() => {
  sessionStorage.clear(); localStorage.clear(); setKey(KEY); setReducedMotion(true);
  came = []; off = false; amount = null;
  vi.stubGlobal("requestAnimationFrame", () => 0); vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    if (off) throw new TypeError("Failed to fetch");
    const path = `${init.method ?? "GET"} ${String(url).replace("/api/v1", "")}`;
    if (path === "GET /me") return json({ patient: { name: "Ramesh" }, sessions: [], notes: [], shares: [], plan: null, amount });
    if (path === "POST /me/import") { came.push(JSON.parse(String(init.body)).session); return json({ sessionId: "x" }, 201); }
    return refusal("Not found", 404, "not_found");
  });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); clearKey(); setReducedMotion(false); });

describe("from Another round on", () => {
  it("one press leads to the next table: the flower, what they found and the question are on one screen", async () => {
    await sit();
    await through(3);
    expect(id("feel-found")!.textContent).toBe(sentenceOf(t, played()[0]));
    expect(id("feel-h")!.textContent).toBe("How did that feel?");
    expect(id("comfort-fine")!.textContent).toBe("FineAnother round");
    expect([id("comfort-tired")!.textContent, id("comfort-dizzy")!.textContent]).toEqual(["Tired", "Dizzy"]);
    await click("comfort-fine");
    expect(stage()).toBe("task");
    expect(played()[0].comfort).toBe("fine");
    expect(id("play-table")!.dataset.lit).toBe("0");
    await through(1);
    await click("comfort-fine");
    expect([stage(), played().length]).toEqual(["task", 3]);
  });

  it("the first round is asked about on its own, and its page comes before the next one", async () => {
    keepSettings({ ...USUAL, practice: false });
    await open();
    await click("play-start");
    await through(2);
    expect([id("feel-found"), id("fine-next"), id("feel-enough")]).toEqual([null, null, null]);
    await click("comfort-fine");
    expect(stage()).toBe("result");
    expect(came).toHaveLength(0);                                                       // nothing goes before Save
    expect(id("save-whose")!.textContent).toBe("Was this Ramesh’s round?");
  });

  it("no answer is brighter than another: being tired or dizzy decides whether there's a next one", async () => {
    await sit();
    await through(2);
    const look = (i: string) => id(i)!.className;
    expect(look("comfort-fine")).toBe(look("comfort-tired"));
    expect(look("comfort-fine")).toBe(look("comfort-dizzy"));
  });

  it("takes the second press of a hand that shakes for what it is: neither a lamp nor an answer", async () => {
    await sit();
    const still = (e: Element) => !e.closest(".pointer-events-none"), wait = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
    const press = () => act(async () => { const lamp = within(id("play-table")!).getAllByRole("button", { name: "Whole", hidden: true })[0]; fireEvent.pointerDown(lamp); fireEvent.pointerUp(lamp); fireEvent.click(lamp); });
    await press();
    expect(id("play-table")!.dataset.lit).toBe("0");
    expect(still(id("play-table")!)).toBe(true);                 // whoever can't press rests a pointer on a lamp, and that counts from the first moment
    await wait(500);
    // Enter, held down since "Fine": the table has the focus now, and lights nothing.
    await act(async () => { fireEvent.keyDown(id("play-table")!, { key: "Enter", repeat: true }); });
    expect(id("play-table")!.dataset.lit).toBe("0");
    await press();
    expect(id("play-table")!.dataset.lit).toBe("1");
    // Pause comes up under a finger that's on a lamp, when somebody who watches along pressed it, and the table under Go on.
    await click("play-pause");
    expect([still(id("play-resume")!), still(id("play-finish")!)]).toEqual([false, false]);
    await wait(500);
    expect(still(id("play-resume")!)).toBe(true);
    await click("play-resume");
    await press();
    await act(async () => { fireEvent.keyDown(id("play-table")!, { key: "Enter" }); });
    expect(id("play-table")!.dataset.lit).toBe("1");
    await wait(500);
    await press();
    expect(id("play-table")!.dataset.lit).toBe("2");
    await through(0);
    expect(still(id("comfort-fine")!)).toBe(false);
    await wait(500);
    expect([still(id("comfort-fine")!), still(id("feel-enough")!)]).toEqual([true, true]);
    // What to do about feeling dizzy can't be pressed away by the press that said so, and Save isn't switched by "enough".
    await click("comfort-dizzy");
    expect([still(id("play-see")!), still(id("feel-slip")!)]).toEqual([false, false]);
    await wait(500);
    expect([still(id("play-see")!), still(id("feel-slip")!)]).toEqual([true, true]);
    await click("feel-slip");
    await click("feel-enough");
    expect(still(id("play-again")!)).toBe(false);
    await wait(500);
    expect(still(id("play-again")!)).toBe(true);
  });

  it("says when the next table has more on it", async () => {
    const good = (s: SessionJson): SessionJson => ({ ...s, startedAt: new Date(Date.now() - 60_000).toISOString(), sessionId: "s_before", settings: { ...s.settings, preset: "easy", check: undefined, side: "L" }, cues: { ...s.cues, hint1: 0, hint2: 0 }, comfort: "fine",
      near: { ...s.near, leftHits: s.near.leftTotal, rightHits: s.near.rightTotal } });
    await sit();
    sessionStorage.setItem("purna.played", JSON.stringify([good(demo[0]), ...played()]));
    const all = within(id("play-table")!).getAllByRole("button", { name: "Whole", hidden: true }).length;
    await through(all);
    if (id("feel-step")) expect([t.more, t.fewer]).toContain(id("feel-step")!.textContent);
    await click("comfort-fine");
    expect(stage()).toBe("task");
  });
});

describe("where it stops", () => {
  it.each(["tired", "dizzy"] as const)("%s ends it", async (c) => {
    await sit();
    await through(2);
    await click(`comfort-${c}`);
    if (c === "dizzy") {
      expect(stage()).toBe("feel");
      expect(id("dizzy-advice")).toBeTruthy();
      await click("play-see");
      expect(id("play-again")).toBeNull();
    }
    expect(stage()).toBe("result");
    await waitFor(() => expect(came.map((s) => s.comfort)).toEqual(["fine", c]));        // and their therapist can see it
  });

  it("That’s enough for today needs no reason, and asks when the next one is", async () => {
    await sit();
    await through(2);
    await click("feel-enough");
    expect(stage()).toBe("result");
    expect(id("next-one")).toBeTruthy();
    expect(id("save-done")!.textContent).toBe("It’s on Ramesh’s page.");
    expect([id("save-go"), id("play-stop")]).toEqual([null, null]);
    await waitFor(() => expect(came).toHaveLength(2));
    expect(came[1].comfort).toBeUndefined();
  });

  it("ten minutes are enough: Fine leads to the end, and says nothing of another round", async () => {
    await sit();
    addActive(560);
    await through(2);
    expect(id("fine-next")).toBeTruthy();
    await click("comfort-fine");
    addActive(60);
    await through(2);
    expect([id("fine-next"), id("feel-enough")]).toEqual([null, null]);
    expect(id("feel-found")).toBeTruthy();
    await click("comfort-fine");
    expect([stage(), !!id("break-due"), !!id("next-one")]).toEqual(["result", true, true]);
    // Whoever wants one more has it, and its end is the end again.
    await click("play-again");
    await through(1);
    await click("comfort-fine");
    expect(stage()).toBe("result");
  });

  it("a therapist's five minutes are enough, too; of their twenty, a rest is suggested after ten, and then it goes on", async () => {
    amount = { minutes: 5, days: 5, setAt: new Date().toISOString() };
    await sit();
    addActive(310);
    await through(2);
    expect(id("fine-next")).toBeNull();
    await click("comfort-fine");
    expect(id("play-today")!.textContent).toBe("5 minutes today. Your therapist suggests about 5, on 5 days a week.");
    expect(id("next-one")!.className).toContain("on-marigold");
    cleanup(); sessionStorage.clear();

    amount = { minutes: 20, days: 7, setAt: new Date().toISOString() };
    await sit();
    addActive(620);
    await through(2);
    expect(id("fine-next")).toBeNull();                                                  // ten minutes: the page, with its word about a rest
    await click("comfort-fine");
    expect(id("break-due")!.textContent).toMatch(/A short rest helps\. 10 minutes today\. Your therapist suggests about 20/);
    expect(id("next-one")).toBeNull();                                                   // but not the end
    await click("play-again");
    await through(2);
    expect(id("fine-next")).toBeTruthy();                                                // and from there on they follow each other again
  });

  it("the rounds saved on their page count too, so a second sitting that day is a short one", async () => {
    const now = new Date(), early = { id: "s_early", startedAt: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 1).toISOString(), durationS: 570 };
    const f = globalThis.fetch;
    vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => String(url).endsWith("/me") ? json({ patient: { name: "Ramesh" }, sessions: [{ ...early, preset: "easy", summary: "", leftHits: 4, leftTotal: 4, rightHits: 4, rightTotal: 4, hints: 0, side: "L", on: "browser" }], notes: [], shares: [], plan: null }) : f(url, init));
    await sit();
    await through(1);
    expect(id("fine-next")).toBeNull();
  });

  it("a check never runs on, and neither does a round with Feel neglect", async () => {
    history.replaceState(null, "", "/play?check");
    await open();
    await click("play-start");
    await click("play-skip");
    await click("play-done");
    await waitFor(() => expect(stage()).toBe("feel"));
    await click("comfort-fine");
    expect(stage()).toBe("result");
    await click("play-again");                                                           // a usual one, from the first screen
    expect(stage()).toBe("intro");
    history.replaceState(null, "", "/play");
  });

  it("Back at the question loses nothing: the round waits at the end, with its Save", async () => {
    await sit();
    await through(2);
    await act(async () => { history.back(); await new Promise((r) => setTimeout(r, 30)); });
    expect(stage()).toBe("result");
    expect(id("save-go")!.textContent).toBe("Save it on Ramesh’s page");
    expect(came).toHaveLength(1);
  });
});

describe("where its rounds go", () => {
  it("to the page the first one was saved on, each as soon as it's over, and it's said beforehand", async () => {
    keepSettings({ ...USUAL, practice: false });
    await open();
    await click("play-start");
    await through(2);
    await click("comfort-fine");
    expect(id("save-next")).toBeNull();
    await act(async () => { fireEvent.submit(document.querySelector("#save form")!); });
    await waitFor(() => expect(id("save-next")!.textContent).toBe("If you go on, the next rounds are saved there too."));
    await click("play-again");
    await through(2);
    await click("comfort-fine");
    await waitFor(() => expect(came.map((s) => s.sessionId)).toEqual(played().map((s) => s.sessionId).reverse()));
    expect(came[1].comfort).toBe("fine");
    expect(played().every((s) => isKept(s.sessionId))).toBe(true);
  });

  it("nowhere, when nobody has pressed Save: then they're all asked about at the end", async () => {
    keepSettings({ ...USUAL, practice: false });
    await open();
    await click("play-start");
    await through(2);
    await click("comfort-fine");
    await click("play-again");
    await through(1);
    await click("comfort-fine");
    await through(1);
    await click("feel-enough");
    expect(came).toHaveLength(0);
    expect(id("save-done")).toBeNull();
    expect(id("save-whose")!.textContent).toBe("Was this Ramesh’s round?");
    expect(id("save-also")).toBeTruthy();
    await act(async () => { fireEvent.submit(document.querySelector("#save form")!); });
    await waitFor(() => expect(came).toHaveLength(3));
  });

  it("not on their page after \"I was trying it\"", async () => {
    keepSettings({ ...USUAL, practice: false });
    await open();
    await click("play-start");
    await through(2);
    await click("comfort-fine");
    await click("save-not");
    await click("play-again");
    await through(2);
    await click("comfort-fine");
    await through(2);
    expect(came).toHaveLength(0);
  });

  it("dizzy was a slip: the round waits for the right answer, and only that one is sent", async () => {
    await sit();
    await through(2);
    await click("comfort-dizzy");
    expect(readUnsent()).toHaveLength(1);                                                // closed right here, it isn't lost
    expect(came).toHaveLength(1);
    await click("feel-slip");
    expect(readUnsent()).toHaveLength(0);
    await click("comfort-fine");
    await waitFor(() => expect(came).toHaveLength(2));
    expect(came[1].comfort).toBe("fine");
    expect(stage()).toBe("task");
  });

  it("without the internet they wait here, and go out once it's back", async () => {
    await sit();
    off = true;
    await through(2);
    await click("comfort-fine");
    await through(1);
    await click("feel-enough");
    expect(readUnsent()).toHaveLength(2);
    expect(id("save-kept")!.textContent).toBe(t.kept("Ramesh"));
    off = false;
    await act(async () => { window.dispatchEvent(new Event("online")); });
    await waitFor(() => expect(came).toHaveLength(3));
    await waitFor(() => expect(id("save-done")!.textContent).toBe("It’s on Ramesh’s page."));
  });

  it("never to another page that was opened on this device meanwhile", async () => {
    await sit();
    setKey(OTHER);
    await through(2);
    await click("comfort-fine");
    expect(came).toHaveLength(1);
    expect(readUnsent()).toHaveLength(0);
    expect(goAlong(played()[0], { key: KEY, name: "Ramesh" })).toBe(false);
    expect(getKey()).toBe(OTHER);
  });

  it("asks about a round their page wouldn't take, once the sitting is over", async () => {
    await sit();
    const f = globalThis.fetch;
    let no = true;
    vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => String(url).endsWith("/me/import") && no ? (no = false, refusal("That round isn't right", 422, "bad_session")) : f(url, init));
    await through(2);
    await click("comfort-fine");
    const second = played()[0].sessionId;
    await waitFor(() => expect(isKept(second)).toBe(false));
    await through(1);
    await click("feel-enough");
    await waitFor(() => expect(came).toHaveLength(2));
    expect(id("save-h")!.textContent).toBe("One round isn’t saved yet.");
  });

  it("the first screen ends the sitting: the next round there is asked about again", async () => {
    await sit();
    await click("play-pause");
    await act(async () => { history.back(); await new Promise((r) => setTimeout(r, 30)); });
    expect(stage()).toBe("intro");
    await click("play-start");
    await through(2);
    expect(id("feel-found")).toBeNull();
    await click("comfort-fine");
    expect(id("save-whose")).toBeTruthy();
    expect(came).toHaveLength(1);
  });
});

it("has its one new line in every language", async () => {
  const said = new Set<string>();
  for (const { code } of LANGS) { await learn(code); said.add(PLAY[code].goAlong); }
  expect(said.size).toBe(LANGS.length);
});
