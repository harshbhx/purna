// No round is lost without a word (lib/session, components/purna/play/save-card.tsx): Save comes before another round, it keeps
// the ones before it too, and after a reload the first screen still knows them.
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { clearKey } from "@/lib/api";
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
/** From the first screen or a flower to the next flower, with this many found. */
async function play(found: number) {
  await click(stage() === "intro" ? "play-start" : "play-again");
  for (const lamp of within(id("play-table")!).getAllByRole("button", { name: "Whole" }).slice(0, found)) await act(async () => { fireEvent.click(lamp); });
  await click("play-pause");
  await click("play-finish");
  await waitFor(() => expect(stage()).toBe("feel"));
  await click("comfort-fine");
}
async function save(name = "Ramesh") {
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
    expect(id("save-also")!.textContent).toBe("The 2 rounds before it are saved too.");
    await save();
    expect(came).toEqual([["POST /sessions", third], ["POST /pair", undefined], ["POST /me/import", second], ["POST /me/import", first]]);
    came.length = 0;
    await play(1);
    expect(id("save-also")).toBeNull();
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
