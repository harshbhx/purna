// The page for partners and funders, and Purna on one page. What would hurt: a count that's wrong, a name we may not use, a
// claim without its source, a link or a file that isn't there, a search that isn't what the engine does, and a paper that no
// longer says what the site says.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { litLamps } from "@/components/partners/asked";
import { ASKS } from "@/components/partners/asks";
import { COMMON, NUMBERS, SOURCES } from "@/components/partners/numbers";
import { ONE_PAGE, SHELF } from "@/components/partners/shelf";
import { beats, missed, sentence, THEIRS } from "@/components/partners/two-searches";
import { READERS } from "@/components/partners/write";
import { SiteProvider } from "@/components/site/site";
import { CONTACT, FACTS, NAMED } from "@/lib/facts";
import { foundWords } from "@/lib/i18n";
import { toCard } from "@/lib/session";
import { Partners } from "@/pages/Partners";
import { draw } from "@/prerender";
import { runPerson } from "../../tools/test/bench";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import { library } from "../scripts/markdown";
import { PAGES } from "../scripts/pages";
import { onePage } from "../scripts/papers/one-page";
import { setReducedMotion } from "./setup";

const show = () => render(<SiteProvider><Partners /></SiteProvider>);
const lamps = (kind: RegExp) => screen.getAllByRole("button", { name: kind });
const doc = (html: string) => new DOMParser().parseFromString(html, "text/html");

describe("One table, two searches", () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "performance", "Date"] }); });
  afterEach(() => { vi.useRealTimers(); setReducedMotion(false); });

  // Changed the engine or the simulated players? `npx vitest run -c vitest.web.config.ts web-test/partners.test.tsx -u` plays it again.
  it("shows the search a simulated player really makes on the real engine", async () => {
    const played = runPerson("leftNeglect", 3803, { edge: 5, cued: 16, pace: [1.4, 3], patience: 14 }, { preset: "easy" });
    await expect(`${JSON.stringify(played)}\n`).toMatchFileSnapshot("../web/src/components/partners/their-search.json");
  });

  it("gives the visitor the very same table, with room for a fingertip round every lamp", () => {
    const { seed, preset } = THEIRS.settings, items = THEIRS.near.items, spot = (i: { id: number; x: number; u: number; kind: string; chip: string | null }) => [i.id, i.kind, i.chip, i.x.toFixed(1), i.u.toFixed(1)];
    expect(new PurnaEngine({ seed, preset }).items("near").map(spot)).toEqual(items.map(spot));
    for (const a of items) for (const b of items) if (a.id < b.id) expect(Math.hypot(a.x - b.x, a.u - b.u)).toBeGreaterThan(11.4);
  });

  it("says what the family would read, and what the table shows", () => {
    expect(sentence(THEIRS)).toBe(foundWords(toCard(THEIRS), "en"));
    expect(THEIRS.near).toMatchObject({ leftHits: 1, leftTotal: 4, rightHits: 4, rightTotal: 4 });
    expect(missed(THEIRS)).toBe("They never found three, all on the left.");
  });

  it("lights whole lamps, leaves broken ones, and then lets a simulated player search the same table", () => {
    show();
    const heading = () => document.getElementById("try-h")!.textContent;
    expect(heading()).toBe("Find the whole lamps. Leave the broken ones.");
    expect(lamps(/^Whole lamp/)).toHaveLength(7);
    fireEvent.click(lamps(/^Broken lamp/)[0]);
    expect(screen.getByText("That one has a piece missing.")).toBeTruthy();
    expect(lamps(/^Whole lamp/)).toHaveLength(7);
    for (const b of lamps(/^Whole lamp/)) { act(() => { vi.advanceTimersByTime(700); }); fireEvent.click(b); }
    act(() => { vi.advanceTimersByTime(300); });
    expect(heading()).toBe("You found them all, on both sides.");
    fireEvent.click(screen.getByRole("button", { name: "Watch someone who misses the left" }));
    const group = screen.getByRole("group", { name: "A simulated player who misses the left." }), heard: string[] = [];
    for (const b of beats(THEIRS)) {
      const says = group.querySelector("[aria-live]")!.textContent!;
      heard.push(says);
      expect(!!group.querySelector(".pt-rings"), says).toBe(/bell (rings|again)/.test(says));
      expect(!!group.querySelector(".pt-sweeps"), says).toBe(/^Then light/.test(says));
      act(() => { vi.advanceTimersByTime(b.ms); });
    }
    act(() => { vi.advanceTimersByTime(50); });
    expect([...new Set(heard)]).toEqual(["They start on the right.", "Then nothing, for 6 seconds.", "So a bell rings from the left.", "One more, after the bell.", "The bell again.", "Then light, from the same side."]);
    expect(heading()).toBe(missed(THEIRS));
    expect(group.querySelectorAll(".pt-missed")).toHaveLength(3);
    expect(screen.getByText("A simulated player who misses the left").parentElement!.textContent).toContain(sentence(THEIRS));
    expect(screen.getByText("You").parentElement!.textContent).toContain("Found them all, on both sides.");
  });

  it("shows the end at once to someone who asked for less motion, without having to play", () => {
    setReducedMotion(true);
    show();
    fireEvent.click(screen.getByRole("button", { name: "Watch someone who misses the left" }));
    expect(document.getElementById("try-h")!.textContent).toBe(missed(THEIRS));
    expect(document.activeElement!.id).toBe("try-h");
    expect(screen.queryByText("You")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Now you try" }));
    expect(lamps(/^Whole lamp/)).toHaveLength(7);
  });

  it("ends by itself when somebody walks away, and says what was found", () => {
    show();
    fireEvent.click(lamps(/^Whole lamp.*right/)[0]);
    act(() => { vi.advanceTimersByTime(8000); });
    expect(screen.getByText("Stuck? This is when a bell rings.")).toBeTruthy();
    act(() => { vi.advanceTimersByTime(90_000); });
    expect(document.getElementById("try-h")!.textContent).toBe("You found 0 of 4 on the left and 2 of 4 on the right.");
  });
});

