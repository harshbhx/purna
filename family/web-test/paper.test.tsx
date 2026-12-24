// Practice on paper (/paper). What would hurt: a sheet that favours one side, a thing cut by the edge or lying on another, a
// broken one that something besides the gap gives away, a key that's wrong, a sheet that can't be had again, or a ready PDF
// that's no longer the page's own.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ADVICE } from "@/components/paper/advice";
import { fromAddress, guessPaper, paperCss, START, toAddress, type Choice } from "@/components/paper/choice";
import { another, CLEAR, count, deal, FIELD, FIRST, LAST, nameOf, pile, readName, STEPS, type SheetId, type Step } from "@/components/paper/deal";
import { READY } from "@/components/paper/desk";
import { Key, ORDER, PAPERS, Sheet, TOP } from "@/components/paper/sheet";
import { point, REACH, THINGS, type Curve } from "@/components/paper/things";
import { SiteProvider } from "@/components/site/site";
import { SITE } from "@/lib/facts";
import { LANGS } from "@/lib/lang";
import { Paper } from "@/pages/Paper";
import { onPaper, TEN } from "../scripts/papers/on-paper";
import { PAGES } from "../scripts/pages";

const SOME = 500, steps = [1, 2, 3] as Step[], numbers = Array.from({ length: SOME }, (_, i) => FIRST + i * 17);
const dots = (cs: Curve[]) => cs.flatMap((c) => Array.from({ length: 25 }, (_, i) => point(c, i / 24)));

describe(`${SOME} sheets of every step`, () => {
  it.each(steps)("step %i: nothing overlaps, nothing is cut, and each side gets the same", (step) => {
    const { each, size, apart } = STEPS[step - 1], half = each / 2;
    for (const n of numbers) {
      const items = deal(step, n);
      for (const side of ["L", "R"] as const) {
        expect(count(items, side, "whole"), `${n}`).toBe(half);
        for (const gap of ["L", "R"] as const) expect(count(items, side, "chipped", gap), `${n}`).toBe(half / 2);
      }
      for (const [i, a] of items.entries()) {
        expect(Math.abs(a.x) + size / 2, `${n} is cut`).toBeLessThanOrEqual(FIELD.width / 2 + 1e-9);
        expect(Math.abs(a.u) + size / 2, `${n} is cut`).toBeLessThanOrEqual(FIELD.depth / 2 + 1e-9);
        expect(Math.abs(a.x) - size / 2, `${n}: on the middle line`).toBeGreaterThanOrEqual(CLEAR - 1e-9);
        expect(a.x < 0 ? "L" : "R").toBe(a.side);
        for (const b of items.slice(0, i)) if (Math.hypot(a.x - b.x, a.u - b.u) < apart - 1e-9) expect.fail(`${n}: two are too close`);
      }
    }
    expect(apart).toBeGreaterThan(size + 0.4);                       // room for a ring drawn by hand
  }, 60_000);
  it("fit on both papers, with the bright line beside them, clear of what a printer can't reach", () => {
    for (const p of Object.values(PAPERS)) { expect((p.w - FIELD.width * 10) / 2 - 10).toBeGreaterThan(7); expect(p.h - FIELD.depth * 10).toBeGreaterThan(50); }
  });
});

describe("the drawings", () => {
  it.each(ORDER)("%s: a whole one is the same on both sides, and only the gap tells a broken one apart", (thing) => {
    const { whole, broken } = THINGS[thing], all = dots([...whole.lines, ...whole.marks]), left = dots([...broken.lines, ...broken.marks]);
    const near = (p: readonly [number, number], q: (readonly [number, number])[], d: number) => q.some((r) => Math.hypot(p[0] - r[0], p[1] - r[1]) < d);
    for (const p of [...all, ...left]) expect(Math.hypot(...p)).toBeLessThanOrEqual(REACH + 0.5);
    for (const p of all) expect(near([-p[0], p[1]], all, 0.2), `${thing} leans to one side at ${p}`).toBe(true);
    // Everything well to the right of the gap is there in both, in the same place, and nothing has been added.
    const right = all.filter((p) => p[0] > 8);
    expect(right.length).toBeGreaterThan(30);
    for (const p of right) expect(near(p, left, 1.6), `${thing}: the broken one lacks ${p}`).toBe(true);
    for (const p of left.filter((q) => q[0] > 8)) expect(near(p, all, 1.6), `${thing}: the broken one has something more at ${p}`).toBe(true);
    for (const o of whole.dots.filter((d) => d.at[0] >= 0)) expect(broken.dots, thing).toContainEqual(o);
    expect(all.filter((p) => p[0] < -30).length).toBeGreaterThan(left.filter((p) => p[0] < -30).length);
  });
});

