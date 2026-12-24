// Several people, several devices, one page: what's true once an answer has got lost, a window has been left open, or a device has gone
// from one hand to another. The server here is a small one that keeps pages by their keys, and can lose an answer after it has done
// what it was asked.
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaveCard } from "@/components/purna/play/save-card";
import { CodeForm } from "@/components/site/code-form";
import { SiteProvider } from "@/components/site/site";
import { api, clearKey, getKey, setKey } from "@/lib/api";
import { rememberFollowed, takeFollowed } from "@/lib/follow";
import { readHere } from "@/lib/here";
import { dropInvite } from "@/lib/invite";
import { getReady, makeTheirPage } from "@/lib/new-person";
import { PLAY } from "@/lib/play-text";
import { readPlayed, savePlayed, toCard } from "@/lib/session";
import type { Note, SessionJson } from "@/lib/types";
import { keepUnsent, readUnsent, sendUnsent, whereIs } from "@/lib/unsent";
import { Doctor } from "@/pages/Doctor";
import { Family } from "@/pages/Family";
import { demo, json, opened, press, refusal, tabLink } from "./fake-family";
import { setReducedMotion } from "./setup";

const t = PLAY.en, id = (i: string) => document.getElementById(i);
const round = (name: string, over: object = {}): SessionJson => ({ ...demo[0], sessionId: `s_${name}`, startedAt: new Date(Date.now() - 60_000).toISOString(), ...over });

interface Page { name: string; rounds: SessionJson[]; notes: Note[] }
let pages: Map<string, Page>, links: Map<string, string>, asked: string[];
/** The next answer to one of these gets lost, after it was done; and these get none at all. */
let lose: RegExp | null, mute: RegExp | null;
beforeEach(() => {
  setReducedMotion(true); localStorage.clear(); sessionStorage.clear(); clearKey(); dropInvite(); history.replaceState(null, "", "/family");
  pages = new Map(); links = new Map(); asked = []; lose = mute = null;
  const glasses = new Map<string, { code: string; key?: string; rounds: SessionJson[] }>();
  const answer = (what: string, auth: string, b: any): Response => {
    const mine = pages.get(auth), theirs = pages.get(links.get(auth) ?? "");
    if (what === "POST /sessions") {
      if ([...pages.values()].some((p) => p.rounds.some((r) => r.sessionId === b.session.sessionId)) && !glasses.get(b.deviceId)?.key) return refusal("There already.", 409, "duplicate_id");
      const g = glasses.get(b.deviceId) ?? { code: `7K3 P9${"ABCDEFGH"[glasses.size]}`, rounds: [] };
      glasses.set(b.deviceId, g);
      if (g.key) return json({ linked: true });
      for (const other of glasses.values()) other.rounds = other.rounds.filter((r) => r.sessionId !== b.session.sessionId);      // the same round goes along with whoever sends it last
      g.rounds.push(b.session);
      return json({ linked: false, pairCode: g.code }, 201);
    }
    if (what === "POST /pair") {
      const g = [...glasses.values()].find((x) => x.code.replace(" ", "") === String(b.code).replace(/\s/g, "").toUpperCase());
      if (!g) return refusal("No such code.", 404, "unknown_code");
      if (g.key) return g.key === b.key ? json({ familyKey: g.key, patient: { name: pages.get(g.key)!.name } }) : refusal("Already paired. Ask your family for the invite link.", 409, "already_paired");
      g.key = b.key as string;
      pages.set(g.key, { name: b.name, rounds: g.rounds, notes: [] });
      return json({ familyKey: g.key, patient: { name: b.name } });
    }
    if (/^\w+ \/doctor/.test(what)) {
      if (!theirs) return refusal("This link has stopped working.", 410, "expired");
      if (what === "POST /doctor/notes") { const n = { id: `n${theirs.notes.length}`, text: b.text, createdAt: new Date().toISOString() }; theirs.notes.unshift(n); return json({ id: n.id, createdAt: n.createdAt }, 201); }
      return json({ patient: { name: theirs.name }, plan: null, expiresAt: new Date(Date.now() + 7 * 864e5).toISOString(), sessions: theirs.rounds, total: theirs.rounds.length, notes: theirs.notes.map((n) => ({ ...n, mine: true })), noticed: [] });
    }
    if (!mine) return refusal("This family link isn't valid any more.", 401, "bad_key");
    if (what === "POST /me/import") { if (!mine.rounds.some((r) => r.sessionId === b.session.sessionId)) mine.rounds.unshift(b.session); return json({ sessionId: b.session.sessionId }, 201); }
    if (what === "POST /me/shares") { links.set("L".repeat(43), auth); return json({ id: "sh", token: "L".repeat(43), expiresAt: new Date(Date.now() + 90 * 864e5).toISOString() }, 201); }
    if (what === "DELETE /me") { pages.delete(auth); return new Response(null, { status: 204 }); }
    return json({ patient: { name: mine.name }, sessions: mine.rounds.map(toCard), notes: mine.notes, shares: [], ended: [], plan: null, noticed: [], total: mine.rounds.length });
  };
  vi.stubGlobal("fetch", (url: string, o: RequestInit = {}) => new Promise<Response>((ok, no) => {
    const what = `${o.method ?? "GET"} ${String(url).replace("/api/v1", "")}`;
    asked.push(what);
    o.signal?.addEventListener("abort", () => no(new DOMException("late", "AbortError")));
    if (mute?.test(what)) return;
    const a = answer(what, ((o.headers as Record<string, string>)?.authorization ?? "").slice(7), o.body ? JSON.parse(String(o.body)) : {});
    if (lose?.test(what)) { lose = null; no(new TypeError("Failed to fetch")); } else ok(a);
  }));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); localStorage.clear(); sessionStorage.clear(); clearKey(); setReducedMotion(false); history.replaceState(null, "", "/family"); });

