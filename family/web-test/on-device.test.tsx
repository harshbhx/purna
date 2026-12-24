// A page that's kept on this device and nowhere else: it answers what the server answers, by the server's rules, the
// family and the therapist use it as they would online, a copy of it opens again, and nothing about it is ever sent.
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaveCard } from "@/components/purna/play/save-card";
import { api, ApiError, getKey, setKey } from "@/lib/api";
import { dayKey } from "@/lib/family";
import { everything } from "@/lib/my-data";
import { answer, openCopy, startOwn } from "@/lib/on-device";
import { HERE, ownName, PAGE } from "@/lib/own";
import { PLAY } from "@/lib/play-text";
import { toCard } from "@/lib/session";
import { LISTED } from "../src/lib/round";
import type { DoctorData, Me, Plan, SessionJson } from "@/lib/types";
import { Doctor } from "@/pages/Doctor";
import { Family } from "@/pages/Family";
import { opened, press, roundsUntil, tabLink } from "./fake-family";

const rounds = roundsUntil(0), today = dayKey(new Date()), t = PLAY.en, sent = vi.fn();
const me = () => answer("GET", "/me", null) as Me, doctor = () => answer("GET", "/doctor", null) as DoctorData;
const add = (s: SessionJson) => answer("POST", "/me/import", { session: s });
const refused = (run: () => unknown) => { try { run(); } catch (e) { return [(e as ApiError).status, (e as ApiError).code]; } return "taken"; };
const kept = () => Object.keys(localStorage).filter((k) => k.startsWith(PAGE));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  sent.mockReset();
  vi.stubGlobal("fetch", (...a: unknown[]) => { sent(...a); throw new Error("nothing may be sent"); });
});
afterEach(() => { expect(sent).not.toHaveBeenCalled(); vi.unstubAllGlobals(); vi.restoreAllMocks(); history.replaceState(null, "", "/"); });