describe("a sheet's number", () => {
  it("is on the sheet and opens the same one again, on either paper", () => {
    for (const thing of ORDER) for (const step of steps) { const s: SheetId = { thing, step, number: 4827 }; expect(readName(nameOf(s))).toEqual(s); }
    expect(readName(" d2 4827 ")).toEqual({ thing: "flowers", step: 2, number: 4827 });
    for (const bad of ["", "D2", "D4-4827", "X2-4827", "D2-0827", "D2-48271"]) expect(readName(bad), bad).toBeNull();
    const at = (p: "a4" | "letter") => { const { container, unmount } = render(<Sheet s={START.s} paper={p} side="L" line />), out = [...container.querySelectorAll("[data-item]")].map((e) => `${e.getAttribute("data-item")} ${e.getAttribute("data-chip")} ${e.getAttribute("transform")}`); unmount(); return out; };
    expect(at("a4")).toHaveLength(24);
    expect(at("letter")).toEqual(at("a4"));
  });
  it("goes in the address only when that very sheet is meant, with everything else that isn't usual", () => {
    const c: Choice = { s: { thing: "cups", step: 3, number: 4827 }, many: 5, side: "R", line: false, paper: "a4" };
    expect(toAddress(START, false)).toBe("#D2");
    expect(toAddress(c, false)).toBe("#C3&right&5-sheets&no-line");
    expect(toAddress(c, true)).toBe("#C3-4827&right&5-sheets&no-line");
    expect(fromAddress(toAddress(c, true))!.c).toEqual({ s: c.s, many: 5, side: "R", line: false });
    expect(fromAddress("#C3")!.c.s).toEqual({ thing: "cups", step: 3 });
    for (const other of ["", "#main", "#therapists", "#asked"]) expect(fromAddress(other), other).toBeNull();
  });
  it("makes a pile of different sheets, and a new one that's really new", () => {
    expect(new Set(pile({ ...START.s, number: LAST - 2 }, 10).map(nameOf)).size).toBe(10);
    for (const chance of [0, 0.5, 0.999999]) for (const now of [FIRST, 5000, LAST]) { const n = another(now, () => chance); expect(n).toBeGreaterThanOrEqual(FIRST); expect(n).toBeLessThanOrEqual(LAST); expect(pile({ ...START.s, number: now }, 10).map((s) => s.number)).not.toContain(n); }
  });
});

describe("paper and words", () => {
  it("guesses Letter only where people print on it", () => {
    expect(guessPaper("en-US", "America/New_York")).toBe("letter");
    expect(guessPaper("es-MX", "America/Mexico_City")).toBe("letter");
    for (const [l, z] of [["en-US", "Asia/Kolkata"], ["en-IN", "Asia/Kolkata"], ["en-GB", "Europe/London"], ["pt-BR", "America/Sao_Paulo"], ["en", ""]]) expect(guessPaper(l, z), l + z).toBe("a4");
    expect(paperCss("letter")).toBe("@page{size:letter landscape;margin:0}");
  });
  it("has the line at the top in every language Purna speaks, for every thing", () => {
    for (const { code } of LANGS) for (const t of ORDER) { expect(TOP[code][t]).toHaveLength(2); for (const s of TOP[code][t]) expect(s, `${code} ${t}`).toMatch(/[.।]$/); }
    expect(new Set(LANGS.flatMap((l) => ORDER.map((t) => TOP[l.code][t].join()))).size).toBe(LANGS.length * ORDER.length);
  });
  it("rings every whole one on the key, and nothing else", () => {
    for (const step of steps) { const { container, unmount } = render(<Key s={{ ...START.s, step }} across={150} />), size = STEPS[step - 1].size * 10; expect([...container.querySelectorAll("circle")].filter((c) => Number(c.getAttribute("r")) > size / 2)).toHaveLength(STEPS[step - 1].each); expect(screen.getByRole("img").getAttribute("aria-label")).toContain(`${STEPS[step - 1].each / 2} whole ones ringed on the left, ${STEPS[step - 1].each / 2} on the right`); unmount(); }
  });
});

