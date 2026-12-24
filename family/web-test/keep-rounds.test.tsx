// No round is lost without a word, and none goes on somebody's page that wasn't theirs (lib/session,
// components/purna/play/save-card.tsx): Save comes before another round, it keeps the ones before it too, after a reload the
// first screen still knows them, and the card asks whose round it was.
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { clearKey, setKey } from "@/lib/api";
import { keepSettings, USUAL } from "@/lib/play-settings";
import { savePlayed, unsaved } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import { Play } from "@/pages/Play";
import { demo, json, refusal } from "./fake-family";
import { setReducedMotion } from "./setup";

const KEY = "k".repeat(43), id = (i: string) => document.getElementById(i);
const click = (i: string) => act(async () => { fireEvent.click(id(i)!); });
const stage = () => document.querySelector("[data-stage]")!.getAttribute("data-stage");
const played = () => JSON.parse(sessionStorage.getItem("purna.played") ?? "[]") as SessionJson[];
const open = () => act(async () => { render(<SiteProvider><Play /></SiteProvider>); });

/** A server that makes a page for anybody, and takes any round. What came is noted: its path, and the round's id. */
function server(given: Partial<Record<string, () => Response>> = {}) {
  const came: [string, string?][] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const path = `${init.method ?? "GET"} ${String(url).replace("/api/v1", "")}`, body = init.body ? JSON.parse(String(init.body)) : {};
    came.push([path, body.session?.sessionId]);
    if (given[path]) return given[path]!();
    if (path === "POST /sessions") return json({ pairCode: "PETAL-7K3P" }, 201);
    if (path === "POST /pair") return json({ familyKey: KEY, patient: { name: body.name } });
    if (path === "GET /me") return json({ patient: { name: "Ramesh" }, sessions: [], notes: [], shares: [], plan: null });
    return path === "POST /me/import" ? json({ sessionId: "x" }, 201) : refusal("Not found", 404, "not_found");
  });
  return came;
}
/** From the first screen or a flower to the next flower, with this many found. After another round that's where the sitting ends. */
async function play(found: number) {
  await click(stage() === "intro" ? "play-start" : "play-again");
  if (id("play-skip")) await click("play-skip");                        // a check shows the rule every time
  for (const lamp of within(id("play-table")!).getAllByRole("button", { name: "Whole" }).slice(0, found)) await act(async () => { fireEvent.click(lamp); });
  if (id("play-done")) await click("play-done"); else { await click("play-pause"); await click("play-finish"); }
  await waitFor(() => expect(stage()).toBe("feel"));
  await click(id("feel-enough") ? "feel-enough" : "comfort-fine");
}
async function save(name = "Ramesh") {
  if (id("save-open")) await click("save-open");                         // the one button, before it asks anything
  if (id("save-name")) fireEvent.change(id("save-name")!, { target: { value: name } });
  await act(async () => { fireEvent.submit(document.querySelector("#save form")!); });
  await waitFor(() => expect(id("save")!.textContent).toContain(`It’s on ${name}’s page.`));
}

beforeEach(() => {
  sessionStorage.clear(); localStorage.clear(); clearKey(); setReducedMotion(true); keepSettings({ ...USUAL, practice: false });
  vi.stubGlobal("requestAnimationFrame", () => 0); vi.stubGlobal("cancelAnimationFrame", () => {});
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); clearKey(); setReducedMotion(false); });

describe("rounds nobody has saved yet", () => {
  it("are saved with the last one, and only once", async () => {
    const came = server();
    await open();
    await play(1);
    expect(id("save-also")).toBeNull();
    await play(2);
    await play(1);
    const [third, second, first] = played().map((s) => s.sessionId);
    await click("save-open");
    expect(id("save-also")!.textContent).toBe("The 2 rounds before it are saved too.");
    await save();
    expect(came).toEqual([["POST /sessions", third], ["POST /pair", undefined], ["POST /me/import", second], ["POST /me/import", first]]);
    came.length = 0;
    await play(1);                                                      // the sitting was over: whoever goes on may be somebody else, so it's asked about again
    expect([id("save-go")!.textContent, id("save-done"), came.filter(([path]) => path !== "GET /me")]).toEqual(["Save it on Ramesh’s page", null, []]);
    await save();
    expect(came.filter(([path]) => path !== "GET /me")).toEqual([["POST /me/import", played()[0].sessionId]]);
  });

  it("are still there after a reload or Back: the first screen says so, and one press shows the flower with its Save", async () => {
    server();
    await open();
    expect(id("play-unsaved")).toBeNull();
    await play(2);
    const said = id("result-h")!.textContent;
    cleanup();                                                          // the page is opened again in the same tab
    await open();
    expect(id("play-unsaved")!.textContent).toBe("One round isn’t saved yet.See how it went");
    await click("play-last");
    expect([stage(), id("result-h")!.textContent]).toEqual(["result", said]);
    expect(document.querySelector("#play-replay svg")).toBeTruthy();
    expect(document.activeElement!.id).toBe("result-h");
    await save();
    cleanup();
    await open();
    expect(id("play-unsaved")).toBeNull();
  });

  it("aren't lost behind a round with nothing in it: the card is about them, and says so", async () => {
    const came = server();
    await open();
    await play(1);
    await play(0);
    expect(id("result-h")!.textContent).toBe("Thank you for practising.");
    expect(id("save-h")!.textContent).toBe("One round isn’t saved yet.");
    await save();
    expect(came[0]).toEqual(["POST /sessions", played()[1].sessionId]);
    expect(unsaved(false)).toEqual([]);
  });

  it("stay unsaved when the server won't have them, and count as saved while they wait for the internet", async () => {
    server({ "POST /sessions": () => refusal("no") });
    await open();
    await play(1);
    await click("save-open");
    fireEvent.change(id("save-name")!, { target: { value: "Ramesh" } });
    await act(async () => { fireEvent.submit(document.querySelector("#save form")!); });
    await waitFor(() => expect(document.querySelector("#save [role=alert]")).toBeTruthy());
    expect(unsaved(false)).toHaveLength(1);
    vi.stubGlobal("fetch", async () => { throw new TypeError("offline"); });
    await act(async () => { fireEvent.submit(document.querySelector("#save form")!); });
    await waitFor(() => expect(id("save-kept")).toBeTruthy());
    expect(unsaved(false)).toEqual([]);
  });

  it("are never pushed out by newer ones", () => {
    for (let i = 0; i < 12; i++) savePlayed({ ...demo[0], sessionId: `s${i}` }, false);
    expect(unsaved(true).map((s) => s.sessionId)).toEqual(Array.from({ length: 12 }, (_, i) => `s${11 - i}`));
  });
});