describe("What it says", () => {
  const main = () => document.getElementById("main")!;

  it("counts what the facts count, and lights a lamp for everyone who wrote back", () => {
    show();
    const asked = screen.getByRole("region", { name: `We asked ${FACTS.emails} people what was wrong with it` });
    expect(asked.textContent).toContain(`The ${FACTS.repliers} that are lit wrote back, and Purna changed ${FACTS.feedbackPrs} times`);
    for (const field of within(asked).getAllByRole("img")) {
      expect(field.querySelectorAll("use")).toHaveLength(FACTS.emails);
      expect(field.querySelectorAll('use[href^="#pa-lit"]')).toHaveLength(FACTS.repliers);
    }
    for (const cols of [10, 25]) expect(litLamps(200, 200, cols).size).toBe(200);
  });

  it("names only people who agreed to it, and says it isn't an endorsement", () => {
    show();
    expect([...main().textContent!.matchAll(/Dr\. \p{L}+/gu)].map((m) => m[0]).sort()).toEqual(NAMED.map((x) => /^Dr\. \p{L}+/u.exec(x.name)![0]).sort());
    expect(main().textContent).toContain("None of them endorses Purna.");
  });

  it("puts a source beside every number about neglect", () => {
    show();
    const problem = screen.getByRole("region", { name: "It’s common, and fewer of them go home" });
    for (const s of [SOURCES.common, ...NUMBERS.map((x) => x.source)]) expect(within(problem).getByRole("link", { name: s.name }).getAttribute("href")).toBe(s.href);
    const others = within(screen.getByRole("region", { name: /What there is today/ })).getAllByRole("row").slice(1, 4);
    for (const row of others) expect(row.querySelectorAll('a[href^="https://"]').length, row.textContent!).toBeGreaterThan(0);
  });

  // Read in the sources themselves: 38% and 18%; 64.9% and 94.1% went home; 7.6% and 76%.
  it("rounds what the sources say, and nothing more", () => {
    expect([COMMON.right, COMMON.left]).toEqual([38, 18].map((x) => Math.round(x / COMMON.of)));
    expect([NUMBERS[0].n, NUMBERS[1].n]).toEqual([64.9, 7.6].map((x) => `${Math.round(x)} in 100`));
    expect(NUMBERS[0].what).toContain(`Without neglect, ${Math.round(94.1)} in 100 did`);
    expect(NUMBERS[1].what).toContain("76 in 100 got physiotherapy");
  });

  it("says where the pilot stands, and promises nothing", () => {
    show();
    const words = main().textContent!;
    expect(words).toContain("A practice tool, not a medical device. First pilot in preparation.");
    expect(words).toContain("Tested so far with simulated players. The first pilot with people who have neglect is in preparation.");
    expect(words).not.toMatch(/pilot (is |now )?(underway|running|approved|starting)|starting soon|clinically|proven|₹|lakh|\+91/i);
    expect(words).not.toMatch(/\bpatients?\b|\bgames?\b|seamless|empower|revolution|journey|—|→|·|!/i);
  });
});

