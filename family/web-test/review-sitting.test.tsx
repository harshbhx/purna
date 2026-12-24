// Bugs in a sitting (lib/in-a-row), each as a test that fails until it's mended. What a test expects is what the privacy page, the
// guides or a comment in the code says.
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { clearKey, getKey, setKey } from "@/lib/api";
import { keepSettings, USUAL, type PlaySettings } from "@/lib/play-settings";
import { PLAY } from "@/lib/play-text";
import { isKept } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import { readUnsent } from "@/lib/unsent";
import { Play } from "@/pages/Play";
import { json, refusal } from "./fake-family";
import { setReducedMotion } from "./setup";

const t = PLAY.en, KEY = "k".repeat(43), id = (i: string) => document.getElementById(i);
const click = (i: string) => act(async () => { fireEvent.click(id(i)!); });
const stage = () => document.querySelector("[data-stage]")!.getAttribute("data-stage");
const played = () => JSON.parse(sessionStorage.getItem("purna.played") ?? "[]") as SessionJson[];
const open = () => act(async () => { render(<SiteProvider><Play /></SiteProvider>); });
const save = () => act(async () => { fireEvent.submit(document.querySelector("#save form")!); });

let came: SessionJson[] = [], off = false, slow: Promise<void> | null = null, made = 0;

async function through(found: number) {
  for (const lamp of within(id("play-table")!).getAllByRole("button", { name: "Whole" }).slice(0, found)) await act(async () => { fireEvent.click(lamp); });
  await click("play-pause");
  await click("play-finish");
  await waitFor(() => expect(stage()).toBe("feel"));
}
async function sit(settings: Partial<PlaySettings> = {}) {
  keepSettings({ ...USUAL, practice: false, ...settings });
  await open();
  await click("play-start");
  await through(2);
  await click("comfort-fine");
  await save();
  await waitFor(() => expect(id("save")!.textContent).toContain("It’s on Ramesh’s page."));
  await click("play-again");
  expect(stage()).toBe("task");
}

beforeEach(() => {
  sessionStorage.clear(); localStorage.clear(); setKey(KEY); setReducedMotion(true);
  came = []; off = false; slow = null; made = 0;
  vi.stubGlobal("requestAnimationFrame", () => 0); vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    if (off) throw new TypeError("Failed to fetch");
    const path = `${init.method ?? "GET"} ${String(url).replace("/api/v1", "")}`;
    if (path === "GET /me") return json({ patient: { name: "Ramesh" }, sessions: [], notes: [], shares: [], plan: null, amount: null });
    if (path === "POST /me/import") { if (slow) await slow; came.push(JSON.parse(String(init.body)).session); return json({ sessionId: "x" }, 201); }
    if (path === "POST /sessions") { came.push(JSON.parse(String(init.body)).session); return json({ sessionId: "x", linked: false, pairCode: "7K3 P9W" }, 201); }
    if (path === "POST /pair") { made++; return json({ familyKey: "n".repeat(43), patient: { name: JSON.parse(String(init.body)).name } }); }
    return refusal("Not found", 404, "not_found");
  });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); clearKey(); setReducedMotion(false); });

// privacy.md: "it ends with the sitting: the next time you start, you're asked again whose round it was."
describe("A. a sitting that's over", () => {
  it("after That's enough for today, the next round is asked about", async () => {
    await sit();
    await through(2);
    await click("feel-enough");
    await waitFor(() => expect(came).toHaveLength(2));
    expect(id("next-one")).toBeTruthy();                                                 // "when's the next one?": this is the end
    await click("play-again");                                                           // a grandchild has the phone now
    await through(1);
    await click("comfort-fine");
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect(came).toHaveLength(2);
  });

  it("and the next morning, in the same tab", async () => {
    await sit();
    await through(2);
    await click("feel-enough");
    await waitFor(() => expect(came).toHaveLength(2));
    const real = Date.now, RealDate = Date, later = 20 * 3_600_000;
    vi.spyOn(Date, "now").mockImplementation(() => real() + later);
    vi.stubGlobal("Date", class extends RealDate { constructor(...a: unknown[]) { if (a.length) super(...(a as [number])); else super(real() + later); } });
    await click("play-again");
    await through(1);
    await click("comfort-tired");
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect(came).toHaveLength(2);
  });
});

