// Starting with someone new at the bedside (lib/new-person.ts, components/clinic/new-person.tsx): one person after another on the
// same phone, nothing sent before the button, one page however often the line drops, and the family's key only until it's handed over.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readPeople } from "@/lib/clinic";
import { readHere } from "@/lib/here";
import { getReady, newcomer, noNewcomer } from "@/lib/new-person";
import { keepSettings, readSettings, USUAL } from "@/lib/play-settings";
import { savePlayed } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import { NewPersonDialog } from "@/components/clinic/new-person";
import { Result } from "@/components/purna/play/result";
import { addActive, readActive } from "@/lib/active";
import { setKey } from "@/lib/api";
import { Doctor } from "@/pages/Doctor";
import demoJson from "../web/public/demo/sessions.json";
import { setReducedMotion } from "./setup";

const demo = demoJson as unknown as SessionJson[], FAMILY = "F".repeat(43), LINK = "L".repeat(43);
const played = (id: string, minutesAgo: number, over: Partial<SessionJson> = {}): SessionJson => ({ ...demo[0], sessionId: id, comfort: "fine", startedAt: new Date(Date.now() - minutesAgo * 60_000).toISOString(), ...over });
const inTab = (...ss: SessionJson[]) => sessionStorage.setItem("purna.played", JSON.stringify(ss));
/** The server, as far as making a page goes. `down`: these addresses can't be reached. */
function server(down: string[] = []) {
  const calls: { path: string; auth: string; body: any }[] = [], json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status });
  let rounds: SessionJson[] = [], name = "";
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const path = url.replace("/api/v1", ""), auth = ((init?.headers as Record<string, string>)?.authorization ?? "").replace("Bearer ", ""), body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ path, auth, body });
    if (down.includes(path)) throw new TypeError("offline");
    if (path === "/sessions") { rounds = [body.session]; return json({ pairCode: "ABC DEF" }, 201); }
    if (path === "/pair") { name = body.name; return json({ familyKey: FAMILY, patient: { name } }); }
    if (path === "/me/import") { rounds.unshift(body.session); return json({ sessionId: body.session.sessionId }, 201); }
    if (path === "/me/shares") return json({ id: "sh", token: LINK, expiresAt: new Date(Date.now() + body.days * 864e5).toISOString() }, 201);
    return json({ patient: { name }, expiresAt: new Date(Date.now() + 90 * 864e5).toISOString(), sessions: rounds, total: rounds.length, notes: [], plan: null, noticed: [] });
  });
  return { calls, down };
}
const at = (hash: string) => history.replaceState(null, "", "/doctor" + hash), heading = () => document.getElementById("who")!.textContent, stored = () => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage });

vi.setConfig({ testTimeout: 30_000 });
beforeEach(() => { setReducedMotion(true); localStorage.clear(); sessionStorage.clear(); at(""); });
afterEach(() => { vi.unstubAllGlobals(); setReducedMotion(false); });

describe("before the first round", () => {
  it("asks for a name and their yes, then leaves nothing of the person before, and sends nothing", async () => {
    const { calls } = server(), go = vi.fn();
    // Yesterday's person missed the right, had learnt the rule, and played a round that nobody kept.
    keepSettings({ ...USUAL, side: "R", practice: false, cueMode: "light", view: "drawing", aloud: false });
    inTab(played("someone-else", 60));
    render(<NewPersonDialog open onClose={() => {}} go={go} />);
    const dialog = within(await screen.findByRole("dialog", { name: "Start with someone new" }));
    expect(document.getElementById("new-left")!.textContent).toMatch(/^A round played in this tab isn’t kept anywhere yet, and goes when you start\./);
    fireEvent.submit(document.getElementById("new-person")!);
    fireEvent.change(dialog.getByLabelText("Their name"), { target: { value: " Kamla " } });
    fireEvent.submit(document.getElementById("new-person")!);
    expect(go).not.toHaveBeenCalled();
    fireEvent.click(dialog.getByRole("checkbox", { name: /^They agree, or their family does/ }));
    fireEvent.click(dialog.getByRole("button", { name: "Play the first round" }));
    expect(go).toHaveBeenCalledWith("/play");
    expect(newcomer()).toMatchObject({ name: "Kamla", side: "L", agreed: true });
    expect(sessionStorage.getItem("purna.played")).toBeNull();
    expect(readSettings()).toMatchObject({ side: "L", practice: true, cueMode: "both", view: "drawing", aloud: false });
    expect(calls).toEqual([]);
  });
});

