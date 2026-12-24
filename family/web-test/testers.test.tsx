// Twenty minutes with someone over sixty: the page and the sheet. What would hurt: a task that gives its own answer away,
// paper that says something else than the page, directions to a button that isn't there, an email that loses what somebody
// wrote down, or somebody who's had a stroke being asked to try things out.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { qrPath } from "@/components/family/qr";
import { SiteProvider } from "@/components/site/site";
import { ALONE, ASK, FELT, INSTEAD, NOR, NOT, NUDGES, QUESTIONS, READY, SAY, TASKS, WAIT, WENT } from "@/components/testers/kit";
import { AGES, DEVICES, NOTHING, seenWords, SUBJECT } from "@/components/testers/tell";
import { waited } from "@/components/testers/thirty";
import { CONTACT, SITE } from "@/lib/facts";
import { EN, PLAY_EN } from "@/lib/words/en";
import { en } from "@/lib/site-text/en";
import { KIT, Testers } from "@/pages/Testers";
import { library } from "../scripts/markdown";
import { PAGES } from "../scripts/pages";
import { testersKit } from "../scripts/papers/testers";

const show = () => render(<SiteProvider><Testers /></SiteProvider>);
const plain = (s: string) => s.replace(/\s+/g, " ");
const main = () => plain(document.getElementById("main")!.textContent!);
const sheets = [...new DOMParser().parseFromString(testersKit(), "text/html").querySelectorAll(".page")], paper = sheets.map((s) => plain(s.textContent!));

describe("What to say and what to ask for", () => {
  it("never gives the answer away: no task uses the name of a button on the way", () => {
    const names = [PLAY_EN.start, PLAY_EN.settings, PLAY_EN.onTable, PLAY_EN.again, PLAY_EN.save, PLAY_EN.share, PLAY_EN.finish, PLAY_EN.hear, en.nav.start, en.nav.code, "Large and clear", "Hints"].filter(Boolean);
    expect(names.length).toBeGreaterThan(10);
    for (const t of TASKS) for (const n of names) expect(t.say.toLowerCase(), `“${t.say}” names “${n}”`).not.toMatch(new RegExp(`\\b${n.toLowerCase()}\\b`));
    expect(new Set(TASKS.map((t) => t.id)).size).toBe(6);
  });

  it("is the same on the page and on paper", () => {
    show();
    for (const x of [...SAY, ...TASKS.map((t) => t.say), ...ASK, ...QUESTIONS, ...NUDGES, ...INSTEAD.flatMap((i) => [i.dont, i.say])]) { expect(main(), x).toContain(x); expect(paper[0], x).toContain(x); }
    for (const x of READY) { expect(main().toLowerCase(), x).toContain(x.toLowerCase()); expect(paper[0], x).toContain(x); }
    for (const x of [...TASKS.map((t) => t.watch), ...FELT, ...WENT.map((w) => w.word), NOT, NOR, ALONE]) expect(paper[0], x).toContain(x);
    for (const x of [main(), paper[0]]) expect(x).toContain("two of five people trip over gets fixed before the next five sit down");
  });

  it("sends nobody to a button that isn't there", () => {
    show();
    for (const x of [main(), paper[0]]) expect(x).toMatch(new RegExp(`delete together what was saved:.* ${EN.tabs.family}, and at the very bottom ${EN.deleteAll}`));
  });

  it("promises that nothing about the person is published, because no committee has been asked", () => {
    show();
    expect(main()).toMatch(/Nothing about the person goes with it: not their words, not their age, not how they did\./);
    expect(main()).toMatch(/It isn’t research, and we publish nothing about the people who helped\. For that, an ethics committee would have to say yes first\./);
    expect(main()).not.toMatch(/issue on GitHub/);
  });

  it("isn't for anyone who's had a stroke, and says where to go instead", () => {
    show();
    const who = screen.getByRole("region", { name: "Ask someone honest" });
    expect(within(who).getByRole("link", { name: "the first pilot" }).getAttribute("href")).toBe("/pilot");
    expect(within(who).getByRole("link", { name: "start with what helps at home" }).getAttribute("href")).toBe("/for-families");
    expect(paper[0]).toContain("Anyone who’s had a stroke. Purna is made for them, but that’s for the first pilot, in preparation, with a doctor in charge.");
    for (const x of [main(), ...paper]) {
      expect(x).toMatch(/no names|won’t write down your name/i);
      expect(x).not.toMatch(/\bpatients?\b|\bgames?\b|\bsubjects?\b|pilot (is |now )?(underway|running|approved)|starting soon|—|→|·|!|\+91/i);
    }
    expect(paper.every((x) => x.includes("Purna is a practice tool, not a medical device."))).toBe(true);
  });
});

describe("How long is thirty seconds?", () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] }); });
  afterEach(() => { vi.useRealTimers(); });
  const lit = () => document.querySelectorAll(".tr-dot[data-lit]").length, press = (name: string) => fireEvent.click(screen.getByRole("button", { name })), wait = (s: number) => act(() => { vi.advanceTimersByTime(s * 1000); });

  it("shows how long you really waited, one dot for each second, and gives nothing away while you wait", () => {
    show();
    expect(document.querySelectorAll(".tr-dot")).toHaveLength(WAIT);
    press("Start counting");
    wait(17);
    expect([lit(), /\d/.test(document.querySelector("#thirty-h + p")!.textContent!)]).toEqual([0, false]);
    press("That’s thirty");
    expect(screen.getByText("That was 17 seconds. They’d have had 13 more to find it by themselves.")).toBeTruthy();
    expect(lit()).toBe(17);
    press("Try again");
    expect(lit()).toBe(0);
    wait(42);
    press("That’s thirty");
    expect([lit(), screen.getByText(/^That was 42 seconds/)]).toBeTruthy();
    expect(lit()).toBe(WAIT);
  });

  it("stops by itself after a minute", () => {
    show();
    press("Start counting");
    wait(61);
    expect(screen.getByText(waited(60))).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });
});

