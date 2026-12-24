// The public pages: what each one says, the links that must keep working, and the parts people can touch.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ANSWERS, BERRIES, Notice } from "@/components/site/home/notice";
import { EXAMPLE_AT, LineTest, offBy } from "@/components/site/line-test";
import { pilotMail } from "@/components/site/pilot-form";
import { SiteProvider } from "@/components/site/site";
import { clearKey, setKey } from "@/lib/api";
import { FACTS, NAMED } from "@/lib/facts";
import { FEEDBACK } from "@/lib/feedback";
import { en } from "@/lib/site-text";
import { inHeadset, startHref } from "@/lib/start";
import { THEME_KEY } from "@/lib/theme";
import { UPDATES } from "@/lib/updates";
import { About } from "@/pages/About";
import { Brand } from "@/pages/Brand";
import { Devices } from "@/pages/Devices";
import { Families } from "@/pages/Families";
import { Home, movedTo } from "@/pages/Home";
import { NotFound } from "@/pages/NotFound";
import { Science } from "@/pages/Science";
import { Therapists } from "@/pages/Therapists";
import { Updates } from "@/pages/Updates";
import { setReducedMotion } from "./setup";

const show = (page: React.ReactNode) => render(<SiteProvider>{page}</SiteProvider>);

describe("The home page", () => {
  beforeEach(() => { clearKey(); setReducedMotion(true); history.replaceState(null, "", "/"); });
  afterEach(() => { setReducedMotion(false); vi.restoreAllMocks(); });

  it("opens with the plate, starts a round with one button, and says what it isn't", () => {
    show(<Home />);
    expect(screen.getByRole("heading", { level: 1, name: "He left half his plate." })).toBeTruthy();
    expect(document.getElementById("start")!.getAttribute("href")).toBe("/play");
    expect(screen.getAllByRole("link", { name: "Start a round" }).every((a) => a.getAttribute("href") === "/play")).toBe(true);
    expect(screen.getByRole("link", { name: "I’m a therapist" }).getAttribute("href")).toBe("/for-therapists");
    expect(document.getElementById("honest-label")!.textContent).toBe("A practice tool, not a medical device. First pilot in preparation.");
    expect(screen.getByRole("img", { name: en.hero.picture })).toBeTruthy();
    expect(within(document.getElementById("how")!).getAllByRole("img")).toHaveLength(3);
  });

  it("tells the whole story in words too, for anyone who doesn't see the film move", () => {
    show(<Home />);
    const story = document.getElementById("story")!;
    for (const line of en.hero.lines) expect(story.textContent).toContain(line);
    for (const what of [en.hero.eaten, en.hero.home]) expect(story.textContent).toContain(what);
    expect(document.documentElement.hasAttribute("data-film")).toBe(false);
  });

  it("names every device it's coming to, and says none of them is ready", () => {
    show(<Home />);
    const soon = document.getElementById("devices")!;
    for (const id of ["quest", "specs", "galaxy", "metaglasses"] as const) expect(within(soon).getByRole("radio", { name: new RegExp(en.devices.list[id].name.replace(/\s/g, "\\s")) })).toBeTruthy();
    expect(soon.textContent).toMatch(/waiting for their first test on the real thing/);
    expect(soon.textContent).not.toMatch(/ready today/i);
  });

  it("thanks only people who agreed to be named", () => {
    show(<Home />);
    const people = screen.getByRole("region", { name: en.people.h });
    for (const p of NAMED) expect(within(people).getByText(p.name)).toBeTruthy();
    expect(people.textContent).toContain(`${FACTS.emails} researchers and clinicians`);
    expect(people.textContent).toContain("not an endorsement");
  });

  it("keeps the links people already have in their emails working", () => {
    expect(movedTo("#families")).toBe("/for-families");
    expect(movedTo("#therapists")).toBe("/for-therapists");
    expect(movedTo("#code")).toBe("/family");
    expect(movedTo("#get")).toBe("/devices");
    expect(movedTo("#feedback")).toBe("/about#feedback");
    expect(movedTo("#research")).toBe("/docs/research");
    expect(movedTo("#try")).toBe("/play");
    expect(movedTo("#k=" + "K".repeat(43))).toBe("/family#k=" + "K".repeat(43));
    for (const here of ["", "#how", "#devices", "#truth", "#main", "#tell-me"]) expect(movedTo(here), here).toBeNull();
  });

  it("offers a family their own page once they have one", () => {
    const { unmount } = show(<Home />);
    expect(screen.getAllByRole("link", { name: "Open your page" })[0].getAttribute("href")).toBe("/family");
    unmount();
    setKey("K".repeat(43));
    show(<Home />);
    expect(screen.getByRole("link", { name: "Your page" }).getAttribute("href")).toBe("/family");
  });

  it("starts in the headset only inside a headset's browser, never on a phone", () => {
    expect(startHref("Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/39.2 Chrome/136.0 VR Safari/537.36")).toBe("/xr");
    expect(startHref("Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36")).toBe("/play");
    expect(inHeadset("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Version/19.0 Mobile/15E148 Safari/604.1")).toBe(false);
  });
});

