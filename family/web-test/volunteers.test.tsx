// The papers for healthy volunteers, and the Hindi and Gujarati ones. What's tested is what would do harm: a translation that
// lost a sentence, a number or a blank, one that's older than its English (someone would sign what no committee has read),
// English left in the middle of it, a paper that doesn't say nobody has checked it, and a download that isn't there.
import { render, screen, within } from "@testing-library/react";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { inflateRawSync } from "node:zlib";
import { afterEach, describe, expect, it } from "vitest";
import { LANGS, N, PAPERS, SIDE_BY_SIDE, UNCHECKED } from "@/components/pilot/plan";
import { EN, ICMR_ASKS, lines, sheetText, VOLUNTEERS, type Papers } from "@/components/pilot/words";
import { GU } from "@/components/pilot/words-gu";
import { HI } from "@/components/pilot/words-hi";
import { SiteProvider } from "@/components/site/site";
import { Pilot } from "@/pages/Pilot";
import { pages } from "../scripts/papers/pilot/papers";
import { made, sideBySide, WAYS } from "../scripts/papers/pilot/side-by-side";

const root = resolve(process.cwd(), ".."), pub = (path: string) => resolve(process.cwd(), "web/public", path);
const printed = JSON.parse(readFileSync(resolve(process.cwd(), "scripts/papers/pilot/printed.json"), "utf8")) as Record<string, string>, print = (t: string) => createHash("sha256").update(t).digest("hex").slice(0, 16);
const papers = pages().map((p) => ({ ...p, doc: new DOMParser().parseFromString(p.html, "text/html") })), translated = papers.filter((p) => p.lang !== "en");
const own = Object.fromEntries([EN, HI, GU].map((w) => [w.lang, w])) as Record<string, Papers>;
const show = () => render(<SiteProvider><Pilot /></SiteProvider>).container.querySelector("main")!;
/** "Week 1" is "the first week" in both languages: the only numbers that may turn into words. */
const WEEK = /^sheet\.parts\.2\.list\.[012]\.0$/;
const count = (t: string, what: RegExp) => (t.match(what) ?? []).length, digits = (t: string) => (t.match(/\d+/g) ?? []).sort().join(" ");

describe.each(WAYS)("the $name papers", ({ w, back, look, from }) => {
  const english = new Map(lines(EN)), theirs = lines(w).filter(([k]) => k !== "unchecked");

  it("have every piece of the English, and nothing else", () => {
    expect(theirs.map(([k]) => k).sort()).toEqual([...english.keys()].sort());
  });
  it("have the same numbers, the same places to fill in and the same words in bold", () => {
    for (const [k, t] of theirs) {
      const e = english.get(k)!;
      if (!WEEK.test(k)) expect(digits(t), k).toBe(digits(e));
      expect(count(t, /(?<!_)___(?!_)/g), `${k}: places for a name`).toBe(count(e, /(?<!_)___(?!_)/g));
      expect(count(t, /(?<!_)__(?!_)/g), `${k}: places for a number`).toBe(count(e, /(?<!_)__(?!_)/g));
      expect(count(t, /\*\*/g), `${k}: bold`).toBe(count(e, /\*\*/g));
    }
  });
  it("answer the same of ICMR's ten in each part", () => {
    expect(w.sheet.parts.map((p) => p.icmr)).toEqual(EN.sheet.parts.map((p) => p.icmr));
    expect(w.volunteers.parts.map((p) => p.icmr)).toEqual(EN.volunteers.parts.map((p) => p.icmr));
  });
  it("were made from today's English", () => {
    expect(from, "The English has changed. Change the translation and its way back first, then MADE_FROM in scripts/papers/pilot/back-*.ts").toBe(made());
  });
  it("have a way back into English for every sentence, and a reason for each one to look at first", () => {
    expect(Object.keys(back).sort()).toEqual([...english.keys()].sort());
    for (const [k, t] of Object.entries(back)) expect(count(t, /\*\*/g), `${k}: bold`).toBe(count(english.get(k)!, /\*\*/g));
    expect(Object.keys(look).length).toBeGreaterThan(5);
    for (const [k, why] of Object.entries(look)) { expect(english.has(k), k).toBe(true); expect(why.length, k).toBeGreaterThan(20); }
  });
  it("send people to 112, and to nobody else", () => {
    for (const t of [w.sheet.parts[3].p[1], w.card.now[0]]) expect(t).toContain("112");
    for (const [k, t] of theirs) expect(t, k).not.toMatch(/\b(100|101|102|108|911|999)\b/);
  });
});

