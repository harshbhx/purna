// /family: the code form until there's a key, the example, a page after its very first round, its four tabs, and a round.
import { STRINGS } from "@/lib/i18n";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getKey, setKey } from "@/lib/api";
import { SiteProvider } from "@/components/site/site";
import type { SessionJson } from "@/lib/types";
import { Family } from "@/pages/Family";
import { back, demo, fakeServer, json, KEY, meOf, noon, opened, press, refusal, roundsUntil, tabLink } from "./fake-family";
import { setReducedMotion } from "./setup";

const started = () => { localStorage.clear(); setReducedMotion(true); history.replaceState(null, "", "/family"); };
const over = () => { vi.useRealTimers(); vi.unstubAllGlobals(); setReducedMotion(false); localStorage.clear(); };

describe("Getting to the page", () => {
  beforeEach(started);
  afterEach(over);

  it("asks for the code, and shows the server's message on a bad one", async () => {
    vi.stubGlobal("fetch", async () => refusal("We couldn't find that code. Check it on the glasses.", 404, "unknown_code"));
    render(<Family />);
    expect(screen.getByRole("heading", { level: 1, name: "Open your family’s page" })).toBeTruthy();
    // Two ways in, with the tab and the button by the names they have on the page; and no field that looks filled in already.
    expect(document.getElementById("invited")!.textContent).toContain(`press “${STRINGS.en.tabs.family}”, then “${STRINGS.en.family.show}”`);
    for (const name of ["Code", "What do you call them?"]) expect(screen.getByLabelText(name).getAttribute("placeholder")).toBeNull();
    expect(screen.getByLabelText("What do you call them?").getAttribute("aria-describedby")).toBe("pair-name-ex");
    // However somebody types it, all of the code fits: "7K3 P9W", or the way they had PETAL in front before.
    expect((screen.getByLabelText("Code") as HTMLInputElement).maxLength).toBeGreaterThanOrEqual("PETAL - 7K3 - P9W".length);
    fireEvent.click(screen.getByRole("button", { name: "Open the page" }));
    expect(screen.getByRole("alert").textContent).toMatch(/Type the code first/);
    fireEvent.change(screen.getByLabelText("Code"), { target: { value: "222 222" } });
    fireEvent.click(screen.getByRole("button", { name: "Open the page" }));
    expect(screen.getByRole("alert").textContent).toMatch(/Type what you call them/);
    fireEvent.change(screen.getByLabelText("What do you call them?"), { target: { value: "Papa" } });
    fireEvent.click(screen.getByRole("button", { name: "Open the page" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("We couldn't find that code. Check it on the glasses."));
  });

  it("opens a labelled example that asks nobody for anything, and leaves it again", async () => {
    vi.setSystemTime(noon());
    const calls = fakeServer(() => meOf([]));
    render(<Family />);
    await press(screen.getByRole("link", { name: "See an example first" }));
    await opened("Papa");
    expect(document.getElementById("demo-badge")!.textContent).toBe("Example");
    expect(document.getElementById("demo-note")!.textContent).toMatch(/made up/);
    expect(document.getElementById("start-round")!.getAttribute("href")).toBe("/play");
    // The rounds are made up, so they're this week's, and today's petal is lit.
    expect(document.querySelector("#week [data-today]")!.hasAttribute("data-lit")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Missed pills" }));
    expect(screen.getByRole("button", { name: "Missed pills" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("This is an example, so it isn’t saved.")).toBeTruthy();
    await press(tabLink("Therapist"));
    expect(location.hash).toBe("#example/therapist");
    expect(screen.queryByRole("button", { name: "Make a link" })).toBeNull();
    expect(screen.getByRole("link", { name: "See what a therapist sees" }).getAttribute("href")).toBe("/doctor#demo");
    await press(tabLink("Family"));
    expect(screen.queryByRole("button", { name: /Delete everything|Show the invite|Sign out/ })).toBeNull();
    await press(tabLink("Today"));
    await press(screen.getByRole("link", { name: "I have a code" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Open your family’s page" })).toBeTruthy();
    expect(location.hash).toBe("");
    expect(calls).toEqual([]);
    expect(localStorage.length).toBe(0);
  });

  it("opens the example straight from its link, on any tab", async () => {
    history.replaceState(null, "", "/family#example");
    const { unmount } = render(<Family />);
    await opened("Papa");
    unmount();
    history.replaceState(null, "", "/family#example/rounds");
    render(<Family />);
    expect(await screen.findByRole("heading", { level: 1, name: "Rounds" })).toBeTruthy();
    expect(document.querySelectorAll("#garden .session-card")).toHaveLength(demo.length);
  });

  it("with a key it opens; one the server doesn't know is kept, and it says so", async () => {
    setKey(KEY);
    const calls = fakeServer(() => meOf(roundsUntil(1)));
    const { unmount } = render(<Family />);
    await opened();
    expect(calls[0]).toMatchObject({ method: "GET", path: "/me", auth: `Bearer ${KEY}` });
    unmount();
    fakeServer(() => meOf([]), [], { "GET /me": () => refusal("x", 401, "bad_key") });
    render(<Family />);
    expect(await screen.findByRole("heading", { level: 1, name: "Your page didn’t open" })).toBeTruthy();
    expect(screen.queryByLabelText("Code")).toBeNull();
    expect(getKey()).toBe(KEY);
  });

  it("offline, it keeps the key and offers to try again, instead of asking for a code", async () => {
    setKey(KEY);
    let up = false;
    fakeServer(() => meOf(roundsUntil(1)), [], { "GET /me": () => { if (!up) throw new TypeError("offline"); return json(meOf(roundsUntil(1))); } });
    render(<Family />);
    expect(await screen.findByRole("heading", { level: 1, name: "We can’t reach Purna just now" })).toBeTruthy();
    expect(screen.queryByLabelText("Code")).toBeNull();
    expect(getKey()).toBe(KEY);
    up = true;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await opened();
  });
});

describe("After the very first round", () => {
  beforeEach(() => { started(); setKey(KEY); });
  afterEach(over);

  it("there's a lit petal, a flower, one sentence, and a short list that has started ticking itself off", async () => {
    const [first] = roundsUntil(0, 1), n = first.near;
    fakeServer(() => meOf([first]), [first]);
    render(<Family />);
    await opened();
    expect(document.getElementById("week-line")!.textContent).toBe("The first petal is lit.");
    expect(document.querySelectorAll("#week [data-lit]")).toHaveLength(1);
    expect(document.querySelectorAll("#week [data-day]")).toHaveLength(7);
    const round = within(document.getElementById("latest")!);
    expect(round.getByRole("heading", { name: "The first round" })).toBeTruthy();
    expect(round.getByText(`Found ${n.leftHits} of ${n.leftTotal} on the left and ${n.rightHits} of ${n.rightTotal} on the right.`)).toBeTruthy();
    expect(round.getByText("Practice result, not a diagnosis. Share it with your therapist.")).toBeTruthy();
    expect(document.getElementById("steps")!.textContent).toContain("1 of 5 done");
    expect(document.querySelector("[data-step=print] a")!.getAttribute("href")).toBe("/print/fridge-card.pdf");
    // Nobody has a link yet, so it doesn't claim that a therapist is reading.
    expect(document.getElementById("noticed")!.textContent).toContain("When you share this page");
  });

  it("says that nobody gets a message, and what to do when pills were missed", async () => {
    fakeServer(() => meOf(roundsUntil(0, 1), { shares: [{ id: "sh_9", createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 1e8).toISOString() }] }));
    render(<Family />);
    await opened();
    const noticed = document.getElementById("noticed")!, tap = (kind: string) => press(noticed.querySelector(`[data-kind=${kind}]`)!);
    await waitFor(() => expect(noticed.textContent).toContain("Purna doesn’t send anybody a message. The therapist sees it only when they open your page, so if it matters, call them."));
    await tap("plate");
    expect(document.getElementById("noticed-pills")).toBeNull();
    await tap("pills");
    expect(document.getElementById("noticed-pills")!.textContent).toBe("Don’t double the next dose. Call the pharmacist or the doctor today.");
    await tap("pills");
    expect(document.getElementById("noticed-pills")).toBeNull();
  });

  it("the list ticks what's been done, and can be put away for good", async () => {
    fakeServer(() => meOf(roundsUntil(0, 1), { shares: [{ id: "sh_9", createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 1e8).toISOString() }] }));
    const { unmount } = render(<Family />);
    await opened();
    await waitFor(() => expect(document.querySelector("[data-step=share]")!.hasAttribute("data-done")).toBe(true));
    fireEvent.click(document.querySelector("[data-step=print] a")!);
    expect(document.getElementById("steps")!.textContent).toContain("3 of 5 done");
    screen.getByRole("button", { name: "Put this list away" }).focus();
    fireEvent.click(screen.getByRole("button", { name: "Put this list away" }));
    expect(document.getElementById("steps")).toBeNull();
    await waitFor(() => expect(document.activeElement!.id).toBe("tab-h"));
    unmount();
    render(<Family />);
    await opened();
    expect(document.getElementById("steps")).toBeNull();
  });

  it("rounds says how many there are to go, and draws no chart", async () => {
    history.replaceState(null, "", "/family#rounds");
    fakeServer(() => meOf(roundsUntil(0, 1)));
    render(<Family />);
    expect(await screen.findByRole("heading", { name: "1 of 4 rounds before Purna compares" })).toBeTruthy();
    expect(screen.getByText("One round so far.")).toBeTruthy();
    expect(document.getElementById("trend")).toBeNull();
    expect(document.querySelectorAll("#garden .session-card")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Next round" }).getAttribute("href")).toBe("/play");
  });

  it("a new week is a new week, never a broken streak", async () => {
    fakeServer(() => meOf(roundsUntil(9, 1)));
    render(<Family />);
    await opened();
    expect(document.getElementById("week-line")!.textContent).toMatch(/^(A new week\.|No rounds yet this week\.)$/);
    expect(document.body.textContent).not.toMatch(/streak|missed a day|No practice since/i);
  });
});

describe("Tabs and rounds", () => {
  beforeEach(() => { started(); setKey(KEY); });
  afterEach(over);
  const rounds = roundsUntil(1);

  it("each tab has its own address, takes the focus to its title, and Back goes back", async () => {
    fakeServer(() => meOf(rounds), rounds);
    render(<Family />);
    await opened();
    expect(tabLink("Today").getAttribute("aria-current")).toBe("page");
    await press(tabLink("Rounds"));
    expect(location.hash).toBe("#rounds");
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name: "Rounds" }));
    expect(tabLink("Rounds").getAttribute("aria-current")).toBe("page");
    expect(document.title).toBe("Rounds: Nani’s practice, Purna");
    await press(tabLink("Family"));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Bring the family in");
    await back();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Rounds");
    await back();
    await opened();
  });

  it("from four rounds on: one sentence about the side they miss, a line, and any round's numbers in words", async () => {
    history.replaceState(null, "", "/family#rounds");
    fakeServer(() => meOf(rounds), rounds);
    render(<Family />);
    expect(await screen.findByRole("heading", { name: "Finding more on the left than at the start." })).toBeTruthy();
    expect(screen.getByText("8 of 18 in the first three rounds, 17 of 18 in the last three.")).toBeTruthy();
    expect(screen.getByText(/usual ups and downs\. It doesn’t say anything yet about daily life/)).toBeTruthy();
    const line = screen.getByRole("slider", { name: "Found in each round" });
    expect(line.getAttribute("aria-valuetext")).toContain("Found them all".slice(0, 5));
    expect(line.getAttribute("aria-valuenow")).toBe("9");
    fireEvent.keyDown(line, { key: "Home" });
    expect(line.getAttribute("aria-valuetext")).toContain("Found 2 of 6 on the left and 6 of 6 on the right.");
    fireEvent.keyDown(line, { key: "ArrowRight" });
    expect(line.getAttribute("aria-valuetext")).toContain("Found 3 of 6 on the left");
    expect(within(document.getElementById("trend")!).getByRole("link", { name: "See this round" }).getAttribute("href")).toBe(`#rounds/${rounds[7].sessionId}`);
    fireEvent.click(screen.getByRole("button", { name: "Show the numbers" }));
    expect(document.querySelectorAll("#numbers tbody tr")).toHaveLength(9);
  });

  it("the garden reads oldest to newest, and keeps a long one short until it's asked", async () => {
    history.replaceState(null, "", "/family#rounds");
    const many = Array.from({ length: 4 }, (_, k) => roundsUntil(1 + k * 14).map((s) => ({ ...s, sessionId: `${s.sessionId}_${k}` }))).flat();
    fakeServer(() => meOf(many), many);
    render(<Family />);
    fireEvent.click(await screen.findByRole("button", { name: "Show 12 earlier rounds" }));
    const ids = [...document.querySelectorAll("#garden .session-card")].map((a) => a.getAttribute("data-round"));
    expect(ids).toEqual(many.map((s) => s.sessionId).reverse());
  });

  it("a round opens over the page it was opened from, with its search, its lines and the therapist's numbers folded away", async () => {
    fakeServer(() => meOf(rounds), rounds);
    render(<Family />);
    await opened();
    const link = document.getElementById("see-latest")!;
    await press(link);
    expect(location.hash).toBe(`#rounds/${rounds[0].sessionId}`);
    const sheet = await screen.findByRole("dialog");
    expect(await within(sheet).findByRole("img", { name: /Table seen from above/ })).toBeTruthy();
    expect(sheet.querySelectorAll(".measure").length).toBeGreaterThanOrEqual(5);        // four, how it felt, and line halving that day
    expect(sheet.textContent).toContain("Felt fine");
    expect(sheet.textContent).toContain("not a diagnosis");
    expect(within(sheet).queryByText("Centre of Cancellation")).toBeNull();
    fireEvent.click(within(sheet).getByRole("button", { name: "Details for the therapist" }));
    expect(within(sheet).getByText("Centre of Cancellation")).toBeTruthy();
    // To the one before, and closing still goes back to Today, where it was opened.
    expect(within(sheet).getByRole("button", { name: "Later round" }).hasAttribute("disabled")).toBe(true);
    await press(within(sheet).getByRole("button", { name: "Earlier round" }));
    expect(location.hash).toBe(`#rounds/${rounds[1].sessionId}`);
    await press(within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), { timeout: 4000 });
    expect(location.hash).toBe("");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Nani’s practice");
    await waitFor(() => expect(document.activeElement).toBe(link));
  });

  it("a round opened from a link closes onto the rounds", async () => {
    history.replaceState(null, "", `/family#rounds/${rounds[2].sessionId}`);
    fakeServer(() => meOf(rounds), rounds);
    render(<Family />);
    await press(within(await screen.findByRole("dialog")).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(location.hash).toBe("#rounds");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Rounds");
  });

  it("one round can be deleted, after a second thought, and the page goes on without it", async () => {
    const [newest, ...rest] = rounds, here = () => [...document.querySelectorAll("#garden .session-card")].map((a) => a.getAttribute("data-round"));
    let up = false, gone = false;
    const calls = fakeServer(() => meOf(gone ? rest : rounds), rounds, { [`DELETE /me/sessions/${newest.sessionId}`]: () => { if (!up) return refusal("x", 500); gone = true; return new Response(null, { status: 204 }); } });
    const asked = () => calls.filter((c) => c.method === "DELETE").map((c) => c.auth);
    render(<Family />);
    await opened();
    await press(tabLink("Rounds"));
    await press(document.querySelector<HTMLElement>(`[data-round="${newest.sessionId}"]`)!);
    const sheet = await screen.findByRole("dialog"), button = (name: string) => within(sheet).getByRole("button", { name });
    fireEvent.click(button("Delete this round"));
    expect(document.activeElement!.textContent).toBe("It will be gone for everyone, the therapist too. This can’t be undone.");
    fireEvent.click(button("Cancel"));
    expect(document.activeElement).toBe(button("Delete this round"));
    fireEvent.click(button("Delete this round"));
    expect(asked()).toEqual([]);
    fireEvent.click(button("Delete this round"));                       // and now it's meant
    expect((await within(sheet).findByRole("alert")).textContent).toBe("That didn’t work. Check your connection and try again.");
    expect(here()).toContain(newest.sessionId);
    up = true;
    await press(button("Delete this round"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(here()).toEqual(rest.map((s) => s.sessionId).reverse()));
    expect(asked()).toEqual([`Bearer ${KEY}`, `Bearer ${KEY}`]);
    expect(location.hash).toBe("#rounds");
    await waitFor(() => expect(document.activeElement!.id).toBe("tab-h"));
  });

  it.each([["the cross", async (sheet: HTMLElement) => press(within(sheet).getByRole("button", { name: "Close" }))], ["Back", async () => back()]])(
    "a round that somebody has deleted on another phone says so, and %s takes it off the list", async (_, leave) => {
      const [newest, ...rest] = rounds, here = () => [...document.querySelectorAll("#garden .session-card")].map((a) => a.getAttribute("data-round"));
      let gone = false;
      const calls = fakeServer(() => meOf(gone ? rest : rounds), rest);
      render(<Family />);
      await opened();
      await press(tabLink("Rounds"));
      gone = true;                                                          // after this page was drawn
      await press(document.querySelector<HTMLElement>(`[data-round="${newest.sessionId}"]`)!);
      const sheet = await screen.findByRole("dialog");
      expect((await within(sheet).findByRole("alert")).textContent).toBe("Somebody in the family has deleted this round.");
      for (const name of ["Try again", "Delete this round"]) expect(within(sheet).queryByRole("button", { name })).toBeNull();
      expect(calls.filter((c) => c.path === `/me/sessions/${newest.sessionId}`)).toHaveLength(1);
      await leave(sheet);
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await waitFor(() => expect(here()).toEqual(rest.map((s) => s.sessionId).reverse()));
      await waitFor(() => expect(document.activeElement!.id).toBe("tab-h"));
    });

  it("a search that won't load says so and can be asked for again", async () => {
    const path = `GET /me/sessions/${rounds[0].sessionId}`;
    let up = false;
    fakeServer(() => meOf(rounds), rounds, { [path]: () => (up ? json({ session: rounds[0] }) : refusal("x", 500)) });
    render(<Family />);
    await opened();
    await press(document.getElementById("see-latest")!);
    const sheet = await screen.findByRole("dialog");
    expect((await within(sheet).findByRole("alert")).textContent).toBe("We couldn’t get this search.");
    up = true;
    fireEvent.click(within(sheet).getByRole("button", { name: "Try again" }));
    expect(await within(sheet).findByRole("img", { name: /Table seen from above/ })).toBeTruthy();
  });

  it("looks for news when it's looked at again, and a failed look changes nothing", async () => {
    let answer = () => json(meOf(rounds.slice(1)));
    fakeServer(() => meOf(rounds), rounds, { "GET /me": () => answer() });
    history.replaceState(null, "", "/family#rounds");
    render(<Family />);
    await screen.findByText(/^8 rounds since/);
    const now = Date.now(), look = () => act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
    const clock = vi.spyOn(Date, "now");
    answer = () => refusal("down", 500);
    clock.mockReturnValue(now + 120_000);
    await look();
    expect(screen.getByText(/^8 rounds since/)).toBeTruthy();
    answer = () => json(meOf(rounds));
    clock.mockReturnValue(now + 300_000);
    await look();
    expect(await screen.findByText(/^9 rounds since/)).toBeTruthy();
    clock.mockRestore();
  });
});

describe("Whether it's changing", () => {
  beforeEach(started);
  afterEach(over);
  /** Rounds a day apart, oldest first: how many of four on the left, and how it was played. */
  const rounds = (...each: [left: number, over?: Partial<SessionJson>, settings?: Partial<SessionJson["settings"]>][]) => each.map(([leftHits, more = {}, settings = {}], i): SessionJson => ({
    ...demo[0], sessionId: `c${i}`, startedAt: new Date(Date.now() - (each.length - i) * 86400000).toISOString(), lensVersion: "0.1.0-web", ...more,
    settings: { ...demo[0].settings, preset: "easy", ...settings }, near: { ...demo[0].near, leftHits, leftTotal: 4, rightHits: 4, rightTotal: 4, cuedFinds: undefined, ...more.near },
  })).reverse();
  const open = async (list: SessionJson[], lang = "en") => { cleanup(); setKey(KEY); localStorage.setItem("purna.lang", lang); history.replaceState(null, "", "/family#rounds"); fakeServer(() => meOf(list)); render(<SiteProvider><Family /></SiteProvider>); return (await waitFor(() => { const e = document.querySelector("#change, #of-four"); expect(e).not.toBeNull(); return e!; })).textContent!; };
  const up = [1, 1, 2, 2, 2, 3, 3, 3, 4, 4].map((n): [number] => [n]);

  it("never says more from the rounds before a headset came, nor sets their numbers beside the new ones", async () => {
    const headset = { lensVersion: "0.1.0-webxr" };
    expect(await open(rounds(...up))).toMatch(/^Finding more on the left than at the start\.4 of 12 in the first three rounds, 11 of 12 in the last three\./);
    const said = await open(rounds(...up, [0, headset], [1, headset], [0, headset]));
    expect(said).toMatch(/^No clear change on the left yet\.Nani’s/);
    expect(said).not.toMatch(/of 12/);
    expect(said).toContain("Only rounds played the same way are compared.");
  });
  it("says which rounds it counted, when the level has gone up since", async () => {
    const harder = (left: number): [number, Partial<SessionJson>, Partial<SessionJson["settings"]>] => [left, { near: { ...demo[0].near, leftHits: left, leftTotal: 6 } }, { preset: "standard" }];
    const then = [harder(4), harder(3), harder(4)] as const;
    expect(await open(rounds(...up, ...then))).toMatch(/^Finding more on the left than at the start\.4 of 12 .*11 of 12 in the last three\..*Only rounds played the same way are compared\. Here, that’s the ones at Easy\./);
    expect(await open(rounds(...up, ...then), "es")).toContain("Solo se comparan rondas hechas de la misma manera. Aquí, las de nivel fácil.");
  });
  it("counts toward four only the rounds that can be compared", async () => {
    const right = { side: "R" as const };
    expect(await open(rounds(...up, [4, {}, right]))).toMatch(/^1 of 4 rounds before Purna compares/);
    const stopped = { durationS: 1, near: { ...demo[0].near, leftHits: 0, leftTotal: 4, rightHits: 0, rightTotal: 4, endedBy: "finish" as const } };
    expect(await open(rounds([3], [0, stopped], [0, stopped], [3]))).toMatch(/^2 of 4 rounds before Purna compares/);
  });
});