describe("after it", () => {
  it("makes their page with that round, joins them to the list, and keeps the family's key only until it's handed over", async () => {
    const { calls } = server();
    getReady({ name: "Kamla", side: "L", agreed: true }, Date.now() - 10 * 60_000);
    inTab(played("hers", 2), played("before-she-sat-down", 30));
    at("#played");
    render(<Doctor />);
    await waitFor(() => expect(heading()).toBe("Kamla"));
    expect(document.getElementById("demo-banner")).toBeNull();
    expect(document.getElementById("keep-rounds")).toBeNull();                              // only the one since she sat down
    expect(calls).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Make Kamla’s page" }));
    await screen.findByRole("heading", { name: "Now give the family Kamla’s page" });
    expect(calls.map((c) => c.path)).toEqual(["/sessions", "/pair", "/me/shares"]);
    expect(calls[0].body.session.sessionId).toBe("hers");
    expect(calls[2]).toMatchObject({ auth: FAMILY, body: { days: 90 } });
    // The therapist's own link is on the list. The family's key stands beside it, and this device isn't theirs.
    expect(readPeople()).toMatchObject([{ name: "Kamla", token: LINK, theirs: FAMILY }]);
    expect(localStorage.getItem("purna.familyKey")).toBeNull();
    expect(location.hash).toBe(`#p/${readPeople()[0].id}`);
    const copy = vi.fn();
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText: async (t: string) => copy(t) } });
    fireEvent.click(screen.getByRole("button", { name: "Copy the link" }));
    await waitFor(() => expect(copy).toHaveBeenCalledWith(`${location.origin}/join#k=${FAMILY}`));
    expect(document.querySelector("#hand-over")!.innerHTML).not.toMatch(/href="https?:/);     // the key is in nobody else's address
    fireEvent.click(screen.getByRole("button", { name: "They have it" }));
    await waitFor(() => expect(document.getElementById("hand-over")).toBeNull());
    await waitFor(() => expect(heading()).toBe("Kamla"));
    expect(stored()).not.toContain(FAMILY);
    expect(stored()).not.toContain("hers");
  });

  it("takes back a press too soon on They have it while the page is open, because the key is the only one, and never after", async () => {
    server();
    getReady({ name: "Kamla", side: "L", agreed: true }, Date.now() - 10 * 60_000);
    inTab(played("hers", 2));
    at("#played");
    const { unmount } = render(<Doctor />);
    fireEvent.click(await screen.findByRole("button", { name: "Make Kamla’s page" }));
    fireEvent.click(await screen.findByRole("button", { name: "They have it" }));
    await screen.findByRole("heading", { name: "The family has Kamla’s page" });
    expect(stored()).not.toContain(FAMILY);                                                  // nothing kept: only this page still knows it
    fireEvent.click(screen.getByRole("button", { name: "Show it again" }));
    expect(await screen.findByRole("img", { name: "The code that opens Kamla’s page" })).toBeTruthy();
    expect(readPeople()[0].theirs).toBe(FAMILY);                                             // and a closed tab doesn't lose it either
    fireEvent.click(screen.getByRole("button", { name: "They have it" }));
    await screen.findByRole("heading", { name: "The family has Kamla’s page" });
    unmount();
    render(<Doctor />);
    await screen.findByText(/^1 round/);
    expect(screen.queryByRole("button", { name: "Show it again" })).toBeNull();
    expect(document.body.innerHTML + stored()).not.toContain(FAMILY);
  });

  it("goes on where the line dropped, instead of making a second page", async () => {
    const { calls, down } = server(["/me/shares"]);
    getReady({ name: "Kamla", side: "L", agreed: true }, Date.now() - 10 * 60_000);
    inTab(played("hers", 2));
    at("#played");
    const { unmount } = render(<Doctor />);
    fireEvent.click(await screen.findByRole("button", { name: "Make Kamla’s page" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/^Couldn't reach Purna.+The round is safe in this tab\.$/);
    expect(readPeople()).toEqual([]);
    unmount();                                                                               // even after a reload
    down.length = 0;
    render(<Doctor />);
    fireEvent.click(await screen.findByRole("button", { name: "Make Kamla’s page" }));
    await screen.findByRole("heading", { name: "Now give the family Kamla’s page" });
    expect(calls.filter((c) => c.path === "/pair")).toHaveLength(1);
    expect(readPeople()).toHaveLength(1);
  });

  it("asks which rounds were theirs, so the one played to show them how stays off their page", async () => {
    const { calls } = server();
    getReady({ name: "Kamla", side: "L", agreed: true }, Date.now() - 10 * 60_000);
    inTab(played("hers-too", 1), played("hers", 3), played("the-therapist", 5));
    at("#played");
    render(<Doctor />);
    const rows = within(await waitFor(() => document.getElementById("keep-rounds")!)).getAllByRole("checkbox");
    fireEvent.click(rows[2]);
    fireEvent.click(screen.getByRole("button", { name: "Make Kamla’s page" }));
    await screen.findByRole("heading", { name: "Now give the family Kamla’s page" });
    expect(calls.filter((c) => c.body?.session).map((c) => c.body.session.sessionId)).toEqual(["hers", "hers-too"]);
  });

  it("only asks somebody who came to see their own round, and says who it was when it wasn't who was expected", async () => {
    server();
    inTab(played("mine", 2));
    at("#played");
    const { unmount } = render(<Doctor />);
    await screen.findByRole("heading", { name: "Is this someone you treat?" });
    expect(heading()).toBe("You");
    expect(document.getElementById("demo-banner")!.textContent).toMatch(/Nothing was sent to show this\.$/);
    fireEvent.click(screen.getByRole("button", { name: "Make their page" }));
    expect(screen.getByLabelText("Their name")).toBeTruthy();
    unmount();
    getReady({ name: "Kamla", side: "L", agreed: true }, Date.now() - 10 * 60_000);
    inTab(played("mine", 2));
    render(<Doctor />);
    fireEvent.click(await screen.findByRole("button", { name: "No, somebody else" }));
    await waitFor(() => expect(heading()).toBe("You"));
    expect(newcomer()).toBeNull();
  });

  it("on the list, says which family still has no page, and shows the code again; the first round still to play is there too", async () => {
    server();
    localStorage.setItem("purna.clinic", JSON.stringify([{ id: "kamla1", token: LINK, name: "Kamla", openedAt: "", theirs: FAMILY }]));
    getReady({ name: "Ramesh", side: "R", agreed: true });
    const fetchPage = fetch;
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => { const r = await fetchPage(url, init), d = await r.json(); return new Response(JSON.stringify({ ...d, patient: { name: "Kamla" }, sessions: [played("hers", 5)] }), { status: 200 }); });
    render(<Doctor />);
    expect(document.getElementById("next-up")!.textContent).toMatch(/^Ready for RameshThe first round is next\./);
    const row = await screen.findByRole("button", { name: /^Kamla.*Their family hasn’t got the page yet$/ });
    expect(document.body.textContent).toContain("One family hasn’t got its page yet. Forgetting everyone throws the only key to it away.");
    act(() => { fireEvent.click(row); });
    await screen.findByRole("heading", { name: "Now give the family Kamla’s page" });
    fireEvent.click(screen.getByRole("button", { name: "They have it" }));
    expect(readPeople()[0].theirs).toBeUndefined();
  });
});