const all = () => [...pages.values()].map((p) => [p.name, p.rounds.length]);
/** Another window of the same browser: its own code, the same storage. */
const window2 = async () => { vi.resetModules(); return import("@/lib/unsent"); };
const later = (ms: number) => { const at = Date.now() + ms; vi.spyOn(Date, "now").mockImplementation(() => at); };
const lookAgain = () => act(async () => { later(120_000); document.dispatchEvent(new Event("visibilitychange")); });

describe("a page that was made, and the answer got lost", () => {
  it("is the same page when it's asked for again, with the round on it once, and this browser has its key", async () => {
    render(<SaveCard session={round("a")} t={t} />);
    fireEvent.change(screen.getByLabelText(t.saveName), { target: { value: "Papa" } });
    lose = /pair/;
    await press(screen.getByRole("button", { name: t.keep }));
    await waitFor(() => expect(id("save-kept")!.textContent).toBe(t.kept("Papa")));
    await act(async () => { window.dispatchEvent(new Event("online")); });
    await waitFor(() => expect(id("save-done")!.textContent).toBe(t.saved("Papa")));
    expect(all()).toEqual([["Papa", 1]]);
    expect(pages.has(getKey()!)).toBe(true);
    expect(localStorage.getItem("purna.making")).toBeNull();
  });

  it("is one page, too, when two windows send what waits here at the same moment", async () => {
    keepUnsent([round("a")], "Papa");
    const other = await window2();
    await Promise.all([sendUnsent(), other.sendUnsent()]);
    expect(all()).toEqual([["Papa", 1]]);
    expect([pages.has(getKey()!), readUnsent()]).toEqual([true, []]);
  });

  it("opens with the code of the glasses when it's pressed again, or by itself the next time Purna is opened here", async () => {
    await api("/sessions", { method: "POST", body: { deviceId: "g", session: round("g") } });
    const got = vi.fn(), type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label, { exact: true }), { target: { value } });
    const form = render(<SiteProvider><CodeForm onPaired={got} /></SiteProvider>);
    type("Code", "7k3 p9a"); type("What do you call them?", "Nana");
    lose = /pair/;
    await press(screen.getByRole("button", { name: "Open the page" }));
    expect(id("pair-msg")!.textContent).toMatch(/^Couldn't reach Purna/);
    const [key] = pages.keys();
    form.unmount();
    // Closed there, and opened again.
    const page = render(<Family />);
    await opened("Nana");
    expect(getKey()).toBe(key);
    page.unmount();
    clearKey();
    render(<SiteProvider><CodeForm onPaired={got} /></SiteProvider>);
    type("Code", "7K3P9A"); type("What do you call them?", "Nana");
    await press(screen.getByRole("button", { name: "Open the page" }));
    expect(id("pair-msg")!.textContent).toMatch(/^Already paired/);          // somebody else's browser doesn't get in
    expect(got).not.toHaveBeenCalled();
  });

  it("isn't made a second time by a therapist who presses again, not even after a reload", async () => {
    const who = getReady({ name: "Kamla", side: "L", agreed: true }, Date.now() - 600_000), rounds = [round("k")];
    lose = /pair/;
    await expect(makeTheirPage(who, rounds)).rejects.toThrow(/Couldn't reach Purna/);
    vi.resetModules();
    const { key } = await (await import("@/lib/new-person")).makeTheirPage(who, rounds);
    expect(all()).toEqual([["Kamla", 1]]);
    expect(pages.has(key)).toBe(true);
  });
});

