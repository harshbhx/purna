// The therapist's page: a family's link, the list of people it joins, one person's page, and what goes back to the family.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exampleToday, mark, readPeople, remember, savePeople, type ExampleClinic, type Person } from "@/lib/clinic";
import type { DoctorData, SessionJson } from "@/lib/types";
import { Doctor } from "@/pages/Doctor";
import clinicJson from "../web/public/demo/clinic.json";
import demoJson from "../web/public/demo/sessions.json";
import { setReducedMotion } from "./setup";

const demo = (demoJson as unknown as SessionJson[]).slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));
const clinic = exampleToday(clinicJson as unknown as ExampleClinic).people, rosa = clinic[1], tom = clinic[2];
const PAPA = "P".repeat(43), ROSA = "R".repeat(43), NEXT = "N".repeat(43), inDays = (n: number) => new Date(Date.now() + n * 864e5).toISOString();

/** What the server knows: who each link opens, or why it doesn't. */
type Link = Partial<DoctorData> & { name?: string; stopped?: boolean; down?: boolean };
function serve(links: Record<string, Link>) {
  const calls: { url: string; method: string; auth: string; body?: any }[] = [], json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status });
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const auth = ((init?.headers as Record<string, string>)?.authorization ?? "").replace("Bearer ", ""), method = init?.method ?? "GET", body = init?.body ? JSON.parse(String(init.body)) : undefined, d = links[auth];
    calls.push({ url, method, auth, body });
    if (d?.down) throw new TypeError("offline");
    if (!d) return json({ error: { code: "unauthorized", message: "This link isn’t right. Ask the family to send it again." } }, 401);
    if (d.stopped) return json({ error: { code: "expired", message: "This link has stopped working. The family can let it work again on their page, under Therapist, or send you a new one." } }, 410);
    if (url.endsWith("/doctor/plan")) { d.plan = method === "DELETE" ? null : { ...body, setAt: "2026-12-03T10:00:00.000Z" }; return json({ plan: d.plan, standing: null }, method === "DELETE" ? 200 : 201); }
    if (url.endsWith("/doctor/notes")) { d.notes = [{ id: `n${calls.length}`, text: body.text, createdAt: new Date().toISOString(), mine: true }, ...(d.notes ?? [])]; return json({ id: d.notes[0].id, createdAt: d.notes[0].createdAt }, 201); }
    if (method === "DELETE") { const id = url.split("/").pop(); d.notes = d.notes?.filter((n) => n.id !== id); return new Response(null, { status: 204 }); }
    return json({ patient: { name: d.name ?? "Papa" }, expiresAt: d.expiresAt ?? inDays(6), sessions: d.sessions ?? demo, total: d.total, notes: d.notes ?? [], plan: d.plan ?? null, noticed: d.noticed });
  });
  return calls;
}
const at = (hash: string) => history.replaceState(null, "", "/doctor" + hash);
/** Someone's page is open. (By its id: looking through roles is slow on a page this long.) */
const page = (name: string) => waitFor(() => expect(document.getElementById("who")?.getAttribute("aria-label")).toBe(`${name}: Purna practice`), { timeout: 15_000 });
const heading = () => document.getElementById("who")!.textContent;
const text = (id: string) => document.getElementById(id)?.textContent;
/** A window wide enough for the list to stand beside the page. */
function wide() {
  const narrow = window.matchMedia;
  vi.stubGlobal("matchMedia", (q: string) => ({ ...narrow(q), matches: q.includes("min-width: 1024px") || narrow(q).matches }));
}

vi.setConfig({ testTimeout: 30_000 });                     // the whole page, several times over in some tests
beforeEach(() => { setReducedMotion(true); localStorage.clear(); sessionStorage.clear(); });
afterEach(() => { vi.unstubAllGlobals(); setReducedMotion(false); });

