// The guides (/guides and /guides/<name>): short, plain, sourced, and honest about who wrote them.
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { GUIDE_GROUPS, words } from "@/lib/reading";
import { Guide } from "@/pages/Guide";
import { Guides } from "@/pages/Guides";
import { library, plain, wordCount } from "../scripts/markdown";

const { pages } = library(), guides = pages.filter((p) => p.shelf === "guides");
const all = (p: (typeof pages)[number]) => `${p.title} ${words(p.lede)} ${plain(p.blocks)}`;

describe("the guides", () => {
  it("answers ten real questions, five hundred to nine hundred words each", () => {
    expect(guides).toHaveLength(10);
    for (const g of guides) {
      const n = words(g.lede).split(" ").length + wordCount(g.blocks);
      expect(n, `${g.id}: ${n} words`).toBeGreaterThanOrEqual(500);
      expect(n, `${g.id}: ${n} words`).toBeLessThanOrEqual(900);
    }
  });

  it("gives the answer first, in a few lines", () => {
    for (const g of guides) expect(words(g.lede).split(" ").length, g.id).toBeLessThanOrEqual(65);
  });

  it("shows where it all comes from, and says who hasn't checked it", { timeout: 30_000 }, () => {
    const links = (x: unknown): string[] => (Array.isArray(x) ? (x[0] === "a" ? [x[1] as string] : x.flatMap(links)) : []);
    for (const g of guides) {
      const out = links(g.sources).filter((h) => !h.startsWith("/"));
      expect(out.length, g.id).toBeGreaterThan(0);
      for (const h of out) expect(h, g.id).toMatch(/^https:\/\//);
    }
    render(<SiteProvider><Guide page={guides[0]} /></SiteProvider>);
    expect(document.querySelector('[aria-labelledby="sources-h"]')!.textContent).toMatch(/isn’t a clinician.*No clinician has reviewed it yet/s);
  });

  it("sends decisions to the people who make them, and emergencies to the emergency number", () => {
    for (const g of guides) expect(all(g), g.id).toMatch(/\b(doctor|therapist|pharmacist|care team)\b/);
    const urgent = guides.filter((g) => /emergency number/.test(all(g))).map((g) => g.id);
    expect(urgent.length).toBeGreaterThanOrEqual(7);
  });

  it("promises nothing, blames nobody, and speaks plainly", () => {
    for (const g of guides) {
      // One guide asks "Does practice cure neglect?", because people do. The answer is that nobody can promise that.
      expect(/\b(cures?|heals?|guaranteed?|proven to|clinically proven|patients?|sufferers?|gamified)\b|\b(he|she|they)( is| are|’s|’re)? ignor|—/i.exec(all(g).replace("Does practice cure neglect?", ""))?.[0], g.id).toBeUndefined();
    }
  });

  it("invites people to try a round once, quietly, below the answer", { timeout: 30_000 }, () => {
    render(<SiteProvider><Guide page={guides[0]} /></SiteProvider>);
    const links = document.querySelectorAll('article a[href="/play"]');
    expect(links).toHaveLength(1);
    expect(links[0].closest("aside")!.textContent).toMatch(/we don’t promise that it helps/);
    expect(document.title).toBe(`${guides[0].title} | Purna`);
  });

  it("puts every guide on the index, under what it's about", { timeout: 30_000 }, () => {
    render(<SiteProvider><Guides /></SiteProvider>);
    for (const group of GUIDE_GROUPS) {
      const row = [...document.querySelectorAll(`[aria-labelledby="${group.id}-h"] a`)].map((a) => a.getAttribute("href"));
      expect(row).toEqual(guides.filter((g) => g.group === group.id).map((g) => g.path));
    }
  });
});