describe("a page that's deleted while somebody practises on another device", () => {
  it("isn't said to be on its way: the round can go on another page, and waits for the old one no more", async () => {
    setKey("k".repeat(43));
    pages.set(getKey()!, { name: "Asha", rounds: [], notes: [] });
    render(<SaveCard session={round("a")} t={t} known="Asha" />);
    lose = /import/;
    await press(id("save-go")!);
    await waitFor(() => expect(id("save-kept")!.textContent).toBe(t.kept("Asha")));
    pages.clear();
    await act(async () => { window.dispatchEvent(new Event("online")); });
    await waitFor(() => expect(id("save-shut")!.textContent).toBe(t.shut));
    expect([whereIs("s_a"), readUnsent().length]).toEqual(["refused", 1]);         // it can be our mistake, so it's still here
    await press(id("save-new")!);
    fireEvent.change(screen.getByLabelText(t.saveName), { target: { value: "Asha" } });
    await press(id("save-go")!);
    await waitFor(() => expect(id("save-done")!.textContent).toBe(t.saved("Asha")));
    expect([all(), readUnsent()]).toEqual([[["Asha", 1]], []]);
  });
});

describe("Dizzy, for as long as it may be a slip", () => {
  it("is sent by no window of this browser, and stands once whoever pressed it has gone", async () => {
    setKey("k".repeat(43));
    pages.set(getKey()!, { name: "Asha", rounds: [], notes: [] });
    keepUnsent([round("a", { comfort: "dizzy" })], "Asha", getKey(), true);
    await sendUnsent();
    await (await window2()).sendUnsent();
    expect([all(), whereIs("s_a")]).toEqual([[["Asha", 0]], "here"]);
    keepUnsent([round("a", { comfort: "tired" })], "Asha");                          // it was a slip
    await sendUnsent();
    expect(pages.get(getKey()!)!.rounds.map((r) => r.comfort)).toEqual(["tired"]);
    keepUnsent([round("b", { comfort: "dizzy" })], "Asha", getKey(), true);          // and here the page was closed
    later(11 * 60_000);
    await (await window2()).sendUnsent();
    expect(pages.get(getKey()!)!.rounds.map((r) => r.comfort)).toEqual(["dizzy", "tired"]);
  });
});

describe("a device that goes from one to another", () => {
  const warm = { flickers: 12, hits: 9, misses: 1, s: 150, felt: "dizzy" as const, at: new Date().toISOString() };
  it("remembers nothing of somebody new for the family whose page it has, and nothing of anybody for them", () => {
    setKey("k".repeat(43));
    savePlayed(round("ours", { comfort: "dizzy" }), false);
    expect(readHere().dizzy).toBe(readPlayed()[0].startedAt);
    localStorage.removeItem("purna.here");
    rememberFollowed(warm);
    getReady({ name: "Nita", side: "R", agreed: true });
    expect(takeFollowed()).toBeNull();
    savePlayed(round("hers", { comfort: "dizzy" }), false);
    expect(readHere().dizzy).toBeUndefined();
  });

  it("gives nobody's warm-up to the next family", async () => {
    setKey("k".repeat(43));
    pages.set(getKey()!, { name: "Asha", rounds: [], notes: [] });
    rememberFollowed(warm);
    render(<Family />);
    await opened("Asha");
    await press(tabLink("Family"));
    await press(screen.getByRole("button", { name: "Sign out on this device" }));
    expect(getKey()).toBeNull();
    expect(localStorage.length).toBe(0);
  });
});

describe("the only key there is", () => {
  it("stays in the open page when the browser has cleared all it keeps, and the page says how to save it", async () => {
    const key = "k".repeat(43);
    setKey(key);
    pages.set(key, { name: "Asha", rounds: [round("a")], notes: [] });
    render(<Family />);
    await opened("Asha");
    localStorage.clear();
    await act(async () => { window.dispatchEvent(new StorageEvent("storage", { key: null })); });
    expect(id("unkept")!.textContent).toMatch(/^This browser won’t remember this page\./);
    await press(tabLink("Family"));
    await press(screen.getByRole("button", { name: "Show the invite" }));
    expect(document.querySelector("#invite-link .linkbox")!.textContent).toContain(`/join#k=${key}`);
  });

  it("goes along to the family's page in a browser that keeps nothing, and the next round goes on the same page", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("blocked", "SecurityError"); });
    const card = render(<SaveCard session={round("a")} t={t} />);
    fireEvent.change(screen.getByLabelText(t.saveName), { target: { value: "Lata" } });
    await press(screen.getByRole("button", { name: t.keep }));
    await waitFor(() => expect(id("save-done")).toBeTruthy());
    const [key] = pages.keys();
    expect(screen.getByRole("link", { name: t.open }).getAttribute("href")).toBe(`/family#k=${key}`);
    card.unmount();
    render(<SaveCard session={round("b")} t={t} />);
    await press(await screen.findByRole("button", { name: t.saveTo("Lata") }));
    await waitFor(() => expect(all()).toEqual([["Lata", 2]]));
  });
});