describe("The breakfast test", () => {
  beforeEach(() => { vi.useFakeTimers(); setReducedMotion(true); });
  afterEach(() => { vi.useRealTimers(); setReducedMotion(false); });

  it("takes four things away while you count, then shows where they were", () => {
    show(<Notice />);
    expect(screen.getByRole("img", { name: en.notice.picture })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: en.notice.start }));
    expect(document.querySelector("[data-step]")!.getAttribute("data-step")).toBe("count");
    act(() => { vi.advanceTimersByTime(13_000); });
    expect(screen.getByText(en.notice.ask)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: String(BERRIES) }));
    expect(screen.getByText(en.notice.right)).toBeTruthy();
    expect(screen.getByText(en.notice.gone)).toBeTruthy();
    for (const name of Object.values(en.notice.names)) expect(screen.getByText(name)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: en.notice.again }));
    expect(screen.queryByText(en.notice.gone)).toBeNull();
  });
  it("offers the right answer once, and is as kind about a wrong one", () => {
    expect(ANSWERS.filter((a) => a === BERRIES)).toHaveLength(1);
    show(<Notice />);
    fireEvent.click(screen.getByRole("button", { name: en.notice.start }));
    act(() => { vi.advanceTimersByTime(13_000); });
    fireEvent.click(screen.getByRole("button", { name: String(ANSWERS.find((a) => a !== BERRIES)) }));
    expect(screen.getByText(en.notice.wrong)).toBeTruthy();
  });
});

describe("The line test", () => {
  it("measures how far a mark is from the middle, and to which side", () => {
    expect(offBy(0.5)).toEqual({ pct: 0, side: "right" });
    expect(offBy(0.6)).toEqual({ pct: 20, side: "right" });
    expect(offBy(0.45)).toEqual({ pct: 10, side: "left" });
    expect(offBy(EXAMPLE_AT).side).toBe("right");      // missing the left puts the middle too far right
  });

  it("works from the keyboard, shows both marks, and starts again", () => {
    render(<LineTest />);
    const line = screen.getByRole("slider", { name: "A line. Mark its middle." });
    for (let i = 0; i < 10; i++) fireEvent.keyDown(line, { key: "ArrowRight" });    // from 20% to 40%
    fireEvent.keyDown(line, { key: "Enter" });
    expect(screen.getByText("You’re 20% left of the middle.")).toBeTruthy();
    expect(screen.getByText(/feels sure it’s the middle/)).toBeTruthy();
    expect(document.querySelector(".line-them")).toBeTruthy();
    fireEvent.keyDown(line, { key: "ArrowRight" });
    expect(line.getAttribute("aria-valuenow")).toBe("40");      // a placed mark stays where it was put
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(document.querySelector(".line-them")).toBeNull();
  });
});

