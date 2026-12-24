// The help centre (/docs and /docs/<name>): its pages, what they must never stop saying, the glossary's words, the search,
// and the old /docs#… addresses that are in emails.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { GLOSSARY } from "@/data/glossary";
import { FACTS } from "@/lib/facts";
import { find } from "@/lib/find";
import { HELP_GROUPS, type Page } from "@/lib/reading";
import { DocPage, Docs } from "@/pages/Docs";
import { frontMatter, library, slugOf } from "../scripts/markdown";

const { pages, search } = library(), help = pages.filter((p) => p.shelf === "docs");
const page = (id: string): Page => help.find((p) => p.id === id)!;
const raw = (id: string) => readFileSync(join(__dirname, `../web/src/content/docs/${id}.md`), "utf8").replace(/\s+/g, " ");
const show = (id: string) => render(<SiteProvider><DocPage page={page(id)} glossary={id === "glossary" ? GLOSSARY : undefined} /></SiteProvider>);

describe("what the help pages say", () => {
  it("has the pages a health tool needs, each on a shelf and with the day it was last checked", () => {
    expect(help.map((p) => p.id)).toEqual([
      "overview", "safety", "carers", "trouble", "report", "clinicians", "therapists", "measures", "glossary",
      "privacy", "security", "terms", "accessibility", "evidence", "research", "results", "architecture", "headsets", "setup",
    ]);
    expect(new Set(help.map((p) => p.group))).toEqual(new Set(HELP_GROUPS.map((g) => g.id)));
    for (const p of help) {
      expect(Date.parse(p.reviewed), p.id).toBeLessThanOrEqual(Date.now() + 864e5);
      expect(p.description.length, p.id).toBeGreaterThan(40);
    }
  });

  it("keeps the safety essentials: emergency numbers, the signs of a stroke, seizures, when to stop, no flames", () => {
    const s = raw("safety");
    for (const must of ["local emergency number", "911", "999", "112", "**B**alance", "**E**yes", "**F**ace", "**A**rm", "**S**peech", "**T**ime", "seizure", "Stop straight away", "keep real lamps, candles and open flames away", "three times a second", "18 and over", "can't detect a stroke"]) expect(s.includes(must), must).toBe(true);
    // The three signs the usual list leaves out, among the others and before "Time to call".
    const table = s.slice(s.indexOf("| Sign |"), s.indexOf("| **T**ime |"));
    for (const must of ["The worst headache they've ever had, out of nowhere", "Sudden numbness, a weak leg, or confusion", "They suddenly stop noticing one side"]) expect(table.includes(must), must).toBe(true);
    expect(s).not.toMatch(/tells the therapist/);
    expect(s.includes("Purna doesn't send anybody a message.")).toBe(true);
    for (const must of ["onto their side", "Don't hold them down, and put nothing in their mouth"]) expect(s.includes(must), must).toBe(true);
    for (const id of ["safety", "carers"]) expect(raw(id), id).toMatch(/[Pp]ale or sweating.*[Ss]top and stay with them\. If it hasn't passed in a few minutes, or they have chest pain or seem confused, call your emergency number/);
  });

  it("says who should ask a doctor before wearing a headset, and what each maker asks", () => {
    const s = raw("safety"), h = raw("headsets");
    for (const must of ["Ask their doctor first", "a seizure or a blackout", "inner ear", "migraine", "a heart condition", "an eye condition", "neck", "a pregnancy", "pacemaker", "at least 15 cm", "stop if you notice any interference"]) expect(s.includes(must), must).toBe(true);
    for (const maker of ["Meta Quest 3", "Apple Vision Pro", "Samsung Galaxy XR", "Pico 4", "Snap Spectacles"]) expect(h.includes(`**[${maker}](https://`), maker).toBe(true);
    for (const page of [s, h]) {
      expect(page).toContain("Nobody with neglect should wear a headset with Purna yet");
      expect(page).toMatch(/a piece of the skull missing, a shunt or an implant in the head, or a recent operation on the head or the eyes/);
      expect(page).toMatch(/unless their surgeon says yes/);
    }
    for (const must of ["Before the very first time", "Sit down", "One headset for several people", "for every person", "Wash your hands", "Disinfect with what the headset's maker allows"]) expect(h.includes(must), must).toBe(true);
  });

  it("never claims to be approved, and says it isn't a medical device wherever that matters", () => {
    for (const id of ["overview", "safety", "clinicians", "terms"]) expect(/not a medical device/i.test(raw(id)), id).toBe(true);
    for (const p of help) expect(/\b(is|are|has been) (FDA[- ])?(approved|cleared|certified)\b/i.exec(raw(p.id))?.[0], p.id).toBeUndefined();
  });

  it("tells people who we are, what's kept, for how long, who sees it, and what they can ask for", () => {
    const s = raw("privacy");
    for (const must of ["Harsh Bhanushali", "There's no company behind it yet", "harshbhx@gmail.com", "Cloudflare", "30 days, then deleted automatically", "72 hours", "deleted 30 days after the day they were due to end", "Delete everything", "Digital Personal Data Protection Act", "GDPR", "under 18", "Changes to this page"]) expect(s.includes(must), must).toBe(true);
    for (const must of ["Harsh Bhanushali", "harshbhx@gmail.com", "Indian law"]) expect(raw("terms").includes(must), must).toBe(true);
    expect(raw("security").includes("Nobody from outside has audited")).toBe(true);
  });

  it("quotes the same numbers as the rest of the site", () => {
    const s = raw("clinicians");
    for (const n of [FACTS.emails, `${FACTS.countries} countries and regions`, `${FACTS.repliers} have written back`, `${FACTS.feedbackPrs} times`]) expect(s.includes(String(n)), String(n)).toBe(true);
  });

  it("talks about whole ones and broken ones, not only about lamps, and gives no order to look left", () => {
    for (const p of help) expect(/\bdiyas?\b(?!-| wifi)|night table|"Look left\."|\bjudges\b/i.exec(raw(p.id))?.[0], p.id).toBeUndefined();
  });
});

describe("a help page", { timeout: 30_000 }, () => {
  it("says where you are, what's near, when it was checked, and what comes next", () => {
    show("privacy");
    expect(screen.getByRole("heading", { level: 1, name: "Privacy" })).toBeTruthy();
    expect(document.title).toBe("Privacy | Purna help");
    for (const menu of screen.getAllByRole("navigation", { name: "Help pages" })) {
      const now = within(menu).getAllByRole("link").filter((a) => a.getAttribute("aria-current") === "page");
      expect(now.map((a) => a.getAttribute("href"))).toEqual(["/docs/privacy"]);
    }
    expect(screen.getByText(/^Last reviewed \d+ \w+ 20\d\d\./)).toBeTruthy();
    const ways = within(screen.getByRole("navigation", { name: "Previous and next page" })).getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(ways).toEqual(["/docs/glossary", "/docs/security"]);
    const toc = within(screen.getByRole("navigation", { name: "On this page" })).getAllByRole("link");
    for (const a of toc) expect(document.getElementById(a.getAttribute("href")!.slice(1)), a.textContent!).toBeTruthy();
  });

  it("gives every table its headings, so a row makes sense when it's read aloud or stacked on a phone", () => {
    show("privacy");
    for (const table of document.querySelectorAll("#doc-body table")) {
      expect(table.querySelectorAll('thead th[scope="col"]').length).toBeGreaterThan(1);
      for (const row of table.querySelectorAll("tbody tr")) expect(row.querySelectorAll('th[scope="row"]')).toHaveLength(1);
    }
  });

  it("explains a hard word where it first comes up, once a page, and has them all in the glossary", async () => {
    const { container, unmount } = show("therapists");
    const terms = [...container.querySelectorAll("a.term")], to = terms.map((a) => a.getAttribute("href"));
    expect(terms.length).toBeGreaterThan(3);
    expect(new Set(to).size).toBe(to.length);
    const h = terms.find((a) => a.getAttribute("href") === "/docs/glossary#hemianopia")!;
    expect(document.getElementById(h.getAttribute("aria-describedby")!)!.textContent).toMatch(/half the field of vision/);
    fireEvent.focus(h);
    expect((await screen.findByRole("tooltip")).textContent).toMatch(/Hemianopia/);
    unmount();
    const g = show("glossary").container;
    expect(g.querySelectorAll("dl dt")).toHaveLength(GLOSSARY.length);
    for (const t of GLOSSARY) expect(g.querySelector(`[id="${t.slug}"]`), t.slug).toBeTruthy();
    expect(g.querySelectorAll("a.term")).toHaveLength(0);
  });
});

describe("the front page of help", { timeout: 30_000 }, () => {
  it("has a door for everyone, and every page behind one of them", () => {
    render(<SiteProvider><Docs /></SiteProvider>);
    expect(screen.getByRole("heading", { level: 1, name: "How can we help?" })).toBeTruthy();
    for (const g of HELP_GROUPS) {
      const door = within(screen.getByRole("region", { name: g.title })), hrefs = door.getAllByRole("link").map((a) => a.getAttribute("href"));
      for (const p of help.filter((x) => x.group === g.id)) expect(hrefs, p.id).toContain(p.path);
    }
    expect(screen.getByRole("link", { name: "Write an email" }).getAttribute("href")).toMatch(/^mailto:harshbhx@gmail\.com/);
  });

  it("finds a page by what people call it, and says so when it finds nothing", async () => {
    render(<SiteProvider><Docs /></SiteProvider>);
    const box = screen.getByRole("searchbox", { name: "Search help and guides" });
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: "delete" } });
    // The words it looks through arrive when someone starts to type.
    await vi.waitFor(() => expect(document.querySelector("[data-hit]")).toBeTruthy(), 20_000);
    expect(document.querySelector("[data-hit]")!.getAttribute("href")).toBe("/docs/privacy#delete-everything");
    expect(screen.getByRole("status").textContent).toMatch(/results$/);
    fireEvent.change(box, { target: { value: "zzzz" } });
    expect((await screen.findByText(/Nothing about “zzzz” yet/)).querySelector("a")!.getAttribute("href")).toMatch(/^mailto:/);
  });

  it.each([
    ["half plate", "/guides/eating-half-the-plate"], ["driving", "/guides/driving-with-neglect"], ["password", "/docs/security"], ["hemianopia", "/docs/glossary#hemianopia"],
    ["why does he only eat half his plate?", "/guides/eating-half-the-plate"], ["how do i delete my data", "/docs/privacy#delete-everything"], ["can she drive", "/guides/driving-with-neglect"], ["what is neglect", "/guides/what-is-spatial-neglect"], ["he says he's fine", "/guides/when-they-dont-know"], ["the camera doesn't work", "/docs/trouble"],
    ["cost", "/docs/overview"], ["seizure", "/docs/safety"], ["no sound", "/docs/trouble"],
    ["how long does it last", "/guides/how-long-does-neglect-last"], ["will he get better?", "/guides/how-long-does-neglect-last"], ["left neglect exercises", "/guides/exercises-for-left-neglect"], ["he keeps bumping into doors", "/guides/doorways-and-wheelchairs"], ["wheelchair", "/guides/doorways-and-wheelchairs"],
    ["she forgets her left arm", "/guides/forgetting-one-side-of-the-body"], ["shaving", "/guides/forgetting-one-side-of-the-body"], ["prism glasses", "/guides/prism-glasses-and-eye-patches"], ["eye patch", "/guides/prism-glasses-and-eye-patches"], ["i'm exhausted", "/guides/looking-after-yourself"], ["caregiver burnout", "/guides/looking-after-yourself"],
  ])("finds something useful for “%s”", (typed, path) => {
    expect(find(search, typed).slice(0, 3).map((h) => (path.includes("#") ? h.path : h.path.split("#")[0]))).toContain(path);
  });
});