// privacy.md: "the rounds that follow go to that page as well [...] The page says that too".
describe("B. nothing goes along that the page hasn't spoken of", () => {
  it("saved after Tired: the card says nothing of the next ones, so they don't go", async () => {
    keepSettings({ ...USUAL, practice: false });
    await open();
    await click("play-start");
    await through(2);
    await click("comfort-tired");
    await save();
    await waitFor(() => expect(id("save")!.textContent).toContain("It’s on Ramesh’s page."));
    const told = !!id("save-next");
    await click("play-again");
    await through(1);
    await click("comfort-tired");
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect({ told, went: came.length }).toEqual({ told: false, went: 1 });
  });
});

describe("C. dizzy, by a slip of the finger", () => {
  it("can still be taken back after a minute", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    await sit();
    await through(2);
    await click("comfort-dizzy");
    await act(async () => { vi.advanceTimersByTime(61_000); await new Promise((r) => setTimeout(r, 30)); });
    await click("feel-slip");
    await click("comfort-fine");
    await act(async () => { await new Promise((r) => setTimeout(r, 30)); });
    // The page keeps the first of two with the same number, so that's what the therapist reads.
    expect(came.filter((s) => s.sessionId === came[1].sessionId).map((s) => s.comfort)).toEqual(["fine"]);
  });
  it("and after the phone was looked away from", async () => {
    await sit();
    await through(2);
    await click("comfort-dizzy");
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); await new Promise((r) => setTimeout(r, 30)); });
    expect(came).toHaveLength(1);
  });
});

// en.ts goAlong: "If you go on, the next rounds are saved there too."
describe("D. a page that's made once the internet is back", () => {
  it("in the middle of a round: the rounds of the sitting still go there", async () => {
    clearKey();
    off = true;
    keepSettings({ ...USUAL, practice: false });
    await open();
    await click("play-start");
    await through(2);
    await click("comfort-fine");
    await click("save-open");
    await act(async () => { fireEvent.change(id("save-name")!, { target: { value: "Papa" } }); });
    await save();
    await waitFor(() => expect(id("save-kept")).toBeTruthy());
    expect(id("save-next")!.textContent).toBe(t.goAlong);
    await click("play-again");
    off = false;
    await act(async () => { window.dispatchEvent(new Event("online")); await new Promise((r) => setTimeout(r, 50)); });
    expect([made, getKey()]).toEqual([1, "n".repeat(43)]);                               // his page is there
    await through(2);
    await click("comfort-fine");
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    const second = played()[0].sessionId;
    // The next table stands already. If the tab is closed now, this round is gone.
    expect({ stage: stage(), kept: isKept(second), sent: came.some((s) => s.sessionId === second) }).toEqual({ stage: "task", kept: true, sent: true });
  });
});

// Before there were sittings each round had a page of its own with its Save, also here.
describe("K. a browser that keeps nothing", () => {
  it("promises nothing about the next rounds, and asks about each one by itself, because it's gone otherwise", async () => {
    clearKey();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("no", "QuotaExceededError"); });
    await open();
    await click("play-start");
    if (id("play-skip")) await click("play-skip");
    await through(2);
    await click("comfort-fine");
    await click("save-open");
    await act(async () => { fireEvent.change(id("save-name")!, { target: { value: "Papa" } }); });
    await save();
    await waitFor(() => expect(id("save-done")).toBeTruthy());
    const told = !!id("save-next");
    await click("play-again");
    if (id("play-skip")) await click("play-skip");
    await through(2);
    await click("comfort-fine");
    expect({ told, then: stage() }).toEqual({ told: false, then: "result" });
  });
});

describe("P. the end of a sitting, with the internet there", () => {
  it("doesn't say that they're offline while the last round is on its way", async () => {
    await sit();
    await through(2);
    let go = () => {};
    slow = new Promise((ok) => { go = ok; });
    await click("feel-enough");
    const said = id("save")!.textContent;
    go();
    await waitFor(() => expect(came).toHaveLength(2));
    expect(said).not.toContain("back online");
  });
});