describe("a link from a family", () => {
  it("is still in the address when Purna couldn't be reached, so opening it again works; a link that's wrong isn't", async () => {
    at("#t=" + PAPA);
    const links: Record<string, Link> = { [PAPA]: { down: true } };
    serve(links);
    const first = render(<Doctor />);
    await waitFor(() => expect(document.body.textContent).toContain("Couldn't reach Purna."));
    expect([location.hash, readPeople()]).toEqual(["#t=" + PAPA, []]);
    first.unmount();
    links[PAPA] = {};
    const again = render(<Doctor />);
    await page("Papa");
    expect(location.hash).toBe(`#p/${readPeople()[0].id}`);
    again.unmount();
    localStorage.clear();
    sessionStorage.clear();
    at("#t=" + "W".repeat(43));
    render(<Doctor />);
    await waitFor(() => expect(document.body.textContent).toContain("This link isn’t right."));
    expect(location.hash).toBe("");
  });

  it("opens on the answer; its key leaves the address, and this browser keeps the link and the name but no round", async () => {
    at("#t=" + PAPA);
    const calls = serve({ [PAPA]: {} });
    render(<Doctor />);
    await page("Papa");
    expect(calls).toEqual([{ url: "/api/v1/doctor", method: "GET", auth: PAPA, body: undefined }]);
    const [kept] = readPeople();
    expect(kept).toMatchObject({ token: PAPA, name: "Papa" });
    expect(location.hash).toBe(`#p/${kept.id}`);
    expect(document.body.innerHTML).not.toContain(PAPA);
    expect(localStorage.getItem("purna.clinic")).not.toContain(demo[0].sessionId);

    expect(text("answer")).toBe("Finding more on the left: 44% in the first 3 rounds, 94% in the last 3.");
    expect(text("span")).toMatch(/^9 rounds, .+ to .+\. Practising for the left side\. This link works until \w+, .+\.$/);
    expect(document.querySelectorAll("#first-look figure")).toHaveLength(2);
    expect(document.querySelectorAll("#findings-list > li").length).toBeGreaterThan(2);
    expect(document.querySelectorAll("#table tbody tr")).toHaveLength(9);
    // The parts of the page, in the order a therapist asks for them.
    expect(within(screen.getByRole("navigation", { name: "On this page" })).getAllByRole("button").map((b) => b.textContent)).toEqual(["Findings", "Search", "Over time", "Checks", "At home", "Next round", "Notes", "Take away", "Numbers"]);
  });

  it("says when there are more rounds than it lists, and who has them all", async () => {
    at("#t=" + PAPA);
    serve({ [PAPA]: { total: 312 } });
    render(<Doctor />);
    await page("Papa");
    expect(text("span")).toContain("These are the newest 9 of 312 rounds. The family’s own download has them all.");
  });

  it("sends a note and shows it with the ones before", async () => {
    at("#t=" + PAPA);
    const calls = serve({ [PAPA]: { notes: [{ id: "a", text: "Mornings are better.", createdAt: inDays(-3) }] } });
    render(<Doctor />);
    await page("Papa");
    const form = within(document.getElementById("note-form")!);
    fireEvent.click(form.getByRole("button", { name: "Save note" }));
    expect((await form.findByRole("alert")).textContent).toBe("Write a note first.");
    fireEvent.change(form.getByLabelText("Add a note for the family"), { target: { value: "  Try Hard on Friday. " } });
    fireEvent.click(form.getByRole("button", { name: "Save note" }));
    await waitFor(() => expect(form.getByRole("status").textContent).toBe("Saved. The family will see it on their page."));
    expect(calls.find((c) => c.url.endsWith("/notes"))!.body).toEqual({ text: "Try Hard on Friday." });
    expect(Array.from(document.querySelectorAll("#notes-sent .note")).map((n) => n.lastChild!.textContent)).toEqual(["Try Hard on Friday.", "Mornings are better."]);
  });

  it("takes back a note this link wrote, with its words in the box again, and offers that for nobody else's", async () => {
    at("#t=" + PAPA);
    const calls = serve({ [PAPA]: { notes: [{ id: "n0", text: "From another therapist.", createdAt: "2026-12-01T10:00:00.000Z" }] } }), box = () => document.getElementById("note") as HTMLTextAreaElement, form = () => within(document.getElementById("notes")!);
    render(<Doctor />);
    await page("Papa");
    expect(document.getElementById("note-back")).toBeNull();
    fireEvent.change(box(), { target: { value: "Meant for Rosa." } });
    fireEvent.click(form().getByRole("button", { name: "Save note" }));
    await waitFor(() => expect(text("notes-sent")).toContain("Meant for Rosa."));
    expect(box().value).toBe("");
    fireEvent.click(document.getElementById("note-back")!);
    await waitFor(() => expect(text("notes-sent")).not.toContain("Meant for Rosa."));
    expect(calls[calls.length - 1]).toMatchObject({ method: "DELETE", url: "/api/v1/doctor/notes/n2", auth: PAPA });
    expect(form().getByRole("status").textContent).toBe("Taken back. The family doesn’t see it any more. Its words are in the box, if you want to change them.");
    expect([box().value, text("notes-sent"), document.getElementById("note-back")]).toEqual(["Meant for Rosa.", expect.stringContaining("From another therapist."), null]);
  });

  it("says plainly when a link has stopped, or was never right, and keeps nothing", async () => {
    at("#t=" + PAPA);
    serve({ [PAPA]: { stopped: true } });
    const first = render(<Doctor />);
    expect((await screen.findByRole("alert")).textContent).toBe("This link has stopped working. The family can let it work again on their page, under Therapist, or send you a new one.");
    expect(location.hash).toBe("");
    first.unmount();
    at("#t=" + ROSA);
    render(<Doctor />);
    expect((await screen.findByRole("alert")).textContent).toBe("This link isn’t right. Ask the family to send it again.");
    expect(readPeople()).toEqual([]);
    expect(screen.getByLabelText("The link the family sent you")).toBeTruthy();
  });

  it("without a link, says how to get one, and opens the one that's pasted", async () => {
    at("");
    serve({ [ROSA]: { name: "Aunt Rosa", sessions: rosa.sessions } });
    render(<Doctor />);
    expect(heading()).toBe("See how they search at home");
    expect(screen.getByRole("link", { name: "Open an example" }).getAttribute("href")).toBe("/doctor#demo");
    expect(screen.queryByRole("alert")).toBeNull();
    const box = screen.getByLabelText("The link the family sent you");
    fireEvent.change(box, { target: { value: "https://purna.tech/family" } });
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("alert").textContent).toMatch(/^That isn’t a therapist’s link/);
    expect(box.getAttribute("aria-invalid")).toBe("true");
    fireEvent.change(box, { target: { value: `Here is her page: https://purna.tech/doctor#t=${ROSA} thanks!` } });
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    await page("Aunt Rosa");
    expect(text("span")).toContain("Practising for the right side.");
  });

  it("with no rounds yet, still lets the therapist choose the first one", async () => {
    at("#t=" + PAPA);
    serve({ [PAPA]: { sessions: [] } });
    render(<Doctor />);
    await page("Papa");
    expect(text("span")).toMatch(/^No rounds yet/);
    expect(document.getElementById("findings")).toBeNull();
    expect(document.getElementById("next-step")).toBeTruthy();
    expect(document.getElementById("note-form")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Print" })).toBeNull();
  });

  it("after one round, shows it and says how many Purna needs before it compares", async () => {
    at("#t=" + PAPA);
    serve({ [PAPA]: { sessions: demo.slice(-1) } });
    render(<Doctor />);
    await page("Papa");
    expect(text("trend")).toMatch(/^1 of 4 rounds before Purna compares\./);
    expect(document.querySelectorAll("#first-look figure")).toHaveLength(1);
    expect(document.getElementById("compare-on")).toBeNull();
    expect(document.querySelectorAll("#search figure")).toHaveLength(1);
  });
});