describe("the old addresses", () => {
  it("knows every help page, so a link from last month still opens the right one", () => {
    const js = readFileSync(join(__dirname, "../web/public/help-links.js"), "utf8"), known = /var pages = "([a-z ]+)"/.exec(js)![1].split(" ");
    expect(known.sort()).toEqual(help.map((p) => p.id).sort());
    const go = (hash: string) => { let to = ""; new Function("location", js)({ hash, replace: (x: string) => { to = x; } }); return to; };
    expect(go("#safety")).toBe("/docs/safety");
    expect(go("#glossary/hemianopia")).toBe("/docs/glossary#hemianopia");
    expect(go("#nope")).toBe("");
    expect(go("")).toBe("");
  });
});

describe("reading the Markdown", () => {
  it("takes the facts at the top as text, lists and quoted text", () => {
    const { front, body } = frontMatter('---\nmenu: "A: b"\norder: 3\nrelated: [safety, guides/x]\nsummary:\n  - One.\n  - "Two: 2."\n---\n# T\n', "x");
    expect(front).toEqual({ menu: "A: b", order: "3", related: ["safety", "guides/x"], summary: ["One.", "Two: 2."] });
    expect(body).toBe("# T\n");
    expect(() => frontMatter("# T\n", "x.md")).toThrow(/x\.md/);
  });
  it("keeps a number beside its unit, so a line never ends between the two", () => {
    expect(JSON.stringify(page("headsets").blocks)).toContain("More than 15\u00a0cm");
  });
  it("names a heading's address the way people would type it", () => {
    expect(slugOf("What's proven, and what isn’t")).toBe("whats-proven-and-what-isnt");
  });
});