// therapists.md: "For a day after Tired or Dizzy [...] no warm-up." safety.md: "Stop for today."
describe("F. the warm-up, two hours after a round that felt dizzy", () => {
  it("doesn't come, though the therapist's choice has switched it on in this device's own settings", async () => {
    const at = new Date(Date.now() - 2 * 3_600_000).toISOString(), standing = { preset: "hard", hintDelayS: 10, side: "L", check: false, follow: true, stands: true, aside: true, unwell: true, setAt: new Date(Date.now() - 5 * 86_400_000).toISOString() };
    const dizzy = { id: "s_dizzy", startedAt: at, durationS: 60, preset: "hard", summary: "", leftHits: 4, leftTotal: 8, rightHits: 8, rightTotal: 8, hints: 1, side: "L", on: "browser", comfort: "dizzy", hintDelayS: 10 };
    vi.stubGlobal("fetch", async () => json({ patient: { name: "Ramesh" }, sessions: [dizzy], notes: [], shares: [], plan: null, standing, amount: null }));
    setReducedMotion(false);
    keepSettings({ ...USUAL, practice: false, follow: "L" });
    await open();
    await click("play-start");
    // The warm-up is fetched when it's needed, so for a moment there may be neither.
    await waitFor(() => expect(document.querySelector("[data-stage]")).toBeTruthy());
    expect(stage()).toBe("task");
  });
});

// privacy.md: "the rounds that follow go to that page as well, each as soon as it's over."
describe("Q. a page that's closed before the question is answered", () => {
  const closes = () => act(async () => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("pagehide"));
    await new Promise((r) => setTimeout(r, 30));
  });
  afterEach(() => { delete (document as unknown as { visibilityState?: string }).visibilityState; });
  it("the round that's just over is still kept", async () => {
    await sit();
    await through(2);
    const second = played()[0].sessionId;
    await closes();
    cleanup();
    sessionStorage.clear();                                                              // the tab is gone
    expect([...came, ...readUnsent().map((u) => u.session)].map((s) => s.sessionId)).toContain(second);
  });
  it("and so is a dizzy one, on a page that's only on this device", async () => {
    clearKey();
    const { startOwn, answer } = await import("@/lib/on-device");
    startOwn("Ramesh");
    keepSettings({ ...USUAL, practice: false });
    await open();
    await click("play-start");
    await through(2);
    await click("comfort-fine");
    await save();
    await waitFor(() => expect(id("save")!.textContent).toContain("It’s on Ramesh’s page."));
    await click("play-again");
    await through(2);
    await click("comfort-dizzy");                                                        // "Stop for today": so they close it
    await closes();
    cleanup();
    sessionStorage.clear();
    const me = answer("GET", "/me", null) as { sessions: { comfort: string | null }[] };
    expect(me.sessions.map((s) => s.comfort)).toContain("dizzy");
  });
});

describe("L. two pages on one device, one after the other", () => {
  it("a sitting doesn't go on to the page of somebody else that was made here meanwhile", async () => {
    clearKey();
    const { startOwn, answer } = await import("@/lib/on-device");
    startOwn("Ramesh");
    keepSettings({ ...USUAL, practice: false });
    await open();
    await click("play-start");
    await through(2);
    await click("comfort-fine");
    await save();
    await waitFor(() => expect(id("save")!.textContent).toContain("It’s on Ramesh’s page."));
    await click("play-again");
    answer("DELETE", "/me", { confirm: "Ramesh" });                                      // in another tab
    startOwn("Asha");
    await through(2);
    await click("comfort-tired");
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect((answer("GET", "/me", null) as { patient: { name: string }; sessions: unknown[] }).sessions).toHaveLength(0);
  });
});

describe("R. their page was deleted on another phone", () => {
  it("the end of the sitting doesn't promise that it goes there later", async () => {
    await sit();
    const f = globalThis.fetch;
    vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => String(url).endsWith("/me/import") ? refusal("This family link isn't valid any more.", 401, "bad_key") : f(url, init));
    await through(2);
    await click("feel-enough");
    await act(async () => { await new Promise((r) => setTimeout(r, 80)); });
    expect(id("save")!.textContent).not.toContain("back online");
  });
});

describe("O. the last round of a sitting, which their page won't have", () => {
  it("isn't said to be on it", async () => {
    await sit();
    const f = globalThis.fetch;
    vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => String(url).endsWith("/me/import") ? refusal("That round isn't right", 422, "bad_session") : f(url, init));
    await through(2);
    await click("feel-enough");
    await act(async () => { await new Promise((r) => setTimeout(r, 80)); });
    expect(came).toHaveLength(1);
    expect(id("save")!.textContent).not.toContain("It’s on Ramesh’s page.");
  });
});