describe("on paper, in Hindi and Gujarati", () => {
  it("comes as the four papers people hold, in both", () => {
    expect(translated.map((p) => p.file)).toEqual(["hi", "gu"].flatMap((l) => ["pilot-information-sheet", "pilot-consent-form", "pilot-home-card", "pilot-volunteers"].map((f) => `${f}-${l}`)));
  });
  it.each(translated)("$file says at the top of each page that nobody has checked it, in both languages", ({ doc, lang }) => {
    expect(doc.documentElement.lang).toBe(lang);
    for (const page of doc.querySelectorAll(".page")) {
      const top = page.querySelector(".top")!;
      expect(top.querySelector("[lang=en]")!.textContent).toBe(UNCHECKED);
      expect(top.textContent).toBe(`${own[lang].unchecked}${UNCHECKED}`);
      expect(page.querySelector(".foot [lang=en]")!.textContent).toMatch(lang === "hi" ? / in Hindi\. / : / in Gujarati\. /);
    }
  });
  it.each(translated)("$file has no English left in it but the name", ({ doc, lang }) => {
    const body = [...doc.querySelectorAll(".body")].map((b) => b.textContent).join(" ");
    expect([...new Set(body.match(/[A-Za-z]{2,}/g) ?? [])].filter((x) => x !== "Purna")).toEqual([]);
    expect(body).toMatch(lang === "hi" ? /[\u0900-\u097F]{3}/ : /[\u0A80-\u0AFF]{3}/);
    expect(body, "a letter from the other language").not.toMatch(lang === "hi" ? /[\u0A80-\u0AFF]/ : /[\u0900-\u0963\u0966-\u097F]/);
  });
  it.each([...translated, ...papers.filter((p) => p.file === "pilot-volunteers")])("$file.pdf is A4, whole, set in its own letters, and printed from today's words", ({ file, html, doc, lang }) => {
    const pdf = readFileSync(pub(`print/${file}.pdf`)).toString("latin1"), sheets = PAPERS.find((p) => file.startsWith(p.file))!.pages;
    expect(pdf.match(/\/Type\s*\/Page\b(?!s)/g)).toHaveLength(sheets);
    expect(doc.querySelectorAll(".page")).toHaveLength(sheets);
    for (const box of pdf.match(/\/MediaBox\s*\[[^\]]+\]/g)!) expect(box).toMatch(/0 0 59[45](\.\d+)? 84[12](\.\d+)?/);
    expect(print(html), "print it again: see scripts/papers/pilot/print.ts").toBe(printed[file]);
    if (lang !== "en") expect(pdf).toMatch(lang === "hi" ? /\+Mukta-/ : /\+MuktaVaani-/);
  });
  it("keeps the large letters and the lines down both sides for the person", () => {
    for (const p of translated.filter((x) => /sheet|consent/.test(x.file))) for (const page of p.doc.querySelectorAll(".page")) expect(page.querySelectorAll(".edge.l, .edge.r"), p.file).toHaveLength(2);
    for (const p of translated.filter((x) => /sheet/.test(x.file))) expect(p.html.slice(p.html.indexOf(".edge{"))).toMatch(/body\{font-size:14pt/);
  });
});