describe("The other public pages", () => {
  beforeEach(() => { clearKey(); setReducedMotion(true); });
  afterEach(() => { setReducedMotion(false); vi.unstubAllGlobals(); });

  it("families: what helps today, the first round, the emergency line, an example and two pages to print", () => {
    show(<Families />);
    expect(screen.getByRole("heading", { level: 1, name: "They aren’t ignoring you." })).toBeTruthy();
    expect(screen.getByRole("link", { name: en.families.example }).getAttribute("href")).toBe("/family#example");
    for (const x of en.families.help) expect(screen.getByRole("heading", { name: x.t })).toBeTruthy();
    expect(screen.getByRole("link", { name: en.families.helpSource }).getAttribute("href")).toMatch(/^https:\/\//);
    expect(within(document.getElementById("first")!).getAllByRole("listitem")).toHaveLength(4);
    expect(screen.getByText(/is an emergency. Call your local emergency number/)).toBeTruthy();
    expect(screen.getByRole("link", { name: en.families.card.cta }).getAttribute("href")).toBe("/print/fridge-card.pdf");
    expect(screen.getByRole("link", { name: en.families.line.cta }).getAttribute("href")).toBe("/print/starting-line.pdf");
  });

  it("therapists: the example, the briefing, and a pilot described as safety and comfort, not treatment", () => {
    show(<Therapists />);
    expect(screen.getByRole("heading", { level: 1, name: "See how they search when you’re not there." })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open the example" }).getAttribute("href")).toBe("/doctor#demo");
    expect(screen.getByRole("link", { name: "The five-minute briefing" }).getAttribute("href")).toBe("/docs/clinicians");
    const pilot = document.getElementById("pilot")!;
    expect(pilot.textContent).toMatch(/only with simulated players.*in preparation.*ethics committee.*not whether it treats anything/);
    expect(within(pilot).getByRole("link", { name: "Read the whole plan" }).getAttribute("href")).toBe("/pilot");
  });

  it("therapists: the pilot form writes an email in their own mail app, and sends nothing itself", () => {
    const m = pilotMail({ name: "Asha Rao", role: "Occupational therapist", place: "City Clinic", city: "Pune, India", about: "About ten people a month." });
    expect(m).toMatch(/^mailto:harshbhx@gmail\.com\?subject=/);
    const body = decodeURIComponent(m.split("body=")[1]);
    for (const x of ["Asha Rao", "Occupational therapist", "City Clinic", "Pune, India", "About ten people a month."]) expect(body).toContain(x);
    show(<Therapists />);
    expect(document.querySelector("#pilot form")!.getAttribute("action")).toBeNull();
  });

  it("science: every claim has a source, and it says where Purna stops and what comes next", () => {
    show(<Science />);
    expect(screen.getByRole("heading", { level: 1, name: "What we know, and what nobody knows yet." })).toBeTruthy();
    const rows = within(screen.getByRole("region", { name: "What the research says about practice" }));
    expect(rows.getAllByRole("link").length).toBeGreaterThanOrEqual(6);
    for (const a of rows.getAllByRole("link")) expect(a.getAttribute("href")).toMatch(/^https:\/\//);
    expect(document.body.textContent).toMatch(/tested so far only with simulated players/);
    expect(within(screen.getByRole("region", { name: "Five simulated players go first" })).getByRole("link").getAttribute("href")).toBe("/results");
    expect(within(screen.getByRole("region", { name: "The first pilot asks one thing" })).getByRole("link", { name: "See the plan" }).getAttribute("href")).toBe("/pilot");
  });

  it("devices: what runs today, any headset, a test of one's own, what's next, and whose products these are", () => {
    show(<Devices />);
    const { nowH, soonH, tryCta, any } = en.devicesPage;
    for (const name of [nowH, any.h, any.listH, soonH]) expect(screen.getByRole("heading", { level: 2, name })).toBeTruthy();
    expect(screen.getByRole("link", { name: tryCta }).getAttribute("href")).toBe("/xr?test");
    expect(screen.getByRole("link", { name: any.setup }).getAttribute("href")).toBe("/docs/headsets");
    // Every headset on the list was played on, and the page never says more than that it was simulated.
    const rows = within(document.querySelector<HTMLElement>("#played")!).getAllByRole("listitem");
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row.textContent).toMatch(/[1-9]\d* whole rounds?$/);
    expect(any.listH + any.foot + any.report.foot).toMatch(/simulator.*simulated.*simulated/);
    // A phone shows six and asks before it shows the rest: hidden by the width of the screen alone, so nothing else hides them.
    expect(rows.filter((r) => r.classList.contains("max-sm:hidden"))).toHaveLength(rows.length - 6);
    fireEvent.click(screen.getByRole("button", { name: `Show all ${rows.length}` }));
    expect(rows.filter((r) => r.classList.contains("max-sm:hidden"))).toEqual([]);
    expect(document.activeElement).toBe(rows[6]);
    expect(screen.queryByRole("button", { name: /^Show all/ })).toBeNull();
    expect(screen.getByText(/isn’t affiliated with or endorsed by any of them/)).toBeTruthy();
  });

  it("updates: newest first, each with a day", () => {
    const days = UPDATES.map((u) => u.day);
    expect(days).toEqual([...days].sort().reverse());
    show(<Updates />);
    // The newest stands open; each day after it is said once, with its entries folded under it.
    const [now, ...before] = UPDATES, folds = document.querySelectorAll("details");
    expect(screen.getByRole("heading", { level: 2, name: now.title })).toBeTruthy();
    expect([...folds].map((d) => d.querySelector("h3")!.textContent)).toEqual(before.map((u) => u.title));
    expect(document.querySelectorAll("main time")).toHaveLength(1 + new Set(before.map((u) => u.day)).size);
    folds.forEach((d) => { d.open = true; });
    for (const { link } of UPDATES) if (link) expect(screen.getAllByRole("link", { name: link.words }).map((a) => a.getAttribute("href"))).toContain(link.href);
  });

  it("brand: files to download, and words that promise nothing Purna can't keep", () => {
    show(<Brand />);
    const files = [...document.querySelectorAll<HTMLAnchorElement>("a[download]")].map((a) => a.getAttribute("href")!);
    expect(files).toEqual(expect.arrayContaining(["/logos/purna-brand.zip", "/logos/purna-logo.svg", "/logos/purna-logo-night.png"]));
    const text = document.getElementById("facts")!.textContent!;
    expect(text).toMatch(/not a medical device/);
    expect(text).not.toMatch(/proven|clinically|cure|patients love/i);
  });

  it("about: who makes it, and every piece of feedback, unnamed unless they agreed", () => {
    show(<About />);
    const list = document.getElementById("feedback-list")!;
    expect(list.children).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: `Show all ${FEEDBACK.length}` }));
    expect(list.children).toHaveLength(FEEDBACK.length);
    fireEvent.click(screen.getByRole("button", { name: "Show fewer" }));
    expect(list.children).toHaveLength(6);
    for (const f of FEEDBACK) expect(/Dr\. /.test(f.who), f.who).toBe(f.named);
  });

  it("not found: says so and points home", () => {
    show(<NotFound />);
    expect(screen.getByRole("heading", { level: 1, name: en.missing.h })).toBeTruthy();
    expect(screen.getByRole("link", { name: en.missing.home }).getAttribute("href")).toBe("/");
  });

  it("a link to one section of a page lands on it, though the page is drawn after it loads", () => {
    const seen: string[] = [];
    Element.prototype.scrollIntoView = function () { seen.push(this.id); };
    history.replaceState(null, "", "/devices#tell-me");
    show(<Devices />);
    expect(seen).toContain("tell-me");
    history.replaceState(null, "", "/about#not-a-section");
    show(<About />);
    expect(new Set(seen)).toEqual(new Set(["tell-me"]));
    delete (Element.prototype as Partial<Element>).scrollIntoView;
  });

  it("no public page mentions a contest's judges", () => {
    for (const page of [<Home key="h" />, <Families key="f" />, <Therapists key="t" />, <Science key="s" />, <Devices key="d" />, <About key="a" />, <Updates key="u" />]) {
      const { container, unmount } = show(page);
      expect(container.textContent).not.toMatch(/\bjudges\b|criterion|submission/i);
      unmount();
    }
  });
});