describe("whose round it was", () => {
  const plan = { preset: "standard", hintDelayS: 4, setAt: "2026-12-22T09:00:00.000Z", side: "R" };
  const page = (more: object = {}) => ({ "GET /me": () => json({ patient: { name: "Ramesh" }, sessions: [], notes: [], shares: [], plan: null, ...more }) });
  const known = async (more?: object) => { setKey(KEY); const came = server(page(more)); await open(); await waitFor(() => expect(came).toHaveLength(1)); return came; };
  const text = (i: string) => id(i)?.textContent;

  it("is asked before it goes on a page that's there already, and a try stays off it, out of the level, and can still be saved", async () => {
    const came = await known();
    await play(8);
    expect(text("save-whose")).toBe("Was this Ramesh’s round?");
    await click("save-not");
    expect([id("save-whose"), id("save-not"), text("save-out")]).toEqual([null, null, "It stays off Ramesh’s page."]);
    expect(document.activeElement!.id).toBe("save-out");
    expect([played(), unsaved(true)]).toEqual([[], []]);
    expect(came).toHaveLength(1);                                        // nothing was sent
    await save();                                                        // it was his after all
    expect(came[1][0]).toBe("POST /me/import");
  });

  it("isn't asked where the page is only being made, they've just typed the name, but once in every sitting after that", async () => {
    server();
    await open();
    await play(1);
    expect([id("save-whose"), id("save-not")]).toEqual([null, null]);
    await save();
    await play(1);
    expect(id("save-whose")).toBeNull();
    cleanup();
    await open();
    await play(1);
    expect(text("save-whose")).toBe("Was this Ramesh’s round?");
  });

  it("a try leaves the round before it, which is asked about next", async () => {
    const came = await known();
    await play(1);
    const said = text("result-h");
    expect(id("save-when")).toBeNull();
    await play(2);
    expect(text("result-h")).not.toBe(said);
    const [his] = played().slice(1);
    await click("save-not");
    // The page turns to it, and says when it was: what's asked about is what's shown.
    expect([text("result-h"), id("save-also"), text("save-whose")]).toEqual([said, null, "Was this Ramesh’s round?"]);
    expect(text("save-when")).toMatch(/^Today, \d/);
    expect(document.activeElement!.id).toBe("result-h");
    await save();
    expect(came.slice(1)).toEqual([["POST /me/import", his.sessionId]]);
  });

  it("a check the therapist asked for is still to be done after somebody else tried it, even two rounds later", async () => {
    await known({ plan: { ...plan, check: true } });
    expect(document.querySelector("h1")!.textContent).toBe("Time for a check.");
    await play(1);
    expect(played()[0].settings.check).toBe("A");
    expect(text("play-again")).toBe("Play a usual round instead");
    await click("save-not");
    expect(text("play-again")).toBe("Start the check");
    await click("play-again");
    expect([stage(), document.querySelector("h1")!.textContent, text("play-chosen")]).toEqual(["intro", "Time for a check.", "Your therapist asked for this check. Play a usual round instead"]);
    // And when a usual round came after it, and both were tries.
    await play(1);
    await click("play-again");
    await play(1);
    expect(played().map((s) => s.settings.check ?? null)).toEqual([null, "A"]);
    await click("save-not");
    expect(text("play-again")).not.toBe("Start the check");
    await click("save-not");
    await click("play-again");
    expect([stage(), text("play-chosen")]).toEqual(["intro", "Your therapist asked for this check. Play a usual round instead"]);
  });

  it("the ones before it can be left out, and aren't asked about again", async () => {
    const came = await known();
    await play(1);
    await play(2);
    const [his] = played();
    await act(async () => { fireEvent.click(id("save-also")!.querySelector("[role=switch]")!); });
    await save();
    expect(came.slice(1)).toEqual([["POST /me/import", his.sessionId]]);
    expect([played().map((s) => s.sessionId), unsaved(true)]).toEqual([[his.sessionId], []]);
  });

  it("a round the therapist chose goes on waiting after somebody else tried it", async () => {
    await known({ plan });
    await play(1);
    expect(id("play-table")!.dataset.side).toBe("R");
    await click("save-not");
    await play(1);
    expect(played()[0].settings).toMatchObject({ preset: "standard", side: "R" });
  });
});