describe("the paper for healthy volunteers", () => {
  const text = sheetText(VOLUNTEERS), form = papers.find((p) => p.file === "pilot-volunteers")!.doc;
  it("says the ten things ICMR asks for, and the ones a healthy person needs to hear", () => {
    expect([...new Set(VOLUNTEERS.parts.flatMap((p) => p.icmr))].sort((a, b) => a - b)).toEqual(ICMR_ASKS.map((_, i) => i + 1));
    for (const say of [/This is research/, /20 healthy people to do it two times/, /a few days apart/, /five minutes or less/, /not a test of your health/, /does not mean that something is wrong/, /something a doctor should look at, we will tell you, and help you to see one/, /will not help you yourself/, /treatment is free/, /stop at any time/, /nothing changes for you or your family/, /code, not your name/, /other countries/, /pay back your travel/, /ethics committee must say yes/, /tell you what we found/]) expect(text).toMatch(say);
    expect(N.healthyChecks * N.healthy).toBe(40);
  });
  it("reads as easily as the other sheet", () => {
    for (const s of text.split(/[.?!\n]+/)) expect(s.trim().split(/\s+/).length, s).toBeLessThanOrEqual(20);
    expect(text).not.toMatch(/\b\w+(n’t|’ll|’re|’ve|n't)\b/);
  });
  it("has the sheet and the form on one piece of paper, with room for the person, a witness and whoever explained it", () => {
    const [front, back] = form.querySelectorAll(".page");
    expect(front.querySelector(".form")).toBeNull();
    expect([...back.querySelectorAll(".sign h2")].map((h) => h.textContent)).toEqual(VOLUNTEERS.form.signs.map((s) => s.who));
    expect(back.querySelectorAll(".lines .box")).toHaveLength(VOLUNTEERS.form.lines.length + 1);
    expect(back.querySelector(".thumb")).toBeTruthy();
  });
});

/** One file out of a .docx, which is a zip. */
function inside(file: string, name: string): string {
  const zip = readFileSync(file);
  for (let at = zip.indexOf("PK\u0001\u0002", 0, "latin1"); at >= 0; at = zip.indexOf("PK\u0001\u0002", at + 4, "latin1")) {
    const n = zip.readUInt16LE(at + 28);
    if (zip.toString("utf8", at + 46, at + 46 + n) !== name) continue;
    const local = zip.readUInt32LE(at + 42), data = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28), packed = zip.subarray(data, data + zip.readUInt32LE(at + 20));
    return (zip.readUInt16LE(at + 10) ? inflateRawSync(packed) : packed).toString("utf8");
  }
  throw new Error(`${name} isn't in ${file}`);
}

describe("on the page", () => {
  afterEach(() => { location.hash = ""; });

  it("lets someone pick a language, and hands over every paper there is in it", () => {
    show();
    const pick = within(screen.getByRole("group", { name: "Show them in" })).getAllByRole<HTMLInputElement>("radio");
    expect(pick.map((r) => [r.value, r.checked])).toEqual([["en", true], ["hi", false], ["gu", false]]);
    for (const { id, english } of LANGS) {
      const list = screen.getByRole("list", { name: `The papers in ${english}` }), links = within(list).getAllByRole<HTMLAnchorElement>("link").map((a) => a.getAttribute("href")!);
      expect(links).toEqual(papers.filter((p) => p.lang === id).map((p) => `/print/${p.file}.pdf`));
      for (const l of links) expect(existsSync(pub(l.slice(1))), l).toBe(true);
    }
  });
  it("calls each paper what the paper calls itself, in letters the page has", () => {
    for (const w of [HI, GU]) {
      const lang = w.lang as "hi" | "gu";
      expect(PAPERS.flatMap((p) => (p.own ? [p.own[lang]] : []))).toEqual([w.names.sheet, w.names.consent, w.names.card, w.names.volunteers]);
    }
    expect(printed["letters-gu"], "cut the letters again: see scripts/papers/pilot/print.ts").toBe(print([LANGS[2].name, ...PAPERS.flatMap((p) => (p.own ? [p.own.gu] : []))].join(" ")));
  });
  it.each([["#hindi", "hi"], ["#gujarati", "gu"]])("opens %s on its own papers", (hash, lang) => {
    location.hash = hash;
    show();
    expect(screen.getAllByRole<HTMLInputElement>("radio").find((r) => r.checked)!.value).toBe(lang);
    expect(document.querySelector(hash)).toBeTruthy();
  });
  it("keeps the name of the chosen language readable", () => {
    // styles.css gives every span in these buttons the page's own dark colour, so one inside another vanishes on the dark button.
    for (const label of show().querySelectorAll("#papers fieldset label")) expect(label.querySelector("span span"), label.textContent!).toBeNull();
  });
  it("says that the translations are drafts before the first of them, and no longer that they're missing", () => {
    const main = show(), plan = papers.find((p) => p.file === "pilot-plan")!.doc.body.textContent!;
    for (const lang of ["hi", "gu"]) expect(main.querySelector(`[data-papers=${lang}]`)!.textContent!.startsWith(`${UNCHECKED}.`), lang).toBe(true);
    for (const text of [main.textContent!, plan]) { expect(text).toMatch(/our own drafts/); expect(text).not.toMatch(/[Ss]till to write|a shorter sheet for the healthy/); }
  });
  it.each(LANGS)("has a Word file in $english with all of its papers", ({ id }) => {
    const words = inside(pub(`print/pilot-papers${id === "en" ? "" : `-${id}`}.docx`), "word/document.xml").replace(/<\/w:p>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&"), w = own[id];
    for (const title of [w.sheet.title, w.consent.title, w.card.title, w.volunteers.title, w.sheet.parts[3].h, w.small.thumb]) expect(words).toContain(title);
    expect(words).toContain("112");
    if (id !== "en") expect(words).not.toMatch(/Thumbprint|Signature|phone/);
  });
});

it("docs/pilot-translations.md says what the papers say today", () => {
  const doc = readFileSync(resolve(root, "docs/pilot-translations.md"), "utf8");
  expect(doc === sideBySide(), "write it again: see scripts/papers/pilot/side-by-side.ts").toBe(true);
  expect(SIDE_BY_SIDE.endsWith("/docs/pilot-translations.md")).toBe(true);
});