describe("The page itself", () => {
  it("is made from a name, opens with a word that no link can carry, and keeps each round by itself", async () => {
    expect(refused(() => startOwn("  "))).toEqual([400, "bad_name"]);
    expect(refused(me)).toEqual([401, "no_page"]);
    expect(startOwn("  Nani ")).toBe("Nani");
    expect([ownName(), getKey()]).toEqual(["Nani", HERE]);
    expect(HERE).not.toMatch(/^[A-Za-z0-9_-]{20,100}$/);
    // The oldest arrives last, and still comes last.
    for (const s of rounds) add(s);
    expect(add(rounds[0])).toEqual({ sessionId: rounds[0].sessionId, duplicate: true });
    expect(kept()).toHaveLength(rounds.length + 1);
    expect(me()).toMatchObject({ patient: { name: "Nani" }, sessions: rounds.map(toCard), notes: [], shares: [], plan: null, noticed: [] });
    expect((await api<{ session: SessionJson }>(`/me/sessions/${rounds[2].sessionId}`, { auth: HERE })).session).toEqual(rounds[2]);
    await expect(api("/me/sessions/none", { auth: HERE })).rejects.toMatchObject({ status: 404 });
    // There's no way to share it.
    await expect(api("/me/shares", { method: "POST", body: { days: 7 }, auth: HERE })).rejects.toMatchObject({ status: 404 });
  });

  it("lists as much as the server does, and leaves nothing out of a copy", () => {
    startOwn("Nani");
    for (let i = 0; i < 205; i++) add({ ...rounds[i % rounds.length], sessionId: `s_many_${i}`, startedAt: new Date(Date.UTC(2026, 11, 1, i)).toISOString() });
    for (let i = 0; i < 103; i++) answer("POST", "/doctor/notes", { text: `Note ${i}` });
    localStorage.setItem(PAGE, JSON.stringify({ ...JSON.parse(localStorage.getItem(PAGE)!), noticed: { [today]: ["pills"], "2025-02-03": ["person"] } }));
    const all = answer("GET", "/me/all", null) as Me, sizes = (x: Me | DoctorData) => [x.sessions.length, x.total, x.notes.length, x.noticed!.map((d) => d.day)];
    expect(LISTED).toEqual({ rounds: 200, notes: 100, days: 90 });
    expect([me(), doctor(), all].map(sizes)).toEqual([[200, 205, 100, [today]], [200, 205, 100, [today]], [205, 205, 103, [today, "2025-02-03"]]]);
    expect(all.sessions.slice(0, 200)).toEqual(me().sessions);
    expect([me().sessions[0].id, all.sessions[204].id]).toEqual(["s_many_204", "s_many_0"]);
  });

  it("takes only what the server would take", () => {
    startOwn("Nani");
    expect(refused(() => add({ ...rounds[0], schema: "other" } as unknown as SessionJson))).toEqual([400, "bad_session"]);
    expect(refused(() => answer("PUT", "/me/noticed", { day: "2020-01-01", kinds: ["pills"] }))).toEqual([400, "bad_day"]);
    expect(refused(() => answer("POST", "/doctor/notes", { text: " " }))).toEqual([400, "bad_note"]);
    expect(refused(() => answer("POST", "/doctor/plan", { preset: "hard", hintDelayS: 5 }))).toEqual([400, "bad_delay"]);
    expect([me().sessions, doctor().notes, me().plan]).toEqual([[], [], null]);
  });

  it("keeps what they noticed, a day at a time, and lets go of a day that's emptied", () => {
    startOwn("Nani");
    const yesterday = dayKey(new Date(Date.now() - 86_400_000));
    answer("PUT", "/me/noticed", { day: yesterday, kinds: ["pills"] });
    answer("PUT", "/me/noticed", { day: today, kinds: ["pills", "plate"] });
    expect(me().noticed).toEqual([{ day: today, kinds: ["plate", "pills"] }, { day: yesterday, kinds: ["pills"] }]);
    answer("PUT", "/me/noticed", { day: today, kinds: [] });
    expect(doctor().noticed).toEqual([{ day: yesterday, kinds: ["pills"] }]);
  });

  it("lets go of one round and keeps the others", () => {
    startOwn("Nani");
    for (const s of rounds.slice(0, 3)) add(s);
    expect(answer("DELETE", `/me/sessions/${rounds[1].sessionId}`, null)).toBeNull();
    expect([me().sessions.map((c) => c.id), doctor().sessions.map((s) => s.sessionId)]).toEqual([[rounds[0].sessionId, rounds[2].sessionId], [rounds[0].sessionId, rounds[2].sessionId]]);
    expect(refused(() => answer("DELETE", `/me/sessions/${rounds[1].sessionId}`, null))).toEqual([404, "not_found"]);
  });

  it("a therapist's choice waits for a round played after it, of the same kind", () => {
    startOwn("Nani");
    const { plan } = answer("POST", "/doctor/plan", { preset: "hard", hintDelayS: 10, side: "R" }) as { plan: Plan };
    expect(plan).toMatchObject({ preset: "hard", hintDelayS: 10, side: "R", cueMode: "both", adaptiveDelay: true, bellVolume: "normal", feedback: "replay", check: false });
    const later = new Date(Date.parse(plan.setAt) + 1000).toISOString();
    add({ ...rounds[1], startedAt: new Date(Date.parse(plan.setAt) - 60_000).toISOString() });
    expect(me().plan).toEqual(plan);
    add({ ...rounds[0], startedAt: later });
    expect(me().plan).toBeNull();
    answer("POST", "/doctor/plan", { preset: "easy", hintDelayS: 4 });
    answer("DELETE", "/doctor/plan", null);
    expect(doctor().plan).toBeNull();
  });

  it("a therapist's choice waits again when the round that used it is deleted, unless they've chosen another since", () => {
    startOwn("Nani");
    const choose = (preset: string) => (answer("POST", "/doctor/plan", { preset, hintDelayS: 4 }) as { plan: Plan }).plan;
    const later = (plan: Plan, ms: number) => new Date(Date.parse(plan.setAt) + ms).toISOString(), drop = (i: number) => answer("DELETE", `/me/sessions/${rounds[i].sessionId}`, null);
    const plan = choose("easy");
    add({ ...rounds[0], startedAt: later(plan, 1000) });
    add({ ...rounds[1], startedAt: later(plan, 2000) });
    drop(1);
    expect(me().plan).toBeNull();
    drop(0);
    expect([me().plan, doctor().plan]).toEqual([plan, plan]);
    add({ ...rounds[2], startedAt: later(plan, 3000) });
    const next = choose("hard");
    drop(2);
    expect(me().plan).toEqual(next);
  });

  it("lets the therapist take a note back, as the server does", () => {
    startOwn("Nani");
    const { id } = answer("POST", "/doctor/notes", { text: "Not for them." }) as { id: string };
    answer("POST", "/doctor/notes", { text: "Two rounds on Friday." });
    expect([doctor().notes.map((n) => n.mine), me().notes.map((n) => n.mine)]).toEqual([[true, true], [undefined, undefined]]);
    expect(answer("DELETE", `/doctor/notes/${id}`, null)).toBeNull();
    expect(refused(() => answer("DELETE", `/doctor/notes/${id}`, null))).toEqual([404, "not_found"]);
    expect(me().notes.map((n) => n.text)).toEqual(["Two rounds on Friday."]);
  });

  it("goes for good when its name is typed, and leaves nothing behind", () => {
    startOwn("Nani");
    add(rounds[0]);
    localStorage.setItem("purna.other", "stays");
    expect(refused(() => answer("DELETE", "/me", { confirm: "Papa" }))).toEqual([400, "confirm_mismatch"]);
    expect(answer("DELETE", "/me", { confirm: "nani" })).toBeNull();
    expect([kept(), localStorage.getItem("purna.other")]).toEqual([[], "stays"]);
  });
});