describe("Header and footer", () => {
  beforeEach(() => { clearKey(); localStorage.clear(); setReducedMotion(true); });
  afterEach(() => { document.documentElement.removeAttribute("data-theme"); localStorage.clear(); setReducedMotion(false); });

  it("marks the page you're on, and opens the same links as a menu on a phone", async () => {
    show(<Families />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: "For families" }).getAttribute("aria-current")).toBe("page");
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    const menu = await screen.findByRole("dialog", { name: "Menu" });
    expect(within(menu).getAllByRole("link").map((a) => a.textContent)).toEqual(["How it works", "For families", "For therapists", "Science", "Devices", "About", "Help", "Open your page", "Start a round"]);
  });

  it("the footer carries the safety lines and remembers light or dark", async () => {
    show(<Families />);
    const foot = screen.getByRole("contentinfo");
    expect(foot.textContent).toContain("Purna is a practice tool, not a medical device.");
    expect(foot.textContent).toContain("call your local emergency number now");
    fireEvent.click(within(foot).getByRole("radio", { name: "Dark" }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(localStorage.getItem(THEME_KEY)).toBe("dark");
    await waitFor(() => expect((within(foot).getByRole("radio", { name: "Dark" }) as HTMLInputElement).checked).toBe(true));
    fireEvent.click(within(foot).getByRole("radio", { name: "Light" }));
    expect(localStorage.getItem(THEME_KEY)).toBe("light");
  });
});
