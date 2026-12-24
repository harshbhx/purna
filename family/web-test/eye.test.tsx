// What a pair of eyes checks once and a program can check every time: words that can be read on every ground in both themes, a
// picture for every update, each piece of advice on one side of the table, and one part of Purna's words at a time.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { ANSWERS } from "@/components/trust/answers";
import { buttonVariants } from "@/components/ui/button";
import { en } from "@/lib/site-text";
import { UPDATES } from "@/lib/updates";
import { Families } from "@/pages/Families";
import { Trust } from "@/pages/Trust";
import { EveryWord } from "@/pages/Words";

const web = resolve(__dirname, "../web"), css = readFileSync(resolve(web, "src/styles.css"), "utf8");

/** Every colour of a theme by name, with the ones it takes from another followed to the end. */
function theme(dark: boolean): (name: string) => string {
  const block = (from: string) => { const i = css.indexOf(from); return css.slice(i, css.indexOf("\n}", i)); };
  const vars = new Map<string, string>();
  for (const b of [block(":root {"), ...(dark ? [block(':root[data-theme="dark"] {')] : [])]) for (const [, k, v] of b.matchAll(/--([\w-]+):\s*([^;]+);/g)) vars.set(k, v.trim());
  const get = (name: string): string => { const v = vars.get(name)!, to = /^var\(--([\w-]+)\)$/.exec(v)?.[1]; return to ? get(to) : v; };
  return get;
}
const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

describe("the brand's colours", () => {
  it.each([["light", false], ["dark", true]] as const)("can be read on every quiet ground in the %s theme", (_, dark) => {
    const of = theme(dark);
    for (const ground of ["background", "surface", "card", "muted", "petal-bg"]) for (const ink of ["foreground", "muted-foreground", "link"])
      expect(contrast(of(ink), of(ground)), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5);
    for (const kind of ["success", "warn", "danger"]) expect(contrast(of(kind), of(`${kind}-bg`)), kind).toBeGreaterThanOrEqual(4.5);
  });

  it("are the same in the dark theme somebody chose and in the one their device asks for", () => {
    const names = (s: string) => Object.fromEntries([...s.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()]));
    const chosen = css.slice(css.indexOf(':root[data-theme="dark"] {')), asked = css.slice(css.indexOf(':root:not([data-theme="light"]) {'));
    expect(names(asked.slice(0, asked.indexOf("}")))).toEqual(names(chosen.slice(0, chosen.indexOf("}"))));
  });

  it("has buttons as tall as a thumb needs", () => {
    expect(buttonVariants()).toContain("h-12");
    expect(buttonVariants({ size: "icon" })).toContain("size-12");
  });
});

describe("the pages", () => {
  beforeEach(() => { localStorage.clear(); });
  afterEach(() => { history.replaceState(null, "", "/"); });

  it("what's new: every entry has its picture, in both kinds", () => {
    for (const u of UPDATES) for (const kind of ["avif", "webp"]) expect(existsSync(resolve(web, `public/media/news/${u.pic}.${kind}`)), `${u.pic}.${kind}`).toBe(true);
    expect(new Set(UPDATES.map((u) => u.pic)).size).toBe(UPDATES.length);
  });

  it("for families: every piece of advice is there once, and what's about the side they miss is in the dark half", () => {
    render(<SiteProvider><Families /></SiteProvider>);
    const halves = [...document.querySelectorAll("#today ul")].map((ul) => within(ul as HTMLElement).getAllByRole("heading", { level: 3 }).map((h) => h.textContent));
    expect(halves.flat().sort()).toEqual(en.families.help.map((x) => x.t).sort());
    expect(document.querySelectorAll("#today ul")[0].className).toContain("on-night");
    expect(halves[0]).toContain("Put good things on the side they miss");
    expect(halves[1]).toContain("Keep what they need on the side they notice");
  });

  it("trust: each answer for an IT team stands beside its question in short, and all of it opens", () => {
    render(<SiteProvider><Trust /></SiteProvider>);
    const rows = [...document.querySelectorAll("#it details")], all = ANSWERS.flatMap((g) => g.list);
    expect(rows.map((r) => r.querySelector("summary span")!.textContent)).toEqual(all.map((x) => x.q));
    for (const [i, r] of rows.entries()) {
      const brief = r.querySelectorAll("summary span")[1].textContent!;
      expect(brief, all[i].q).toMatch(/^[A-Z].*[^,:]\.$/);
      expect(r.querySelector("p")!.textContent!.startsWith(brief.slice(0, -1)), all[i].q).toBe(true);
    }
  });

  it("every word: one part at a time, the next one at its end, and all of them on paper", async () => {
    history.replaceState(null, "", "/words?in=gu");
    render(<SiteProvider><EveryWord /></SiteProvider>);
    await screen.findByRole("heading", { level: 2, name: "A round" });
    const parts = [...document.querySelectorAll<HTMLElement>(".word-part")], open = () => parts.filter((p) => !p.hasAttribute("data-off")).map((p) => p.id);
    expect(parts.length).toBeGreaterThan(4);
    expect(open()).toEqual(["play"]);
    fireEvent.click(within(parts[0]).getByRole("button", { name: "Next: A round in a headset" }));
    expect(open()).toEqual(["xr"]);
    expect(location.hash).toBe("#xr");
    fireEvent.click(within(screen.getByRole("navigation", { name: "Parts" })).getByRole("link", { name: /The website/ }));
    expect(open()).toEqual(["site"]);
    expect(within(parts[parts.length - 1]).queryByRole("button", { name: /^Next/ })).toBeNull();
    expect(css.length && readFileSync(resolve(web, "src/components/words/words.css"), "utf8")).toContain("@media not print { .word-part[data-off] { display: none; } }");
  });
});