describe("next week", () => {
  it("the therapist's own calendar can ask them to look, every week, with nobody's name in it: Purna sends no messages", async () => {
    server();
    localStorage.setItem("purna.clinic", JSON.stringify([{ id: "kamla1", token: LINK, name: "Kamla", openedAt: "" }]));
    const files: string[] = [], day = new Date().toLocaleDateString("en-GB", { weekday: "long" });
    vi.stubGlobal("Blob", class { constructor(parts: string[]) { files.push(parts.join("")); } });
    URL.createObjectURL = () => "blob:made-here";
    URL.revokeObjectURL = () => {};
    render(<Doctor />);
    fireEvent.click(await screen.findByRole("button", { name: `Every ${day}, in my calendar` }));
    expect(files[0].replace(/\r\n /g, "")).toContain(`RRULE:FREQ=WEEKLY;BYDAY=${day.slice(0, 2).toUpperCase()}\r\n`);
    expect(files[0].replace(/\r\n /g, "")).toContain(`URL:${location.origin}/doctor\r\n`);
    expect(files[0]).not.toMatch(/Kamla|LLLL/);
    expect(document.getElementById("every-week")!.textContent).toContain("Open the file, and your calendar asks to add it.");
  });
});

describe("after the first round", () => {
  const show = (s: SessionJson) => { inTab(s); return render(<Result session={s} comfort="fine" step={null} lang="en" known="Meena" calm onAgain={() => {}} table={null} missed={false} onTried={() => {}} onSee={() => {}} />); };
  it("leads back to her list, where the page is made: not to this phone's own page, and not to tomorrow", () => {
    setKey("k".repeat(43));                                            // her own family has a page on this phone
    addActive(700);                                                    // and somebody practised here for ten minutes before him
    getReady({ name: "Ramesh", side: "L", agreed: true });
    expect(readActive()).toBe(0);
    show(played("first", 0));
    const box = within(screen.getByRole("region", { name: "Now make Ramesh’s page" }));
    expect(box.getByRole("link", { name: "To your list" }).getAttribute("href")).toBe("/doctor#played");
    for (const id of ["save", "next-one", "play-stop", "play-today", "break-due"]) expect(document.getElementById(id), id).toBeNull();
    // Somebody else had tried it: then it's the usual card.
    fireEvent.click(box.getByRole("button", { name: "It wasn’t Ramesh" }));
    expect(newcomer()).toBeNull();
    expect(document.getElementById("back-to-list")).toBeNull();
    expect(document.getElementById("save")).toBeTruthy();
  });
  it("and says so as well when nothing was found: that tells a therapist something", () => {
    getReady({ name: "Ramesh", side: "L", agreed: true });
    const nothing = played("none", 0);
    show({ ...nothing, near: { ...nothing.near, leftHits: 0, rightHits: 0 } });
    expect(screen.getByRole("region", { name: "Now make Ramesh’s page" })).toBeTruthy();
  });
  it("that made them dizzy isn't remembered for the family whose page is on the same device", () => {
    setKey(FAMILY);
    getReady({ name: "Kamla", side: "L", agreed: true });
    savePlayed(played("hers", 1, { comfort: "dizzy" }), false);
    expect(readHere().dizzy).toBeUndefined();
    noNewcomer();
    savePlayed(played("theirs", 0, { comfort: "dizzy" }), false);
    expect(readHere().dizzy).toBeTruthy();
  });
  it("a family's own round is as it was", () => {
    show(played("ours", 0));
    expect(document.getElementById("back-to-list")).toBeNull();
    expect(document.getElementById("save")).toBeTruthy();
  });
});
