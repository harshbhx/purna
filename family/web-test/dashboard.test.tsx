// What a family can do on their page, against a fake server: say what they noticed, share with the therapist, invite,
// set a reminder, take everything away, and delete it.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { qrPath } from "@/components/family/qr";
import { clearKey, setKey } from "@/lib/api";
import { dayKey, daysFrom } from "@/lib/family";
import { fmtDate } from "@/lib/format";
import type { Me, NoticedKind } from "@/lib/types";
import { Family } from "@/pages/Family";
import { logLine } from "../../Assets/Scripts/Core/Report";
import { demo, fakeServer, json, KEY, meOf, opened, press, refusal, roundsUntil, tabLink, TOKEN, type Call } from "./fake-family";
import { setReducedMotion } from "./setup";

const rounds = roundsUntil(1), today = dayKey(new Date()), yesterday = dayKey(daysFrom(new Date(), -1));
const me = (over: Partial<Me> = {}) => () => meOf(rounds, over);
const puts = (calls: Call[]) => calls.filter((c) => c.method === "PUT").map((c) => c.body);
const tile = (name: string) => screen.getByRole("button", { name });
const pressed = (name: string) => tile(name).getAttribute("aria-pressed") === "true";
const said = () => document.getElementById("noticed-said")!.textContent;
async function open(at = "") {
  history.replaceState(null, "", "/family" + at);
  const page = render(<Family />);
  if (at) await screen.findByRole("heading", { level: 1 });
  else await opened();
  return page;
}

beforeEach(() => { localStorage.clear(); setKey(KEY); setReducedMotion(true); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); setReducedMotion(false); localStorage.clear(); });

describe("What did you notice today?", () => {
  it("a tap shows at once and saves the whole day with the family's key; another tap takes it back", async () => {
    const calls = fakeServer(me());
    await open();
    fireEvent.click(tile("Left food on one side"));
    expect(pressed("Left food on one side")).toBe(true);
    await waitFor(() => expect(said()).toBe("Saved."));
    expect(calls.find((c) => c.method === "PUT")).toMatchObject({ path: "/me/noticed", auth: `Bearer ${KEY}`, body: { day: today, kinds: ["plate"] } });
    fireEvent.click(tile("Left food on one side"));
    expect(pressed("Left food on one side")).toBe(false);
    await waitFor(() => expect(puts(calls)).toEqual([{ day: today, kinds: ["plate"] }, { day: today, kinds: [] }]));
  });

  it("a few taps in a row go together, and “nothing today” stands alone", async () => {
    const calls = fakeServer(me());
    await open();
    ["Missed pills", "Bumped or knocked something", "Missed words when reading"].map(tile).forEach((b) => fireEvent.click(b));
    await waitFor(() => expect(puts(calls)).toEqual([{ day: today, kinds: ["bumped", "reading", "pills"] }]));
    fireEvent.click(tile("Nothing today"));
    expect([pressed("Nothing today"), pressed("Missed pills")]).toEqual([true, false]);
    await waitFor(() => expect(puts(calls).pop()).toEqual({ day: today, kinds: ["none"] }));
    fireEvent.click(tile("Missed pills"));
    expect(pressed("Nothing today")).toBe(false);
    await waitFor(() => expect(puts(calls).pop()).toEqual({ day: today, kinds: ["pills"] }));
  });

  it("yesterday can still be filled in", async () => {
    const calls = fakeServer(me({ noticed: [{ day: yesterday, kinds: ["dressing"] }] }));
    await open();
    expect(pressed("Missed a sleeve or half the face")).toBe(false);
    fireEvent.click(screen.getByRole("radio", { name: "Yesterday" }));
    expect(screen.getByRole("heading", { name: "What did you notice yesterday?" })).toBeTruthy();
    expect(pressed("Missed a sleeve or half the face")).toBe(true);
    fireEvent.click(tile("Missed pills"));
    await waitFor(() => expect(puts(calls)).toEqual([{ day: yesterday, kinds: ["dressing", "pills"] }]));
  });

  it("offline, the tap stays, says so, survives closing the page, and goes out when the connection is back", async () => {
    let up = false;
    const calls = fakeServer(me(), [], { "PUT /me/noticed": (c) => { if (!up) throw new TypeError("offline"); return json(c.body); } });
    const page = await open();
    fireEvent.click(tile("Missed pills"));
    await waitFor(() => expect(said()).toMatch(/^Kept on this device for now/));
    expect(pressed("Missed pills")).toBe(true);
    page.unmount();
    await open();
    expect(pressed("Missed pills")).toBe(true);
    up = true;
    await act(async () => { window.dispatchEvent(new Event("online")); });
    await waitFor(() => expect(said()).toBe("Saved."));
    expect(puts(calls).pop()).toEqual({ day: today, kinds: ["pills"] });
    expect(localStorage.getItem("purna.here")).not.toContain("pills");
  });

  it("what waited is added to what someone else said about that day in the meantime", async () => {
    localStorage.setItem("purna.here", JSON.stringify({ of: KEY.slice(0, 8), unsent: { [today]: { plate: true, none: false } } }));
    const calls = fakeServer(me({ noticed: [{ day: today, kinds: ["pills"] }] }));
    await open();
    await waitFor(() => expect(puts(calls)).toEqual([{ day: today, kinds: ["plate", "pills"] }]));
  });

  it("a tap the server refuses goes back to the way it was, and says so", async () => {
    fakeServer(me({ noticed: [{ day: today, kinds: ["plate"] }] }), [], { "PUT /me/noticed": () => refusal("day must be within the last 60 days.", 400, "bad_day") });
    await open();
    fireEvent.click(tile("Missed pills"));
    expect(pressed("Missed pills")).toBe(true);
    await waitFor(() => expect(said()).toMatch(/^That didn’t save/));
    expect([pressed("Missed pills"), pressed("Left food on one side")]).toEqual([false, true]);
  });

  it("when the server is busy it waits instead of giving up", async () => {
    fakeServer(me(), [], { "PUT /me/noticed": () => refusal("Too many tries", 429, "slow_down") });
    await open();
    fireEvent.click(tile("Missed pills"));
    await waitFor(() => expect(said()).toMatch(/^Kept on this device/));
    expect(pressed("Missed pills")).toBe(true);
  });

  it("counts days over two weeks, and never adds them up into a score", async () => {
    fakeServer(me({ noticed: [{ day: today, kinds: ["plate", "pills"] }, { day: yesterday, kinds: ["plate"] }] }));
    await open();
    expect([...document.querySelectorAll("#noticed-lately li")].map((l) => l.textContent)).toEqual(["Left food on one side: 2 days", "Missed pills: 1 day"]);
    expect(document.getElementById("noticed")!.textContent).toContain("not a test");
  });
});

