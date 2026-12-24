// The guides (/guides and /guides/<name>): short, plain, sourced, and honest about who wrote them.
import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIGURES } from "@/components/reading/figures";
import { SiteProvider } from "@/components/site/site";
import { GUIDE_GROUPS, words } from "@/lib/reading";
import { Guide } from "@/pages/Guide";
import { Guides } from "@/pages/Guides";
import { library, plain, wordCount } from "../scripts/markdown";

const { pages } = library(), guides = pages.filter((p) => p.shelf === "guides");
const all = (p: (typeof pages)[number]) => `${p.title} ${words(p.lede)} ${plain(p.blocks)}`;
const guide = (id: string) => guides.find((g) => g.id === id)!;

describe("the guides", () => {
  it("answers real questions, five hundred to nine hundred words each", () => {
    expect(guides).toHaveLength(17);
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

  it("counts one side that suddenly goes unnoticed as a sign of a stroke, wherever a family would look it up", () => {
    expect(all(guide("what-is-spatial-neglect"))).toMatch(/new since yesterday, don’t make an appointment\. Suddenly not noticing one side can be a stroke by itself, even if they say they’re fine/);
    expect(all(guide("eating-half-the-plate"))).toMatch(/ate the whole plate yesterday and only half today, that alone can be a stroke/);
    for (const id of ["practising-at-home", "exercises-for-left-neglect"]) expect(all(guide(id)), id).toMatch(/worst headache they’ve ever had.*suddenly not noticing one side/);
    expect(all(guide("practising-at-home"))).toMatch(/onto their side\. Don’t hold them down, and put nothing in their mouth/);
  });

  it("keeps a hand near at a door, and says when to call again after a blow to the head", () => {
    const doors = all(guide("doorways-and-wheelchairs"));
    expect(doors).toMatch(/Stay on the side he misses, close enough to steady him\. Where two don’t fit, stand just behind that shoulder/);
    expect(doors).toMatch(/Go ahead only if his physiotherapist says he’s steady without you/);
    for (const id of ["doorways-and-wheelchairs", "a-safer-home"]) expect(all(guide(id)), id).toMatch(/Say if (he takes|they take) a blood thinner\. If (he gets|they get) sleepy, confused or sick, or (his|their) head hurts more, in the days after, call again/);
  });

  it("puts what they may swallow first on both pages about eating, and says what to do when somebody chokes", () => {
    for (const id of ["meals-pills-and-reading", "eating-half-the-plate"]) {
      const g = guide(id), text = all(g);
      expect(plain(g.blocks.slice(0, 1)), id).toMatch(/told to eat soft food or thicken (their|his) drinks, that comes before everything on this page/);
      expect(text, id).toMatch(/can’t breathe, speak or cough.*choking\. Lean (them|him) forward and give up to five firm blows between the shoulder blades, while somebody calls your emergency number/);
      expect(text, id).toMatch(/voice sounds wet after a drink.*[Ss]top the meal,? and tell (their care team|them) the same day/);
      expect(text, id).toMatch(/cheek.*may not feel it/);
    }
  });

  it("offers a drink only to somebody who's allowed one, on the pages, in the pictures and on the leaflet", () => {
    for (const g of guides) expect(/(phone|button|glasses|had)[^.]{0,30}\b(water|something to drink)\b/i.exec(all(g))?.[0], g.id).toBeUndefined();
    expect(all(guide("how-to-help-at-home"))).toMatch(/a drink, if they’re allowed one by themselves/);
    expect(all(guide("practising-at-home"))).toMatch(/a drink, the way their care team wants it/);
    expect(readFileSync("scripts/brand/paper.ts", "utf8")).toContain("a drink, if they’re allowed one by themselves");
    expect(all(guide("meals-pills-and-reading"))).toMatch(/Not by the kettle/);
  });

  it("promises nothing, blames nobody, and speaks plainly", () => {
    for (const g of guides) {
      // One guide asks "Does practice cure neglect?", because people do. The answer is that nobody can promise that.
      expect(/\b(cures?|heals?|guaranteed?|proven to|clinically proven|patients?|sufferers?|gamified)\b|\b(he|she|they)( is| are|’s|’re)? ignor|—/i.exec(all(g).replace("Does practice cure neglect?", ""))?.[0], g.id).toBeUndefined();
    }
  });

  it("never says that Purna treats, tests or finds anything", () => {
    for (const g of guides) for (const s of all(g).split(/(?<=[.?!])\s/).filter((x) => /purna/i.test(x))) expect(/\b(recover|cur(e|es|ing)|treat|rehab|heal|diagnos|detect|therapy for|proven)/i.exec(s)?.[0], `${g.id}: ${s}`).toBeUndefined();
  });

  it("leads from one to the next, and leaves nobody out", () => {
    for (const g of guides) {
      expect(new Set(g.related.map((r) => r.id)).size, g.id).toBe(3);
      expect(g.related.map((r) => r.id), g.id).not.toContain(g.id);
      expect(guides.some((o) => o.related.some((r) => r.id === g.id)), `no guide leads to ${g.id}`).toBe(true);
    }
  });

  it("invites people to try a round once, quietly, below the answer", { timeout: 30_000 }, () => {
    render(<SiteProvider><Guide page={guides[0]} /></SiteProvider>);
    const links = document.querySelectorAll('article a[href="/play"]');
    expect(links).toHaveLength(1);
    expect(links[0].closest("aside")!.textContent).toMatch(/we don’t promise that it helps/);
    expect(document.title).toBe(`${guides[0].title} | Purna`);
  });

  it("doesn't invite where a round has no place", { timeout: 30_000 }, () => {
    expect(guides.filter((g) => g.quiet).map((g) => g.id).sort()).toEqual(["driving-with-neglect", "forgetting-one-side-of-the-body", "looking-after-yourself"]);
    render(<SiteProvider><Guide page={guide("looking-after-yourself")} /></SiteProvider>);
    expect(document.querySelector('article a[href="/play"]')).toBeNull();
  });

  it("draws the numbers it writes", () => {
    const draw = (name: string) => { const { Draw } = FIGURES[name]; return render(<Draw />).container; };
    // Seven flowers of ten for 98 of 142 people, and five and a half for 56 in 100.
    const rows = [...draw("of-ten").querySelectorAll(".grid")].map((r) => r.querySelectorAll(".fg-found").length / 8);
    expect(rows).toEqual([7, 5.625]);
    expect(Math.round((98 / 142) * 10)).toBe(rows[0]);
    expect(plain(guide("how-long-does-neglect-last").blocks)).toMatch(/142 had neglect.*98 of them had none left: seven in ten/);
    // Seventeen hours of the day, and five and a half.
    const hours = [...draw("hours").querySelectorAll("svg")].map((d) => [...d.querySelectorAll(".fg-found")].reduce((n, r) => n + Number(r.getAttribute("width")) / 15, 0));
    expect(hours).toEqual([17, 5.5]);
    expect(plain(guide("looking-after-yourself").blocks)).toMatch(/about 17 hours a day, against five and a half/);
    // Six teaspoons and six forks, as many on the left as on the right.
    const lie = [...draw("spoon-tray").querySelectorAll("g[transform]")].map((g) => ({ spoon: !!g.querySelector("ellipse"), left: Number(/translate\((\d+)/.exec(g.getAttribute("transform")!)![1]) < 180 }));
    for (const spoon of [true, false]) for (const left of [true, false]) expect(lie.filter((x) => x.spoon === spoon && x.left === left)).toHaveLength(3);
    expect(plain(guide("exercises-for-left-neglect").blocks)).toMatch(/six teaspoons and six forks all over a tray, as many on the left as on the right/);
    // The four places on the wheelchair are the four in the list.
    const places = [...draw("wheelchair").querySelectorAll("text.fg-words")].map((t) => t.textContent!.replace("The door", "The").toLowerCase().replace(/\s+/g, " "));
    const list = guide("doorways-and-wheelchairs").blocks.filter((b) => b[0] === "ol")[1] as ["ol", unknown[][]];
    expect(list[1].map((li) => /The \w+/.exec(JSON.stringify(li))![0].toLowerCase())).toEqual(places);
  });

  it("puts every guide on the index, under what it's about", { timeout: 30_000 }, () => {
    render(<SiteProvider><Guides /></SiteProvider>);
    for (const group of GUIDE_GROUPS) {
      const row = [...document.querySelectorAll(`[aria-labelledby="${group.id}-h"] a`)].map((a) => a.getAttribute("href"));
      expect(row).toEqual(guides.filter((g) => g.group === group.id).map((g) => g.path));
    }
  });
});