describe("A copy of it", () => {
  const copyOf = (name = "Nani") => {
    startOwn(name);
    for (const s of rounds.slice(0, 3)) add(s);
    answer("PUT", "/me/noticed", { day: today, kinds: ["dressing"] });
    answer("POST", "/doctor/notes", { text: "Two rounds on Friday." });
    answer("POST", "/doctor/plan", { preset: "standard", hintDelayS: 6 });
    return everything(me(), me().noticed!, doctor().sessions);
  };

  it("opens again as the same page, and remembers that it came from a file, and which notes did", () => {
    const plain = () => [me(), doctor()].map((x) => JSON.parse(JSON.stringify(x, (k, v) => (k === "notes" ? v.map((n: { text: string }) => n.text) : k === "copiedAt" ? undefined : v))));
    const file = copyOf(), was = plain();
    expect([me().copiedAt, me().notes[0].file]).toEqual([undefined, undefined]);
    localStorage.clear();
    expect(openCopy(file)).toBe("Nani");
    expect(getKey()).toBe(HERE);
    expect(plain()).toEqual(was);
    answer("POST", "/doctor/notes", { text: "Written here." });
    add(rounds[3]);
    expect(doctor().notes.map((n) => [n.text, !!n.file])).toEqual([["Written here.", false], ["Two rounds on Friday.", true]]);
    for (const at of [me().copiedAt, doctor().copiedAt]) expect(Date.now() - Date.parse(at!)).toBeLessThan(60_000);
  });

  it("never touches a page that's here already, or one that comes while it's being read", () => {
    const file = copyOf("Somebody else"), all = () => Object.fromEntries(Object.entries(localStorage));
    localStorage.clear();
    startOwn("Nani");
    add(rounds[5]);
    const was = all();
    for (const run of [() => openCopy(file), () => startOwn("Papa")]) expect(refused(run)).toEqual([409, "has_page"]);
    expect(all()).toEqual(was);

    // Another tab makes a page after this one looked: that page stays, and nothing of the copy does.
    localStorage.clear();
    const set = Storage.prototype.setItem;
    let n = 0;
    const store = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, k: string, v: string) { if (++n === 2) for (const [a, b] of Object.entries(was)) set.call(this, a, b); set.call(this, k, v); });
    expect(refused(() => openCopy(file))).toEqual([409, "has_page"]);
    store.mockRestore();
    expect(all()).toEqual(was);

    // The key to a page that isn't only here is a page too.
    localStorage.clear();
    setKey("k".repeat(43));
    expect(refused(() => openCopy(file))).toEqual([409, "has_page"]);
    expect([kept(), getKey()]).toEqual([[], "k".repeat(43)]);
  });

  it("never mixes in rounds that aren't its own, and still opens a page made before its rounds had a mark", () => {
    const file = copyOf();
    localStorage.clear();
    localStorage.setItem(`${PAGE}.r.${rounds[7].sessionId}`, JSON.stringify(rounds[7]));      // what's left of a copy that was never finished
    openCopy(file);
    expect(me().sessions).toHaveLength(3);
    expect(kept()).toHaveLength(4);

    localStorage.clear();
    localStorage.setItem(PAGE, JSON.stringify({ name: "Dada", createdAt: "2026-12-20T00:00:00.000Z", notes: [], plan: null, noticed: {} }));
    localStorage.setItem(`${PAGE}.r.${rounds[1].sessionId}`, JSON.stringify(rounds[1]));
    add(rounds[0]);
    expect(me().sessions.map((s) => s.id)).toEqual([rounds[0].sessionId, rounds[1].sessionId]);
    expect(answer("DELETE", "/me", { confirm: "Dada" })).toBeNull();
    expect(kept()).toEqual([]);
  });

  it("takes nothing at all from a file that isn't one, or that somebody changed", () => {
    const good = JSON.parse(copyOf());
    localStorage.clear();
    for (const text of ["", "{", "[]", "null", JSON.stringify({ hello: 1 }), JSON.stringify({ ...good, from: "Another" }), JSON.stringify({ ...good, name: "" }), JSON.stringify({ ...good, rounds: {} })]) expect(refused(() => openCopy(text)), text.slice(0, 40)).toEqual([400, "bad_copy"]);
    const bent = structuredClone(good);
    bent.rounds[1].near.leftHits = 999;
    expect(refused(() => openCopy(JSON.stringify(bent)))).toEqual([400, "bad_session"]);
    expect([kept(), getKey()]).toEqual([[], null]);
  });

  it("leaves nothing half done when the browser has no room for it", () => {
    const file = copyOf();
    localStorage.clear();
    const set = Storage.prototype.setItem;
    let n = 0;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, k: string, v: string) { if (++n > 2) throw new DOMException("full", "QuotaExceededError"); set.call(this, k, v); });
    expect(refused(() => openCopy(file))).toEqual([413, "no_room"]);
    expect([kept(), getKey()]).toEqual([[], null]);
  });
});