describe("The therapist", () => {
  it("makes a link for a week with a code to scan, keeps it on this device to show again, and stops it", async () => {
    const calls = fakeServer(me());
    await open("#therapist");
    fireEvent.click(screen.getByRole("button", { name: "Make a link" }));
    const url = `${location.origin}/doctor#t=${TOKEN}`;
    await waitFor(() => expect(document.querySelector("#share-new .linkbox")!.textContent).toBe(url));
    expect(document.activeElement!.textContent).toBe("Your link is ready");
    expect(calls.find((c) => c.path === "/me/shares")).toMatchObject({ method: "POST", auth: `Bearer ${KEY}`, body: { days: 7 } });
    expect(document.querySelector("#share-new [data-qr]")!.getAttribute("d")).toBe(qrPath(url).d);
    // How it's sent, and that nobody else's server hears of it: key-stays.test.tsx.
    expect(screen.getByRole("link", { name: "Email" }).getAttribute("href")).toMatch(/^mailto:\?subject=Nani/);
    // Away and back: it's still there to show at the appointment.
    await press(tabLink("Today"));
    await press(tabLink("Therapist"));
    expect(document.querySelector("#share-new .linkbox")!.textContent).toBe(url);
    screen.getByRole("button", { name: "Stop" }).focus();
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(await screen.findByText("Stopped. That link no longer works.")).toBeTruthy();
    expect(document.activeElement!.id).toBe("share-msg");            // its button went with it: this is what's read next
    expect(calls.some((c) => c.method === "DELETE" && c.path === "/me/shares/sh_1")).toBe(true);
    expect(document.getElementById("share-new")).toBeNull();
    expect(localStorage.getItem("purna.here")).not.toContain(TOKEN);
  });

  it("a link made on another phone can be stopped here, but its address isn't known here", async () => {
    fakeServer(me({ shares: [{ id: "sh_1", createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 3 * 86400000).toISOString() }] }));
    await open("#therapist");
    expect(document.getElementById("share-list")!.textContent).toContain("Made on another device");
    expect(document.getElementById("share-new")).toBeNull();
    expect(screen.getByRole("button", { name: "Stop" })).toBeTruthy();
  });

  it("a link works for as long as the family says, and for a month more when they say so later", async () => {
    const calls = fakeServer(me());
    await open("#therapist");
    expect(screen.getAllByRole("radio").map((r) => [r.closest("label")!.textContent, (r as HTMLInputElement).checked])).toEqual([["A week", true], ["A month", false], ["Three months", false]]);
    fireEvent.click(screen.getByRole("radio", { name: "A month" }));
    fireEvent.click(screen.getByRole("button", { name: "Make a link" }));
    await waitFor(() => expect(calls.find((c) => c.path === "/me/shares")!.body).toEqual({ days: 30 }));
    // The made-up server answers with a week, whatever was asked for: a month more than that is 37 days from now.
    const url = (await waitFor(() => { const b = document.querySelector("#share-new .linkbox"); expect(b).not.toBeNull(); return b!; })).textContent;
    fireEvent.click(screen.getByRole("button", { name: "One more month" }));
    const end = fmtDate(new Date(Date.now() + 37 * 86400000).toISOString(), { weekday: "long", day: "numeric", month: "long" }, "en");
    expect(await screen.findByText(`It works until ${end} now. The therapist can use the link they have.`)).toBeTruthy();
    expect(calls.find((c) => c.method === "PATCH")).toMatchObject({ path: "/me/shares/sh_1", body: { days: 37 }, auth: `Bearer ${KEY}` });
    expect(document.querySelector("#share-new .linkbox")!.textContent).toBe(url);
    expect(document.getElementById("share-list")!.querySelectorAll("li")).toHaveLength(1);
    // Another link, for somebody else, is a quiet button until it's wanted.
    expect(screen.queryByRole("radio")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Make another" }));
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "A month" }));
    expect(screen.getByRole("button", { name: "Make a link" })).toBeTruthy();
  });

  it("never offers a month more than the three a link can have", async () => {
    const at = (days: number) => new Date(Date.now() + days * 86400000).toISOString();
    fakeServer(me({ shares: [{ id: "long", createdAt: at(0), expiresAt: at(80) }, { id: "short", createdAt: at(0), expiresAt: at(59) }] }));
    await open("#therapist");
    expect([...document.querySelectorAll("#share-list li")].map((li) => [...li.querySelectorAll("button")].map((b) => b.textContent))).toEqual([["Stop"], ["One more month", "Stop"]]);
  });

  it("lets a link that ran out work again, so nobody has to send a new one", async () => {
    const calls = fakeServer(me({ ended: [{ id: "sh_1", createdAt: new Date(Date.now() - 9 * 86400000).toISOString(), expiresAt: new Date(Date.now() - 2 * 86400000).toISOString() }] }));
    await open("#therapist");
    expect(document.getElementById("share-list")).toBeNull();
    expect(document.getElementById("share-ended")!.textContent).toMatch(/^Links that have stoppedStopped on /);
    fireEvent.click(screen.getByRole("button", { name: "Let it work again" }));
    await waitFor(() => expect(document.getElementById("share-ended")).toBeNull());
    expect(calls.find((c) => c.method === "PATCH")!.body).toEqual({ days: 30 });
    expect(document.getElementById("share-list")!.textContent).toContain("Works until ");
  });

  it("shows the server's words when a link can't be made", async () => {
    fakeServer(me(), [], { "POST /me/shares": () => refusal("Too many links. Stop one first.", 429) });
    await open("#therapist");
    fireEvent.click(screen.getByRole("button", { name: "Make a link" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Too many links. Stop one first.");
  });

  it("their notes are a thread, the newest is on Today, and a new one is marked until it's been read", async () => {
    const notes = [{ id: "b", text: "Try two rounds on Friday.", createdAt: new Date(Date.now() - 3600_000).toISOString() }, { id: "a", text: "A good start.", createdAt: new Date(Date.now() - 9 * 86400000).toISOString() }];
    fakeServer(me({ notes }));
    await open();
    expect(document.querySelector("#new-note blockquote")!.textContent).toBe("Try two rounds on Friday.");
    expect(tabLink("Therapist").textContent).toContain("A note from the therapist");
    await press(tabLink("Therapist"));
    expect([...document.querySelectorAll("#notes .note p")].map((p) => p.textContent)).toEqual(notes.map((n) => n.text));
    await press(tabLink("Today"));
    expect(tabLink("Therapist").textContent).toBe("Therapist");
  });

  it("the round they chose next is said beside Start", async () => {
    fakeServer(me({ plan: { preset: "easy", hintDelayS: 4, setAt: new Date().toISOString(), side: "L" } }));
    await open();
    expect(document.getElementById("plan-note")!.textContent).toBe("The therapist chose your next round: Easy, a hint after 4 s.");
  });

  it("questions for the visit: tick some and copy only those", async () => {
    const writeText = vi.fn(async (_: string) => {});
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    fakeServer(me());
    await open("#therapist");
    fireEvent.click(screen.getByRole("button", { name: "Copy all five" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0][0].split("\n")).toHaveLength(5);
    fireEvent.click(screen.getByLabelText("When will you test again?"));
    fireEvent.click(screen.getByLabelText("Is it neglect, a problem with the visual field, or both?"));
    fireEvent.click(document.querySelector("#ask button")!);
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith("Is it neglect, a problem with the visual field, or both?\nWhen will you test again?"));
  });
});

describe("The family", () => {
  /** What the page hands to the browser's downloads. */
  function downloads() {
    const files: { name: string; text: Promise<string>; type: string }[] = [];
    let blob: Blob;
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: (b: Blob) => { blob = b; return "blob:x"; }, revokeObjectURL: () => {} }));
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) { files.push({ name: this.download, type: blob.type, text: new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsText(blob); }) }); });
    return files;
  }

  it("gives an invite that carries the key after the #, never where a server could see it, as a link and a code", async () => {
    fakeServer(me());
    await open("#family");
    fireEvent.click(screen.getByRole("button", { name: "Show the invite" }));
    const dialog = await screen.findByRole("dialog", { name: "Invite family" }), link = dialog.querySelector("#invite-link .linkbox")!.textContent!;
    expect(link).toBe(`${location.origin}/join#k=${KEY}`);
    expect(link).not.toContain("?");
    expect(within(dialog).getByRole("img", { name: /opens this page on another phone/ })).toBeTruthy();
  });

  it("makes a reminder for the days and time they pick, on this device", async () => {
    const calls = fakeServer(me()), files = downloads();
    await open("#family");
    fireEvent.click(screen.getByRole("checkbox", { name: "Friday" }));       // Monday, Wednesday and Friday to begin with
    fireEvent.change(screen.getByLabelText("Time"), { target: { value: "18:30" } });
    fireEvent.click(screen.getByRole("button", { name: "Add to my calendar" }));
    expect(files[0]).toMatchObject({ name: "purna.ics", type: "text/calendar;charset=utf-8" });
    const ics = await files[0].text;
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO,WE\r\n");
    expect(ics).toMatch(/DTSTART:\d{8}T183000\r\n/);
    expect(ics).toContain(`URL:${location.origin}/play`);
    expect(document.getElementById("remind-said")!.textContent).toMatch(/calendar file is ready/);
    for (const d of ["Monday", "Wednesday"]) fireEvent.click(screen.getByRole("checkbox", { name: d }));
    fireEvent.click(screen.getByRole("button", { name: "Add to my calendar" }));
    expect(document.getElementById("remind-said")!.textContent).toBe("Pick at least one day.");
    expect(files).toHaveLength(1);
    expect(calls.every((c) => c.method === "GET")).toBe(true);
  });

  it("downloads everything: a spreadsheet of every day, or every detail of every round, also what the page is too short for", async () => {
    // The page lists five of the nine rounds, and neither the older day nor the first note.
    const note = (id: string, text: string) => ({ id, text, createdAt: new Date().toISOString() }), newer = { day: today, kinds: ["plate", "pills"] as NoticedKind[] }, older = { day: "2026-01-05", kinds: ["person"] as NoticedKind[] };
    const all_ = me({ total: 9, noticed: [newer, older], notes: [note("n", "A good start."), note("n0", "The very first.")] })(), listed = { ...all_, sessions: all_.sessions.slice(0, 5), noticed: [newer], notes: all_.notes.slice(0, 1) };
    const calls = fakeServer(() => listed, rounds, { "GET /me/all": () => json(all_) }), files = downloads();
    await open("#family");
    fireEvent.click(screen.getByRole("button", { name: "Spreadsheet (CSV)" }));
    await waitFor(() => expect(files).toHaveLength(1));
    const csv = await files[0].text;
    expect(files[0].name).toBe(`purna-nani-${today}.csv`);
    expect(csv.trimEnd().split("\r\n")).toHaveLength(1 + 9 + 2 + 2);
    expect(csv).toContain("Left food on one side; Missed pills");
    expect(csv).toContain("The very first.");
    await waitFor(() => expect(document.getElementById("data-said")!.textContent).toBe("Downloaded."));
    fireEvent.click(screen.getByRole("button", { name: "Every detail (JSON)" }));
    await waitFor(() => expect(files).toHaveLength(2));
    const all = JSON.parse(await files[1].text);
    expect(all.rounds.map((s: { sessionId: string }) => s.sessionId)).toEqual(rounds.map((s) => s.sessionId));
    expect(all.noticed).toEqual([newer, older]);
    expect(all.notesFromTherapist).toHaveLength(2);
    expect(calls.filter((c) => c.path.startsWith("/me/sessions/"))).toHaveLength(9);
    expect(JSON.stringify(all)).not.toContain(KEY);
  });

  it("says so when it can't have everything, and saves no file that only looks whole", async () => {
    fakeServer(me(), rounds, { "GET /me/all": () => refusal("Something went wrong on our side.", 500, "server_error") });
    const files = downloads();
    await open("#family");
    for (const name of ["Spreadsheet (CSV)", "Every detail (JSON)"]) {
      fireEvent.click(screen.getByRole("button", { name }));
      await waitFor(() => expect(document.getElementById("data-said")!.textContent).toBe("Something went wrong on our side."));
      await waitFor(() => expect(screen.getByRole("button", { name })).toHaveProperty("disabled", false));
    }
    expect(files).toHaveLength(0);
  });

  it("says on Rounds that it lists the newest, and where the rest is, once there are more than it lists", async () => {
    fakeServer(me({ total: 312 }), rounds);
    await open("#rounds");
    expect(document.querySelector("main")!.textContent).toContain("These are the newest 9 of 312 rounds. To get them all, download the page under “Family”.");
    expect(document.querySelector("main")!.textContent).not.toContain("rounds since");
  });

  it("imports a Logger line, refuses anything else, and reloads", async () => {
    const calls = fakeServer(me());
    await open("#family");
    fireEvent.click(screen.getByRole("button", { name: "Add a round by hand" }));
    const dialog = await screen.findByRole("dialog", { name: "Add a round by hand" }), box = within(dialog).getByLabelText("Session line");
    fireEvent.change(box, { target: { value: "hello" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Import" }));
    expect(await within(dialog).findByText(/doesn’t look like a Purna session/)).toBeTruthy();
    expect(calls.some((c) => c.path === "/me/import")).toBe(false);
    const before = calls.filter((c) => c.path === "/me").length;
    fireEvent.change(box, { target: { value: "12:01:03 " + logLine(demo[0]) } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Import" }));
    expect(await within(dialog).findByText("Imported")).toBeTruthy();
    expect(calls.find((c) => c.path === "/me/import")!.body.session.sessionId).toBe(demo[0].sessionId);
    expect(calls.filter((c) => c.path === "/me").length).toBe(before + 1);
  });

  it("deletes only with the exact name, then goes back to the code form with nothing left on the device", async () => {
    const calls = fakeServer(me());
    await open("#family");
    fireEvent.click(screen.getByRole("button", { name: "Delete everything" }));
    const dialog = await screen.findByRole("dialog", { name: "Delete everything?" }), input = within(dialog).getByLabelText("Type “Nani” to confirm");
    fireEvent.change(input, { target: { value: "nani" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete everything" }));
    expect(await within(dialog).findByText("Type the name exactly as shown.")).toBeTruthy();
    fireEvent.change(input, { target: { value: "Nani" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete everything" }));
    expect(await screen.findByText(/^Everything is deleted/)).toBeTruthy();
    expect(calls.filter((c) => c.method === "DELETE" && c.path === "/me").map((c) => c.body)).toEqual([{ confirm: "nani" }, { confirm: "Nani" }]);
    expect(localStorage.length).toBe(0);
    expect(location.hash).toBe("");
  });

  it("signing out forgets the page on this device only", async () => {
    const calls = fakeServer(me());
    await open("#therapist");
    fireEvent.click(screen.getByLabelText("When will you test again?"));
    expect(localStorage.getItem("purna.here")).toContain("ask");
    await press(tabLink("Family"));
    fireEvent.click(screen.getByRole("button", { name: "Sign out on this device" }));
    // The link that opened it can still be in the browser's history, and only the person can clear that.
    expect(await screen.findByText(/^Signed out on this device\. Use your invite link to come back\. If this device isn’t yours, clear the browser’s history too/)).toBeTruthy();
    expect(localStorage.length).toBe(0);
    expect(calls.every((c) => c.method === "GET")).toBe(true);
  });

  it("another family on this device never sees what this one left behind", async () => {
    fakeServer(me());
    await open("#therapist");
    fireEvent.click(screen.getByRole("button", { name: "Make a link" }));
    await waitFor(() => expect(localStorage.getItem("purna.here")).toContain(TOKEN));
    clearKey();
    setKey("Z".repeat(43));
    const { readHere } = await import("@/lib/here");
    expect(readHere()).toEqual({});
  });
});
