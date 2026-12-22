// The public pages: what each one says, the links that must keep working, and the parts people can touch.
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EXAMPLE_AT, LineTest, offBy } from "@/components/site/line-test";
import { SiteProvider } from "@/components/site/site";
import { clearKey, setKey } from "@/lib/api";
import { FACTS, NAMED } from "@/lib/facts";
import { FEEDBACK } from "@/lib/feedback";
import { en } from "@/lib/site-text";
import { inHeadset, startHref } from "@/lib/start";
import { THEME_KEY } from "@/lib/theme";
import { About } from "@/pages/About";
import { Devices } from "@/pages/Devices";
import { Families } from "@/pages/Families";
import { Home, movedTo } from "@/pages/Home";
import { NotFound } from "@/pages/NotFound";
import { Therapists } from "@/pages/Therapists";
import { setReducedMotion } from "./setup";

const show = (page: React.ReactNode) => render(<SiteProvider>{page}</SiteProvider>);

describe("The home page", () => {
  beforeEach(() => { clearKey(); setReducedMotion(true); history.replaceState(null, "", "/"); });
  afterEach(() => { setReducedMotion(false); vi.restoreAllMocks(); });

  it("says what it is, starts a round with one button, and says what it isn't", () => {
    show(<Home />);
    expect(screen.getByRole("heading", { level: 1, name: "Look left." })).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "Start now" }).every((a) => a.getAttribute("href") === "/play")).toBe(true);
    expect(document.getElementById("honest-label")!.textContent).toBe("A practice tool, not a medical device. Not yet tried with patients.");
    expect(screen.getByRole("img", { name: en.hero.picture })).toBeTruthy();
    expect(within(document.getElementById("how")!).getAllByRole("img")).toHaveLength(3);
  });

  it("names every device it's coming to, and says none of them is ready", () => {
    show(<Home />);
    const soon = document.getElementById("devices")!;
    for (const name of ["Meta Quest 3 and\u00a03S", "Snap SPECS", "Samsung Galaxy\u00a0XR", "Meta VR Glasses"]) expect(within(soon).getByRole("heading", { name })).toBeTruthy();
    expect(within(soon).getByText("Coming soon")).toBeTruthy();
    expect(soon.textContent).toMatch(/Waiting for its first test on a real headset/);
  });

  it("thanks only people who agreed to be named", () => {
    show(<Home />);
    const people = document.getElementById("people")!;
    for (const p of NAMED) expect(within(people).getByText(p.name)).toBeTruthy();
    expect(people.textContent).toContain(`${FACTS.emails} researchers and clinicians in ${FACTS.countries} countries`);
    expect(people.textContent).toContain("That isn’t an endorsement");
  });

  it("keeps the links people already have in their emails working", () => {
    expect(movedTo("#families")).toBe("/for-families");
    expect(movedTo("#therapists")).toBe("/for-therapists");
    expect(movedTo("#code")).toBe("/family");
    expect(movedTo("#get")).toBe("/devices");
    expect(movedTo("#feedback")).toBe("/about#feedback");
    expect(movedTo("#research")).toBe("/docs#research");
    expect(movedTo("#try")).toBe("/play");
    expect(movedTo("#k=" + "K".repeat(43))).toBe("/family#k=" + "K".repeat(43));
    for (const here of ["", "#how", "#devices", "#people", "#truth", "#main"]) expect(movedTo(here), here).toBeNull();
  });

  it("offers a family their own page once they have one", () => {
    const { unmount } = show(<Home />);
    expect(screen.getAllByRole("link", { name: "I have a code" })[0].getAttribute("href")).toBe("/family");
    unmount();
    setKey("K".repeat(43));
    show(<Home />);
    expect(screen.getByRole("link", { name: "Your family page" }).getAttribute("href")).toBe("/family");
  });

  it("starts in the headset only inside a headset's browser, never on a phone", () => {
    expect(startHref("Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/39.2 Chrome/136.0 VR Safari/537.36")).toBe("/xr");
    expect(startHref("Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36")).toBe("/play");
    expect(inHeadset("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Version/19.0 Mobile/15E148 Safari/604.1")).toBe(false);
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
    expect(screen.getByText("You were 20% off, to the left.")).toBeTruthy();
    expect(screen.getByText(/To them, this is the middle/)).toBeTruthy();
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

  it("families: the example, the first round, the emergency line, and the code form that opens their page", () => {
    show(<Families />);
    expect(screen.getByRole("heading", { level: 1, name: "Be there for every round, even from far away." })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open an example" }).getAttribute("href")).toBe("/family#example");
    expect(within(document.getElementById("first")!).getAllByRole("listitem")).toHaveLength(4);
    expect(screen.getByText(/is an emergency. Call your local emergency number/)).toBeTruthy();
    expect(screen.getByText("Is this a treatment?")).toBeTruthy();
    expect(screen.getByLabelText("Code")).toBeTruthy();
  });

  it("therapists: the example, the briefing, and a pilot described as safety and comfort, not treatment", () => {
    show(<Therapists />);
    expect(screen.getByRole("link", { name: "Open an example" }).getAttribute("href")).toBe("/doctor#demo");
    expect(screen.getByRole("link", { name: "Read the five-minute briefing" }).getAttribute("href")).toBe("/docs#clinicians");
    expect(document.getElementById("pilot")!.textContent).toMatch(/approved by its ethics committee.*not whether it treats anything/);
    expect(screen.getByRole("link", { name: "Write to us about a pilot" }).getAttribute("href")).toMatch(/^mailto:harshbhx@gmail\.com\?subject=/);
  });

  it("devices: what runs today, what's next, the early version, and whose products these are", () => {
    show(<Devices />);
    expect(screen.getByRole("heading", { level: 2, name: "Ready today" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Coming soon" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open the early version" }).getAttribute("href")).toBe("/xr");
    expect(screen.getByText(/isn’t affiliated with or endorsed by any of them/)).toBeTruthy();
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
    expect(screen.getByRole("heading", { level: 1, name: "This lamp isn’t here." })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Go to the home page" }).getAttribute("href")).toBe("/");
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
    for (const page of [<Home key="h" />, <Families key="f" />, <Therapists key="t" />, <Devices key="d" />, <About key="a" />]) {
      const { container, unmount } = show(page);
      expect(container.textContent).not.toMatch(/judge|criterion|criteria|submission/i);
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
    expect(within(menu).getAllByRole("link").map((a) => a.textContent)).toEqual(expect.arrayContaining(["How it works", "For families", "For therapists", "Devices", "About", "Help", "I have a code", "Start now"]));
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