describe("Tell us what you saw", () => {
  const mail = () => new URL(screen.getByRole("link", { name: "Write the email" }).getAttribute("href")!);
  const body = () => mail().searchParams.get("body")!.replace(/\r\n/g, "\n");

  it("puts everything that was filled in into one email, and loses nothing on the way", () => {
    show();
    for (const r of [DEVICES[1], AGES[1]]) fireEvent.click(screen.getByRole("radio", { name: r }));
    const pick = (i: number, w: string) => fireEvent.click(within(screen.getByRole("group", { name: TASKS[i].did })).getByRole("radio", { name: w }));
    pick(0, "Alone"); pick(3, "With a nudge"); pick(5, "Alone"); pick(5, "Didn’t");
    for (const f of ["Annoyed", "Tired", "Dizzy", "Dizzy"]) fireEvent.click(screen.getByRole("checkbox", { name: f }));
    const words = "“Where do I press?”\n50% & more #1 = कहाँ?", first = "A bigger + clearer Done";
    fireEvent.change(screen.getByLabelText("Their words, and where they stopped"), { target: { value: words } });
    fireEvent.change(screen.getByLabelText("The one thing you’d change first"), { target: { value: first } });
    expect(mail().href.startsWith(`mailto:${CONTACT}?`)).toBe(true);
    expect(mail().searchParams.get("subject")).toBe(SUBJECT);
    expect(body()).toBe(["Someone in their seventies, on a tablet.", `1. ${TASKS[0].did}: alone\n4. ${TASKS[3].did}: with a nudge\n6. ${TASKS[5].did}: didn’t`, "Felt: tired, annoyed.", `Their words, and where they stopped:\n${words}`, `The one thing I’d change first:\n${first}`].join("\n\n"));
  });

  it("can be sent empty, copied instead, and never asks for a name", async () => {
    const copied: string[] = [];
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText: async (t: string) => { copied.push(t); } } });
    show();
    expect(body()).toBe("Their words, and where they stopped:\n\n\nThe one thing I’d change first:\n");
    fireEvent.click(screen.getByRole("radio", { name: DEVICES[0] }));
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Copy the words" })); });
    expect(copied).toEqual([seenWords({ ...NOTHING, device: DEVICES[0] })]);
    expect(copied[0].startsWith("On a phone.")).toBe(true);
    for (const el of screen.getAllByRole("textbox")) expect(document.querySelector(`label[for="${el.id}"]`)!.textContent).not.toMatch(/\bname\b/i);
    expect(screen.getByText("No names, please, and nothing about their health.")).toBeTruthy();
    vi.unstubAllGlobals();
  });
});

describe("Where it leads, and the paper", () => {
  it("has no link that goes nowhere", () => {
    const { container } = show(), known = new Set([...PAGES.map((p) => p.path), ...library().pages.map((p) => p.path)]);
    for (const a of container.querySelectorAll("main a[href]")) {
      const href = a.getAttribute("href")!, [path, id] = href.split("#");
      if (/^(https:\/\/|mailto:)/.test(href)) continue;
      if (!path) expect(!!document.getElementById(id), href).toBe(true);
      else expect(/\.\w+$/.test(path) ? existsSync(join(process.cwd(), "web/public", path)) : known.has(path), href).toBe(true);
    }
    expect(PAGES.find((p) => p.path === "/testers")?.card).toBe("testers");
    expect(existsSync(join(process.cwd(), "web/public/og/testers.jpg"))).toBe(true);
  });

  it("is the kit as it stands now: change the words, and it has to be printed again", () => {
    expect(readFileSync(join(process.cwd(), "scripts/papers/testers.sum"), "utf8").trim(), "Print it again: the command is at the top of scripts/papers/testers.print.ts").toBe(createHash("sha256").update(testersKit()).digest("hex"));
    const pdf = readFileSync(join(process.cwd(), "web/public", KIT)).toString("latin1");
    expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
    expect(pdf).toMatch(/\/MediaBox \[0 0 59[45](\.\d+)? 84[12](\.\d+)?\]/);
  });

  it("has room for a tick and for their words beside every task, thirty dots to count along, and a code that opens the form", () => {
    expect(sheets).toHaveLength(1);
    const rows = [...sheets[0].querySelectorAll("tbody tr")];
    expect(rows).toHaveLength(TASKS.length);
    for (const r of rows) expect([r.querySelectorAll("td.c i").length, r.querySelectorAll("td.w div").length]).toEqual([WENT.length, 1]);
    expect(sheets[0].querySelectorAll(".wait i")).toHaveLength(WAIT);
    expect(sheets[0].querySelector(".code path:last-child")!.getAttribute("d")).toBe(qrPath(`${SITE}/testers#tell`).d);
    show();
    expect(document.getElementById("tell")).toBeTruthy();
  });
});