describe("the page", () => {
  const show = () => { const { container } = render(<SiteProvider><Paper /></SiteProvider>); return { job: container.querySelector<HTMLElement>(".paper-job")!, desk: () => screen.getAllByRole("img", { name: /^Sheet / })[0].getAttribute("aria-label")! }; };
  const labels = (job: HTMLElement) => [...job.querySelectorAll("svg[role=img]")].map((e) => e.getAttribute("aria-label")!);
  beforeEach(() => { history.replaceState(null, "", "/paper"); localStorage.clear(); window.print = vi.fn(); window.matchMedia = vi.fn().mockImplementation((q: string) => ({ matches: /reduce/.test(q), addEventListener() {}, removeEventListener() {} })) as never; });

  it("prints what's on the screen: every sheet, then the key on a page of its own", () => {
    const { job, desk } = show();
    fireEvent.click(screen.getByRole("radio", { name: "5" }));
    fireEvent.click(screen.getByRole("radio", { name: "Apples" }));
    fireEvent.click(screen.getByRole("radio", { name: "Right" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Print" })[0]);
    expect(window.print).toHaveBeenCalledOnce();
    expect(job.children).toHaveLength(1 + 5 + 1);                    // the paper's size, five sheets, the last page
    const all = labels(job), sheets = all.filter((l) => l.startsWith("Sheet ")), keys = all.filter((l) => l.startsWith("The key"));
    expect(sheets[0]).toBe(desk());
    expect(new Set(sheets).size).toBe(5);
    expect(keys.map((k) => /sheet (\S+):/.exec(k)![1])).toEqual(sheets.map((s) => /^Sheet (\S+)\./.exec(s)![1]));
    expect(sheets[0]).toMatch(/Circle every whole apple\. Leave the bitten ones\. 6 whole apples and 6 bitten apples stand on the left half.*A bright line runs down the right edge/);
    expect([...job.children].slice(1, 6).some((p) => p.querySelector(".leaf-key"))).toBe(false);
    expect(job.lastElementChild!.textContent).toContain(ADVICE[0].b);
    expect(job.lastElementChild!.textContent).toMatch(/Call your emergency number now: 112 in India and the EU, 999 in the UK\./);
    fireEvent.click(screen.getByRole("radio", { name: "Letter" })); fireEvent.click(screen.getAllByRole("button", { name: "Print" })[0]);
    expect(job.lastElementChild!.textContent).toMatch(/now: 911 in the US and Canada\./);
    expect(job.querySelector("style")!.textContent).toBe(paperCss("letter"));
  });
  it("deals another one, opens one by its number, and says so when a number isn't one", () => {
    const { desk } = show(), first = desk();
    fireEvent.click(screen.getAllByRole("button", { name: "Another one" })[0]);
    expect(desk()).not.toBe(first);
    const box = screen.getByRole("textbox", { name: "The number at its foot" });
    fireEvent.change(box, { target: { value: "banana" } }); fireEvent.click(screen.getByRole("button", { name: "Open that sheet" }));
    expect(screen.getByRole("alert").textContent).toMatch(/isn’t a sheet’s number/);
    Element.prototype.scrollIntoView = vi.fn();
    fireEvent.change(box, { target: { value: "l3-1234" } }); fireEvent.click(screen.getByRole("button", { name: "Open that sheet" }));
    expect(desk()).toMatch(/^Sheet L3-1234\./);
    expect(location.hash).toBe("#L3-1234");
    expect(screen.queryByRole("alert")).toBeNull();
  });
  it("opens the sheet that's in the address", () => { history.replaceState(null, "", "/paper#B1-5555&right"); const { desk } = show(); expect(desk()).toMatch(/^Sheet B1-5555\..*4 whole biscuits.*right edge/); });
  it("is honest: practice and no test, with a source beside each claim", () => {
    show();
    const helps = document.getElementById("helps")!;
    expect(helps.textContent).toMatch(/too weak to recommend it.*Seven trials.*142 people, showed no clear gain on tests of neglect.*65 trials with 1,951 people couldn’t say/);
    expect(within(helps).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["https://www.ncbi.nlm.nih.gov/books/NBK585577/", "https://pmc.ncbi.nlm.nih.gov/articles/PMC8247630/", "https://pmc.ncbi.nlm.nih.gov/articles/PMC8247630/"]);
    expect(document.getElementById("therapists")!.textContent).toMatch(/No norms\. Nobody has measured/);
    expect(document.getElementById("main")!.textContent).not.toMatch(/rehab(?!ilitation, 2021)|\brecover|\bcure|\bpatients?\b|\bgame|proven/i);
  });
  it("is in the list of pages, under the words people search for", () => { const p = PAGES.find((x) => x.path === "/paper")!; expect(p.title).toMatch(/visual scanning worksheets/i); expect(p.title.length).toBeLessThanOrEqual(65); expect(p.description!.length).toBeLessThanOrEqual(170); });
});

describe("the ten ready sheets", () => {
  const pdf = readFileSync(join(process.cwd(), "web/public", READY)).toString("latin1");
  it("are the page's own as they stand now: change the sheets, and they have to be printed again", () => {
    expect(readFileSync(join(process.cwd(), "scripts/papers/on-paper.sum"), "utf8").trim(), "Print them again: the command is at the top of scripts/papers/on-paper.print.ts").toBe(createHash("sha256").update(onPaper()).digest("hex"));
    expect(onPaper()).toContain(`${SITE.replace("https://", "")}/paper`);
  });
  it("are eleven landscape pages of A4, easy to hard", () => {
    expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(TEN.length + 1);
    expect(pdf).toMatch(/\/MediaBox \[0 0 84[12](\.\d+)? 59[45](\.\d+)?\]/);
    expect(TEN.map((s) => s.step)).toEqual([...TEN.map((s) => s.step)].sort());
    expect(new Set(TEN.map(nameOf)).size).toBe(10);
  });
});