describe("the list of people", () => {
  /** A browser where these links have been opened before, in this order, and nothing is open now. `more`: links the server also knows. */
  function known(links: Record<string, Link>, more: Record<string, Link> = {}) {
    let list: Person[] = [];
    for (const [key, d] of Object.entries(links)) list = remember(list, key, { patient: { name: d.name ?? "Papa" }, expiresAt: inDays(6), sessions: d.sessions ?? demo }).people;
    savePeople(list.map((p, i) => ({ ...p, seen: mark((Object.values(links)[i].sessions ?? demo)[0].sessionId) })));
    at("");
    return serve(Object.assign(links, more));
  }
  const family = (): Record<string, Link> => ({ [PAPA]: {}, [ROSA]: { name: "Aunt Rosa", sessions: rosa.sessions } });

  it("on a phone comes first: a name, the last round and one thing to know; opening someone and going back", async () => {
    known(family());
    sessionStorage.setItem("purna.doctorToken", ROSA);
    render(<Doctor />);
    // The list, not whoever this tab had open last.
    expect(heading()).toBe("Your people");
    const row = await screen.findByRole("button", { name: /^Aunt Rosa/ });
    await waitFor(() => expect(row.textContent).toMatch(/Practised on 3 of the last 7 days, about 3 minutes in allFelt dizzy last time$/));
    fireEvent.click(row);
    await page("Aunt Rosa");
    expect(location.hash).toBe(`#p/${readPeople()[1].id}`);
    fireEvent.click(screen.getByRole("button", { name: "Everyone on your list" }));
    expect(heading()).toBe("Your people");
    expect(location.hash).toBe("");
  });

  it("renames someone for this therapist alone, and takes them off the list", async () => {
    const calls = known(family());
    render(<Doctor />);
    fireEvent.click(await screen.findByRole("button", { name: "Rename or remove Papa" }));
    let dialog = await screen.findByRole("dialog", { name: "Papa" });
    fireEvent.change(within(dialog).getByLabelText("What you call them"), { target: { value: "Mr B, bed 4" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await screen.findByRole("button", { name: /^Mr B, bed 4/ });
    expect(readPeople()[0]).toMatchObject({ name: "Papa", label: "Mr B, bed 4" });

    fireEvent.click(screen.getByRole("button", { name: "Rename or remove Mr B, bed 4" }));
    dialog = await screen.findByRole("dialog", { name: "Mr B, bed 4" });
    expect(dialog.textContent).toContain("The family’s own name for them is Papa.");
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove from this list" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: /^Mr B/ })).toBeNull());
    expect(readPeople().map((p) => p.name)).toEqual(["Aunt Rosa"]);
    // None of that is the family's business: nothing was sent.
    expect(calls.every((c) => c.method === "GET")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Forget everyone on this device" }));
    expect(localStorage.getItem("purna.clinic")).toBeNull();
    expect(heading()).toBe("See how they search at home");
  });

  it("keeps someone whose link has stopped, and next week's link opens the same person under the same name", async () => {
    const links = family();
    known(links);
    const [papa] = readPeople();
    localStorage.setItem("purna.clinic", JSON.stringify(readPeople().map((p) => (p.id === papa.id ? { ...p, label: "Mr B" } : p))));
    links[PAPA].stopped = true;
    at(`#p/${papa.id}`);
    const old = render(<Doctor />);
    expect((await screen.findByRole("alert")).textContent).toBe("This link has stopped working.");
    expect(heading()).toBe("Mr B");
    expect(document.getElementById("table")).toBeNull();
    old.unmount();

    links[NEXT] = {};
    at("#t=" + NEXT);
    render(<Doctor />);
    await page("Mr B");
    expect(location.hash).toBe(`#p/${papa.id}`);
    expect(readPeople()).toHaveLength(2);
    expect(readPeople()[0]).toMatchObject({ token: NEXT, name: "Papa", label: "Mr B" });
  });

  it("asks again about a link that had stopped, so the one they have works as soon as the family says so", async () => {
    const links = family();
    known(links);
    const [papa] = readPeople();
    links[PAPA].stopped = true;
    at(`#p/${papa.id}`);
    const first = render(<Doctor />);
    await screen.findByRole("alert");
    expect(readPeople()[0].stopped).toBe(true);
    // On the phone with the family, who press "Let it work again".
    const month = inDays(30);
    Object.assign(links[PAPA], { stopped: false, expiresAt: month });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await page("Papa");
    expect(readPeople()[0]).toMatchObject({ id: papa.id, token: PAPA, expiresAt: month });
    expect(readPeople()[0].stopped).toBeUndefined();
    first.unmount();

    // The same on a later visit, without pressing anything.
    localStorage.setItem("purna.clinic", JSON.stringify(readPeople().map((p) => (p.id === papa.id ? { ...p, stopped: true, expiresAt: inDays(-3) } : p))));
    at(`#p/${papa.id}`);
    render(<Doctor />);
    await page("Papa");
    expect(readPeople()[0].stopped).toBeUndefined();
  });

  it("no longer asks once nobody can let it work again", async () => {
    const links = family();
    known(links);
    const [papa] = readPeople();
    localStorage.setItem("purna.clinic", JSON.stringify(readPeople().map((p) => (p.id === papa.id ? { ...p, stopped: true, expiresAt: inDays(-32) } : p))));
    const calls = serve(links);
    at(`#p/${papa.id}`);
    render(<Doctor />);
    expect((await screen.findByRole("alert")).textContent).toBe("This link has stopped working.");
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    await act(async () => { await new Promise((ok) => setTimeout(ok, 50)); });
    expect(calls.map((c) => c.auth)).not.toContain(PAPA);
  });

  it("says who can't be reached, and tries again when asked", async () => {
    const links = family();
    known(links);
    links[ROSA].down = true;
    at(`#p/${readPeople()[1].id}`);
    render(<Doctor />);
    expect((await screen.findByRole("alert")).textContent).toMatch(/^Couldn't reach Purna/);
    links[ROSA].down = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await page("Aunt Rosa");
  });

  it("stands beside the page on a wide screen, and says who has a round the therapist hasn't seen", async () => {
    const links = family();
    links[PAPA].sessions = demo.map((s, i) => ({ ...s, startedAt: inDays(-1 - i), comfort: "fine" as const }));
    known(links);
    wide();
    links[PAPA].sessions = [{ ...demo[1], sessionId: "a-new-round", startedAt: inDays(0), comfort: "fine" }, ...links[PAPA].sessions];
    at(`#p/${readPeople()[1].id}`);
    render(<Doctor />);
    await page("Aunt Rosa");
    const rail = screen.getByRole("complementary", { name: "People" });
    expect(within(rail).getByRole("button", { name: /^Aunt Rosa/ }).getAttribute("aria-current")).toBe("true");
    await waitFor(() => expect(within(rail).getByRole("button", { name: /^Papa/ }).textContent).toMatch(/Practised on 7 of the last 7 days, about \d minutes in allNew round since you last looked$/));
    expect(screen.queryByRole("button", { name: "Everyone on your list" })).toBeNull();
    fireEvent.click(within(rail).getByRole("button", { name: /^Papa/ }));
    await page("Papa");
    // Another link, from the rail.
    fireEvent.click(within(rail).getByRole("button", { name: "Open a link" }));
    expect(await screen.findByRole("dialog", { name: "Open a link" })).toBeTruthy();
  });

  it("keeps the links opened in two tabs, whichever saves last, and follows the other tab", async () => {
    const links = family();
    at("#t=" + PAPA);
    serve(links);
    render(<Doctor />);
    await page("Papa");
    // Aunt Rosa's link opens in another tab, which knows nothing of this one's changes.
    const other = { id: "rosa99", token: ROSA, name: "Aunt Rosa", openedAt: "" };
    localStorage.setItem("purna.clinic", JSON.stringify([...readPeople(), other]));
    fireEvent.click(screen.getByRole("button", { name: "Rename or remove" }));
    fireEvent.change(await screen.findByLabelText("What you call them"), { target: { value: "Mr B" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await page("Mr B");
    expect(readPeople().map((p) => p.label ?? p.name)).toEqual(["Mr B", "Aunt Rosa"]);
    // Someone forgets everyone over there: this tab follows.
    localStorage.removeItem("purna.clinic");
    act(() => { window.dispatchEvent(new StorageEvent("storage", { key: "purna.clinic" })); });
    expect(heading()).toBe("See how they search at home");
    expect(sessionStorage.getItem("purna.doctorToken")).toBeNull();
  });

  it("follows Back to the list, and a link opened over the page to someone new", async () => {
    known(family(), { [NEXT]: { name: "Grandad Tom", sessions: tom.sessions } });
    at(`#p/${readPeople()[0].id}`);
    render(<Doctor />);
    await page("Papa");
    act(() => { at(""); window.dispatchEvent(new PopStateEvent("popstate")); });
    expect(heading()).toBe("Your people");
    act(() => { at("#t=" + NEXT); window.dispatchEvent(new HashChangeEvent("hashchange")); });
    await page("Grandad Tom");
    expect(readPeople().map((p) => p.name)).toEqual(["Papa", "Aunt Rosa", "Grandad Tom"]);
  });
});

describe("Back, with something open over the page", () => {
  it("closes it with the page it was asked on", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify(clinicJson), { status: 200 }));
    wide();
    at("#demo/jean");
    render(<Doctor />);
    await page("Nana Jean");
    fireEvent.click(screen.getByRole("button", { name: "Rename or remove Nana Jean" }));
    expect(screen.getByRole("dialog").textContent).toContain("Nana Jean");
    act(() => { at("#demo/papa"); window.dispatchEvent(new PopStateEvent("popstate")); });
    await page("Papa");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("the example clinic", () => {
  let calls: string[];
  beforeEach(() => { calls = []; vi.stubGlobal("fetch", async (url: string) => { calls.push(url); return new Response(JSON.stringify(clinicJson), { status: 200 }); }); });

  it("lists four simulated players, each with their own signal, and keeps none of them", async () => {
    at("#demo");
    render(<Doctor />);
    expect(heading()).toBe("Example clinic");
    await screen.findByRole("button", { name: /^Papa/ });
    // An open reason comes first. Aunt Rosa's has been dealt with: her therapist has written since.
    expect(Array.from(document.querySelectorAll(".cp-signal")).map((s) => s.textContent)).toEqual(["No round for 6 days", "Link stops in 2 days", "Felt dizzy last timeNote sent yesterday", "Found 5 of 6 on the left last time"]);
    expect(text("today")).toMatch(/^2 of 4 have an open reason to look today\. Four simulated players, not real people/);
    expect(calls).toEqual(["/demo/clinic.json"]);
    expect(localStorage.getItem("purna.clinic")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /^Nana Jean/ }));
    await page("Nana Jean");
    expect(location.hash).toBe("#demo/jean");
    expect(text("answer")).toBe("Finds everything on both sides, but takes longer on the left.");
  });

  it("says it's an example on every page, and sends nothing", async () => {
    at("#demo/rosa");
    render(<Doctor />);
    await page("Aunt Rosa");
    expect(text("demo-banner")).toBe("An example: rounds by a simulated player, not a real person. Nothing you do here is saved.");
    // Her therapist set the next round after she felt dizzy.
    expect(text("next-step")).toMatch(/^Set by you on .+: Easy, /);
    const form = within(document.getElementById("plan-form")!);
    expect(form.getByText(/In the last sound check they placed 3 of 3 bells on the left and 1 of 3 on the right, and heard 2 on the wrong side\. It suggests beam only\./)).toBeTruthy();
    fireEvent.click(form.getByRole("radio", { name: "Standard" }));
    fireEvent.click(form.getByRole("button", { name: "Update the next round" }));
    expect((await form.findByRole("status")).textContent).toMatch(/^Example only, not saved\. The next round would be Standard, beam only, /);
    fireEvent.change(screen.getByLabelText("Add a note for the family"), { target: { value: "Rest tomorrow." } });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    expect(await screen.findByText("Example only, not sent. The family would see it on their page.")).toBeTruthy();
    expect(document.querySelector("#notes-sent .note")!.textContent).toContain("Rest tomorrow.");
    expect(calls).toEqual(["/demo/clinic.json"]);
  });

  it("on a wide screen shows everyone at a glance, those with a reason to look first, beside the list", async () => {
    wide();
    at("#demo");
    render(<Doctor />);
    const rail = within(screen.getByRole("complementary", { name: "People" })), table = await screen.findByRole("table", { name: /^Everyone on your list/ });
    expect(rail.getByRole("button", { name: "Everyone at a glance" }).getAttribute("aria-current")).toBe("true");
    const rows = within(table).getAllByRole("row").slice(1).map((r) => r.textContent);
    expect(rows.map((r) => /^(Aunt Rosa|Grandad Tom|Nana Jean|Papa)/.exec(r!)?.[0])).toEqual(["Grandad Tom", "Nana Jean", "Aunt Rosa", "Papa"]);
    expect(rows[3]).toBe("PapaFinding more on the left: 28% in the first 3 rounds, 78% in the last 3.9 days, about 8 minutesFound 5 of 6 on the left last time");
    fireEvent.click(within(table).getByRole("button", { name: "Grandad Tom" }));
    await page("Grandad Tom");
    expect(location.hash).toBe("#demo/tom");
    fireEvent.click(rail.getByRole("button", { name: "Everyone at a glance" }));
    expect(heading()).toBe("Example clinic");
    expect(location.hash).toBe("#demo");
  });

  it("shows a round in the search from its date, its finding or its flower, beside the first one", async () => {
    at("#demo/papa");
    render(<Doctor />);
    await page("Papa");
    const shown = () => (document.getElementById("show-round") as HTMLSelectElement).value, ids = clinic[0].sessions.map((s) => s.sessionId);
    expect(shown()).toBe(ids[0]);
    expect((document.getElementById("compare-round") as HTMLSelectElement).value).toBe(ids[ids.length - 1]);
    fireEvent.click(document.querySelectorAll("#table .open-session")[2]);
    expect(shown()).toBe(ids[2]);
    expect(document.querySelector("#table tr[aria-current]")!.textContent).toContain(document.querySelectorAll("#table .open-session")[2].textContent!);
    fireEvent.click(document.querySelectorAll(".cr-round")[4]);
    expect(shown()).toBe(ids[ids.length - 5]);
    fireEvent.click(document.querySelector("#findings-list .see-finding")!);
    expect(ids).toContain(shown());
    fireEvent.click(document.getElementById("compare-on")!);
    expect(document.querySelectorAll("#search figure")).toHaveLength(1);
  });

  it("leaves out the rounds that felt tired or dizzy when asked", async () => {
    at("#demo/rosa");
    render(<Doctor />);
    await page("Aunt Rosa");
    const dots = () => document.querySelectorAll("#trend figure:first-of-type circle").length, before = dots();
    expect(before).toBe(16);
    fireEvent.click(screen.getByLabelText("Leave out rounds that felt tired or dizzy"));
    expect(dots()).toBe(10);
  });

  it("prints one page: the answer, the findings, the numbers, the plan and what Purna is not", async () => {
    const printed: string[] = [];
    vi.stubGlobal("print", () => printed.push(document.getElementById("summary-sheet")!.textContent!));
    at("#demo/rosa");
    render(<Doctor />);
    await page("Aunt Rosa");
    expect(document.getElementById("summary-sheet")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Print the report" }));
    await waitFor(() => expect(printed).toHaveLength(1));
    for (const words of ["Home practice report for spatial neglect", "Aunt Rosa", "Practising for the right side, played by a simulated player", "Example: rounds by a simulated player, not a real person.", "Misses more on the right.", "Right side found50%", "Easy level, right side, beam only, hint after 6 s, following their pace", "fine 6, tired 2, dizzy 1", "Practised on 6 of the last 14 days", "Felt dizzy last time. Note sent yesterday.", "Missed words when reading on 5 of 9 days with a note", "a difference may be chance", "Practice record, not a diagnosis.", "not a medical device"]) expect(printed[0]).toContain(words);
    expect(printed[0]).not.toMatch(/−0(\.0+)?[%°]?(?![.\d])/);
    await waitFor(() => expect(document.getElementById("summary-sheet")).toBeNull());
    expect(document.body.classList.contains("printing-summary")).toBe(false);
  });
});

describe("a browser that keeps nothing", () => {
  it("still opens the link, and the same person after a reload", async () => {
    const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, k: string, v: string) { if (this === localStorage) throw new Error("blocked"); Object.defineProperty(this, k, { value: v, configurable: true, enumerable: true, writable: true }); });
    at("#t=" + PAPA);
    serve({ [PAPA]: {} });
    const { unmount } = render(<Doctor />);
    await page("Papa");
    expect(readPeople()).toEqual([]);
    unmount();
    render(<Doctor />);
    await page("Papa");
    blocked.mockRestore();
  });
});

describe("the rounds played in this tab", () => {
  it("shows them as “You”, asks nothing of the server, and offers no list", async () => {
    const asked = vi.fn();
    vi.stubGlobal("fetch", asked);
    sessionStorage.setItem("purna.played", JSON.stringify([demo[0]]));
    at("#played");
    render(<Doctor />);
    await page("You");
    expect(text("demo-banner")).toMatch(/Nothing was sent to show this\.$/);
    expect(screen.queryByRole("button", { name: "Everyone on your list" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Rename or remove" })).toBeNull();
    expect(asked).not.toHaveBeenCalled();
    expect(localStorage.getItem("purna.clinic")).toBeNull();
  });
});