describe("a weak line", () => {
  it("doesn't keep the page from opening while a round is still on its way", async () => {
    setKey("k".repeat(43));
    pages.set(getKey()!, { name: "Asha", rounds: [], notes: [] });
    keepUnsent([round("a")], "Asha");
    mute = /import/;
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<Family />);
    await act(async () => { await vi.advanceTimersByTimeAsync(3200); });
    await opened("Asha");
    expect(readUnsent()).toHaveLength(1);
  });

  it("ends every wait: whatever is asked, somebody hears within a minute that there was no answer", async () => {
    vi.useFakeTimers();
    mute = /./;
    for (const [method, path] of [["GET", "/me"], ["POST", "/me/shares"], ["PATCH", "/me/shares/x"], ["DELETE", "/me"], ["PUT", "/me/noticed"], ["POST", "/doctor/notes"], ["POST", "/pair"]]) {
      const end = expect(api(path, { method, auth: "k".repeat(43) }), `${method} ${path}`).rejects.toThrow(/Couldn't reach Purna/);
      await vi.advanceTimersByTimeAsync(60_000);
      await end;
    }
  });

  it("says that everything is deleted when it is, though the first answer got lost", async () => {
    setKey("k".repeat(43));
    pages.set(getKey()!, { name: "Asha", rounds: [], notes: [] });
    render(<Family />);
    await opened("Asha");
    await press(tabLink("Family"));
    await press(screen.getByRole("button", { name: "Delete everything" }));
    fireEvent.change(screen.getByLabelText("Type “Asha” to confirm"), { target: { value: "asha" } });
    lose = /DELETE \/me$/;
    const go = document.querySelector<HTMLElement>("#delete-panel button[type=submit]")!;
    await press(go);
    expect((await screen.findByRole("alert")).textContent).toMatch(/^Couldn't reach Purna/);
    await press(go);
    expect((await waitFor(() => id("flash")!)).textContent).toMatch(/^Everything is deleted\./);
    expect(getKey()).toBeNull();
  });
});

describe("a therapist's page that has been open for a while", () => {
  const LINK = "L".repeat(43), notes = () => pages.get("k".repeat(43))!.notes.map((n) => n.text);
  beforeEach(() => { pages.set("k".repeat(43), { name: "Hansa", rounds: [round("a")], notes: [] }); links.set(LINK, "k".repeat(43)); history.replaceState(null, "", `/doctor#t=${LINK}`); });
  const open = async () => { render(<Doctor />); await waitFor(() => expect(id("span")!.textContent).toMatch(/^1 round/)); };

  it("shows what has come since when it's looked at again, and nothing at all once the family has stopped its link", async () => {
    await open();
    pages.get("k".repeat(43))!.rounds.unshift(round("b"));
    await lookAgain();
    await waitFor(() => expect(id("span")!.textContent).toMatch(/^2 rounds/));
    links.clear();
    vi.restoreAllMocks();
    later(300_000);
    await act(async () => { window.dispatchEvent(new Event("focus")); });
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("This link has stopped working."));
    expect(id("span")).toBeNull();
  });

  it("keeps what it shows when nobody can be asked just now", async () => {
    await open();
    mute = /doctor/;
    vi.useFakeTimers();
    act(() => { vi.setSystemTime(Date.now() + 120_000); document.dispatchEvent(new Event("visibilitychange")); });
    await act(async () => { await vi.advanceTimersByTimeAsync(21_000); });
    expect(id("span")!.textContent).toMatch(/^1 round/);
  });

  it("writes a note once, whichever answer gets lost, and the same words again when they're meant", async () => {
    await open();
    const write = async (text: string) => { fireEvent.change(id("note")!, { target: { value: text } }); await press(document.querySelector("#note-form button[type=submit]")!); };
    lose = /GET \/doctor$/;                                                         // nothing asks for the whole page after a note any more
    await write("Two rounds on Friday.");
    await waitFor(() => expect((id("note") as HTMLTextAreaElement).value).toBe(""));
    lose = /notes/;
    await write("One on Sunday.");
    expect((id("note") as HTMLTextAreaElement).value).toBe("One on Sunday.");
    await press(document.querySelector("#note-form button[type=submit]")!);
    await waitFor(() => expect((id("note") as HTMLTextAreaElement).value).toBe(""));
    expect(notes()).toEqual(["One on Sunday.", "Two rounds on Friday."]);
    await write("One on Sunday.");
    await waitFor(() => expect(notes()).toHaveLength(3));
    expect(document.querySelectorAll("#notes-sent .note")).toHaveLength(3);
  });
});