describe("The card that saves a round", () => {
  it("says what the switch means, makes the page here, and puts the next round on it", async () => {
    const first = render(<SaveCard session={rounds[1]} t={t} />);
    expect(screen.getByText(t.saveB)).toBeTruthy();
    expect(document.getElementById("save-goes")!.textContent).toContain("It goes to Purna’s server");
    fireEvent.click(screen.getByRole("switch", { name: "Only on this device" }));
    expect(screen.queryByText(t.saveB)).toBeNull();
    expect(document.getElementById("save-goes")).toBeNull();        // now it goes nowhere
    expect(screen.getByText(t.onlyB).closest("[aria-live]")!.getAttribute("aria-live")).toBe("polite");
    fireEvent.change(screen.getByLabelText(t.saveName), { target: { value: "Nani" } });
    fireEvent.click(document.getElementById("save-go")!);
    expect(await screen.findByText("It’s on Nani’s page.")).toBeTruthy();
    expect(me().sessions.map((s) => s.id)).toEqual([rounds[1].sessionId]);
    first.unmount();

    render(<SaveCard session={rounds[0]} t={t} />);
    await waitFor(() => expect(document.getElementById("save-go")!.textContent).toBe("Save it on Nani’s page"));
    expect([screen.queryByRole("switch"), document.getElementById("save-goes")]).toEqual([null, null]);
    fireEvent.click(document.getElementById("save-go")!);
    expect(await screen.findByText("It’s on Nani’s page.")).toBeTruthy();
    expect(me().sessions).toHaveLength(2);
  });

  it("says so when this browser won't keep anything, and waits for nothing", async () => {
    render(<SaveCard session={rounds[0]} t={t} />);
    fireEvent.click(screen.getByRole("switch"));
    fireEvent.change(screen.getByLabelText(t.saveName), { target: { value: "Nani" } });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("blocked", "SecurityError"); });
    fireEvent.click(document.getElementById("save-go")!);
    expect((await screen.findByRole("alert")).textContent).toBe(t.onlyNo);
    expect(document.getElementById("save-kept")).toBeNull();
  });
});