describe("Where it leads", () => {
  /** Files that come with other changes. Once one is here, the test says to take it off this list, and from then on looks for it. */
  const COMING: string[] = [], here = (file: string) => existsSync(join(process.cwd(), "web/public", file));
  const reading = library().pages.map((p) => p.path), pages = new Set([...PAGES.map((p) => p.path), ...reading, "/hackathon"]), app = ["#demo", "#example"];

  it("has no link that goes nowhere", () => {
    const { container } = show(), hrefs = [...new Set([...container.querySelectorAll("main a[href]")].map((a) => a.getAttribute("href")!))];
    expect(hrefs.length).toBeGreaterThan(40);
    for (const href of hrefs) {
      if (/^(https:\/\/|mailto:)/.test(href)) continue;
      const [path, id] = href.split("#");
      if (!path) { expect(!!document.getElementById(id), href).toBe(true); continue; }
      if (/\.\w+$/.test(path)) { expect(here(path), here(path) ? `${path} is here now: take it off COMING` : `${path} isn't there`).toBe(!COMING.includes(path)); continue; }
      expect(pages.has(path), href).toBe(true);
      const drawn = id && !app.includes(`#${id}`) ? draw(PAGES.find((p) => p.path === path)?.file ?? "") : null;
      if (drawn) expect(!!doc(drawn).getElementById(id), href).toBe(true);
    }
  });

  it("offers everything the shelf promises, once", () => {
    const all = SHELF.flatMap((g) => g.things.map((t) => t.href));
    expect(new Set(all).size).toBe(all.length);
    for (const must of [ONE_PAGE, "/print/pilot-plan.pdf", "/pilot", "/results", "/trust", "/logos/purna-brand.zip", FACTS.video, "/doctor#demo"]) expect(all).toContain(must);
    const WORDS = { one: 1, two: 2, three: 3, four: 4 }, counted = SHELF.flatMap((g) => g.things).filter((t) => /^PDF, (one|two|three|four) /.test(t.note));
    for (const t of counted) expect(readFileSync(join(process.cwd(), "web/public", t.href)).toString("latin1").match(/\/Type\s*\/Page\b/g), t.name).toHaveLength(WORDS[t.note.split(" ")[1] as keyof typeof WORDS]);
    expect(counted.length).toBeGreaterThan(1);
  });

  it("opens one email, with the subject filled in for whoever is writing", () => {
    show();
    const mail = () => screen.getByRole("link", { name: "Write the email" }).getAttribute("href")!, subject = (href: string) => decodeURIComponent(href.split("?subject=")[1]);
    for (const r of READERS) {
      fireEvent.click(screen.getByRole("radio", { name: r.label }));
      expect(mail()).toMatch(new RegExp(`^mailto:${CONTACT}\\?subject=`));
      expect(subject(mail())).toBe(r.subject);
    }
    for (const a of ASKS) expect(subject(screen.getByRole("link", { name: a.write }).getAttribute("href")!)).toBe(a.subject);
    expect(new Set([...READERS, ...ASKS].map((x) => x.subject)).size).toBe(READERS.length + ASKS.length);
  });
});

describe("Purna on one page", () => {
  const sheet = doc(onePage()), pdf = readFileSync(join(process.cwd(), "web/public", ONE_PAGE)).toString("latin1");

  it("is the sheet as it stands now: change the facts, and it has to be printed again", () => {
    expect(readFileSync(join(process.cwd(), "scripts/papers/one-page.sum"), "utf8").trim(), "Print it again: the command is at the top of scripts/papers/one-page.print.ts").toBe(createHash("sha256").update(onePage()).digest("hex"));
  });

  it("is one page, with its words and links in it", () => {
    expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
    expect(pdf).toMatch(/\/MediaBox \[0 0 59[45](\.\d+)? 84[12](\.\d+)?\]/);
    expect(pdf).toContain("/MarkInfo");
    for (const s of [SOURCES.common, NUMBERS[0].source, NUMBERS[1].source]) expect(pdf, s.name).toContain(s.href.slice(8, 40));
  });

  it("says the same as the page: the counts, the names, and what isn't known", () => {
    const words = sheet.body.textContent!.replace(/\u00a0/g, " ");
    for (const n of [FACTS.emails, FACTS.repliers, FACTS.feedbackPrs]) expect(words).toContain(String(n));
    for (const p of NAMED) expect(words).toContain(p.name);
    expect(words).toContain("A practice tool, not a medical device. First pilot in preparation.");
    expect(words).toContain("Feedback on a design, not an endorsement.");
    expect(words).toContain("The pictures show a simulated player.");
    expect(words).not.toMatch(/\bpatients?\b|₹|lakh|\+91|—|→/i);
    expect(sheet.querySelectorAll("img:not([alt]), svg[role=img]:not([aria-label])")).toHaveLength(0);
  });
});
