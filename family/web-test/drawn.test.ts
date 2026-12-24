// The guides and the help pages as they're written into their files (scripts/guides.ts): what a search engine reads, what's
// there without JavaScript, and that every link leads to a page and to a heading that is really there.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { draw, drawLate, drawReading, drawRound } from "@/prerender";
import { addresses, headFor, questions } from "../scripts/guides";
import { library } from "../scripts/markdown";
import { PAGES } from "../scripts/pages";
import { headOf } from "../scripts/head";

// Radix would run its layout effects here, because the tests have a document. A real build has none.
const loud = vi.spyOn(console, "error").mockImplementation((...x) => { if (!String(x[0]).includes("useLayoutEffect does nothing on the server")) process.stderr.write(`${x.join(" ")}\n`); });
afterAll(() => loud.mockRestore());

const { pages } = library(), dom = (html: string) => new DOMParser().parseFromString(html, "text/html"), drawn = new Map<string, Document>();
for (const p of PAGES) { const html = draw(p.file); if (html) drawn.set(p.path, dom(html)); }
for (const p of pages) drawn.set(p.path, dom(drawReading(p.path)));

type Node = { "@type": string; mainEntity?: { name: string; acceptedAnswer: { text: string } }[]; itemListElement?: unknown[]; citation?: string[] };

describe("what a search engine reads", () => {
  it.each(pages.map((p) => [p.path, p] as const))("%s has its own title, description and address, and its words in the page", (path, p) => {
    const d = dom(`<html><head>${headOf(headFor(p))}</head></html>`), body = drawn.get(path)!, meta = (k: string) => d.querySelector(`meta[name="${k}"], meta[property="${k}"]`)?.getAttribute("content") ?? "";
    expect(d.title).toContain("Purna");
    expect(d.title.length, "a search result cuts a longer title").toBeLessThanOrEqual(65);
    expect(d.querySelector('link[rel="canonical"]')!.getAttribute("href")).toBe(`https://purna.byharsh.cv${path}`);
    expect(meta("description").length).toBeGreaterThan(50);
    expect(meta("description").length).toBeLessThanOrEqual(170);
    expect(existsSync(join(process.cwd(), "web/public", new URL(meta("og:image")).pathname)), meta("og:image")).toBe(true);
    if (p.shelf === "guides") expect(meta("og:image")).toContain(`/og/guides/${p.id}.jpg`);
    expect([...body.querySelectorAll("h1")].map((h) => h.textContent)).toEqual([p.title]);
    const graph = JSON.parse(d.querySelector('script[type="application/ld+json"]')!.textContent!)["@graph"] as Node[], one = (kind: string) => graph.find((g) => g["@type"] === kind);
    expect(one("BreadcrumbList")!.itemListElement).toHaveLength(3);
    if (p.shelf === "guides") expect(one("Article")!.citation!.length).toBeGreaterThan(0);
    // Questions only where the page really asks and answers them, in the same words.
    const asked = questions(p), faq = one("FAQPage");
    expect(!!faq).toBe(p.shelf === "guides" && asked.length > 0);
    for (const q of faq?.mainEntity ?? []) {
      expect([...body.querySelectorAll("h3")].map((h) => h.textContent)).toContain(q.name);
      expect(q.acceptedAnswer.text.length).toBeGreaterThan(20);
    }
  });

  it("gives every page a description of its own, and an entry in the sitemap", () => {
    expect(new Set(pages.map((p) => p.description)).size).toBe(pages.length);
    expect(addresses()).toHaveLength(pages.length);
    for (const file of ["guides.html", "docs.html"]) expect(PAGES.find((p) => p.file === file)?.drawn, file).toBe(true);
  });
});

describe("a page that only comes alive where it runs", () => {
  it("has the round's first screen in its file, as somebody sees it who is new here", () => {
    const canvas = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as never), d = dom(drawRound());      // a device that can draw the table, as nearly all can
    canvas.mockRestore();
    expect(d.querySelector("h1")!.textContent).toBe("Find the whole lamps.");
    expect(d.querySelector("#play-start")!.textContent).toBe("Start");
    expect(d.querySelector("picture img")!.getAttribute("src")).toMatch(/^\/media\/table\/show-lamps-/);
    expect(d.querySelectorAll("canvas, [role=dialog]")).toHaveLength(0);
  });
  it("says in every language what's going on when its scripts don't come", () => {
    const late = dom(drawLate()).querySelector("template")!.content;
    expect([...late.querySelectorAll("[lang]")].map((x) => x.getAttribute("lang")).sort()).toEqual(["en", "es", "fr", "gu", "hi", "pt"]);
    for (const x of late.querySelectorAll("[lang]")) { expect(x.querySelector("h1")!.textContent).toBeTruthy(); expect(x.querySelector("[data-again]")!.getAttribute("data-again")).toBeTruthy(); expect(x.querySelector("a")!.getAttribute("href")).toBe("/"); }
  });
});

describe("the page itself", () => {
  it("puts the emergency line on top of every help page written for families", () => {
    for (const p of pages.filter((x) => x.shelf === "docs")) {
      const line = drawn.get(p.path)!.getElementById("emergency");
      if (p.group === "families") expect(line!.textContent, p.id).toMatch(/call your local emergency number now/);
      else expect(line, p.id).toBeNull();
    }
  });

  /** Not pages of the site's own, or made by others: PDFs to print, the sheets to print (/paper), and the saved version from the hackathon. */
  const besides = /^\/(print\/[a-z-]+\.pdf|paper|hackathon)$/, files = new Set([...PAGES.map((p) => p.path), ...pages.map((p) => p.path)]);
  it.each(["/guides", "/docs", ...pages.map((p) => p.path)])("%s: every link leads somewhere", (path) => {
    for (const a of drawn.get(path)!.querySelectorAll("main a[href]")) {
      const href = a.getAttribute("href")!;
      if (/^(https:\/\/|mailto:harshbhx@gmail\.com)/.test(href)) continue;
      const [to, id] = href.split("#"), target = to || path;
      expect(files.has(target) || besides.test(target), `${path} → ${href}`).toBe(true);
      if (id && drawn.has(target)) expect(!!drawn.get(target)!.getElementById(id), `${path} → ${href}`).toBe(true);
    }
  });
});