describe("The family's page and the therapist's", () => {
  const start = () => { startOwn("Nani"); for (const s of rounds) add(s); };

  it("has nobody to invite and no link to send, and gives a copy of itself instead", async () => {
    start();
    history.replaceState(null, "", "/family");
    const files: Blob[] = [], picked = (name: string, text: string) => ({ target: { files: [Object.assign(new File([text], name), { text: async () => text })] } });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: (b: Blob) => { files.push(b); return "blob:x"; }, revokeObjectURL: () => {} }));
    render(<Family />);
    await opened();
    expect([...document.querySelectorAll("#steps li")].map((li) => li.getAttribute("data-step"))).toEqual(expect.not.arrayContaining(["share", "invite"]));
    await press(tabLink("Family"));
    // What it promises is true also for a page that was online before, and for a round somebody watches.
    expect(document.getElementById("only-here")!.textContent).toContain("This page is only on this deviceNothing on this page is sent, unless you let somebody watch a round.");
    expect(document.getElementById("invite")).toBeNull();
    expect(screen.queryByRole("button", { name: "Sign out on this device" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Take a copy" }));
    await waitFor(() => expect(files).toHaveLength(1));
    const file = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsText(files[0]); });
    await press(tabLink("Therapist"));
    expect(document.querySelector("#link a")!.getAttribute("href")).toBe("/doctor#here");
    expect(screen.queryByRole("button", { name: "Make a link" })).toBeNull();

    // Delete everything means this device, and says so.
    await press(tabLink("Family"));
    fireEvent.click(screen.getByRole("button", { name: "Delete everything" }));
    expect(screen.getByRole("dialog").textContent).toContain("from this device. Nobody else has them");
    fireEvent.change(document.getElementById("delete-confirm")!, { target: { value: "Nani" } });
    fireEvent.submit(document.getElementById("delete-panel")!);
    await waitFor(() => expect(document.getElementById("copy-file")).not.toBeNull());
    expect([kept(), getKey()]).toEqual([[], null]);

    // The copy brings it back.
    const box = document.getElementById("copy-file") as HTMLInputElement;
    fireEvent.change(box, picked("other.json", "{}"));
    expect((await screen.findByRole("alert")).textContent).toMatch(/^That isn’t a copy/);
    fireEvent.change(box, picked("purna-nani.json", file));
    await opened();
    expect(me().sessions).toHaveLength(rounds.length);
  });

  it("a copy isn't opened over a page that has come in the meantime: it says so, and opens that page instead", async () => {
    start();
    const file = everything(me(), [], doctor().sessions);
    localStorage.clear();
    history.replaceState(null, "", "/family");
    render(<Family />);
    startOwn("Dada");                                                            // in another tab
    fireEvent.change(document.getElementById("copy-file")!, { target: { files: [Object.assign(new File([file], "x.json"), { text: async () => file })] } });
    expect((await screen.findByRole("alert")).textContent).toBe("This device has a page now, so the copy wasn’t opened.");
    expect(document.getElementById("own-h")!.textContent).toBe("Dada’s page is on this device");
    expect([me().patient.name, me().sessions]).toEqual(["Dada", []]);
    await press(screen.getByRole("button", { name: "Open it" }));
    await opened("Dada");
  });

  it("says which notes came with a file, to the family and to the therapist, and that the page did", async () => {
    start();
    answer("POST", "/doctor/notes", { text: "Drive again whenever you like." });
    const file = everything(me(), [], doctor().sessions);
    localStorage.clear();
    openCopy(file);
    history.replaceState(null, "", "/family");
    const family = render(<Family />);
    await opened();
    expect(document.getElementById("new-note")!.textContent).toContain("Drive again whenever you like.From the file that was opened here. If it surprises you, ask the therapist first.");
    await press(tabLink("Therapist"));
    expect(document.querySelectorAll("#notes .note-file")).toHaveLength(1);
    expect(document.getElementById("notes-file")!.textContent).toBe("If it surprises you, ask the therapist first.");
    family.unmount();

    history.replaceState(null, "", "/doctor#here");
    const doc = render(<Doctor />);
    await screen.findByRole("heading", { level: 1, name: "Nani: Purna practice" });
    expect(document.getElementById("here-copied")!.textContent).toMatch(/^It was opened from a file on .+, and anyone can change a file\. Ask the family before you rely on what came with it\./);
    expect(document.querySelector("#notes-sent .note span")!.textContent).toMatch(/, from the file$/);
    expect((document.getElementById("progress-note") as HTMLTextAreaElement).value).toMatch(/^Purna home practice, Nani\. .+\. Opened from a file on .+\.\n/);
    doc.unmount();

    // Nothing of this on a page that was made here.
    localStorage.clear();
    start();
    answer("POST", "/doctor/notes", { text: "Mornings are better." });
    history.replaceState(null, "", "/doctor#here");
    render(<Doctor />);
    await screen.findByRole("heading", { level: 1, name: "Nani: Purna practice" });
    expect(document.body.textContent).not.toMatch(/from (a|the) file/);
  });

  it("is still there after another page was open on this device", async () => {
    start();
    localStorage.removeItem("purna.familyKey");
    history.replaceState(null, "", "/family");
    render(<Family />);
    expect((await screen.findByRole("heading", { name: "Nani’s page is on this device" })).id).toBe("own-h");
    await press(screen.getByRole("button", { name: "Open it" }));
    await opened();
    expect(getKey()).toBe(HERE);
  });

  it("the therapist reads it on the same device, and what they write and choose is on the family's page", async () => {
    start();
    history.replaceState(null, "", "/doctor#here");
    const doc = render(<Doctor />);
    await screen.findByRole("heading", { level: 1, name: "Nani: Purna practice" });
    expect(document.getElementById("here-banner")!.textContent).toMatch(/only on this device\. Nothing on it is sent unless the family lets somebody watch a round, and your notes stay here too/);
    expect(document.getElementById("view")!.textContent).not.toMatch(/This link works until|Rename or remove/);
    fireEvent.change(screen.getByLabelText("Add a note for the family"), { target: { value: "Mornings are better." } });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    await waitFor(() => expect(document.querySelector("#notes-sent .note")!.textContent).toContain("Mornings are better."));
    fireEvent.click(screen.getByRole("button", { name: "Choose it yourself" }));
    fireEvent.click(screen.getByRole("radio", { name: "Hard" }));
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Set the next round" })); });
    await waitFor(() => expect(me().plan?.preset).toBe("hard"));
    expect(localStorage.getItem("purna.clinic")).toBeNull();
    doc.unmount();

    history.replaceState(null, "", "/family#therapist");
    render(<Family />);
    await waitFor(() => expect(document.querySelector("#notes .note")!.textContent).toContain("Mornings are better."));
  });

  it("the address alone opens nothing on a device without one", async () => {
    history.replaceState(null, "", "/doctor#here");
    render(<Doctor />);
    expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe("See how they search at home");
    expect(setKey("x")).toBe(true);
  });
});
