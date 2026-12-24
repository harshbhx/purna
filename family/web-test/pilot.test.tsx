// The first pilot: the page (/pilot), and the papers people print from it (scripts/papers/pilot). What's tested is what would
// do harm if it were wrong: a paper older than its words, a claim nobody can make yet, a consent sheet that's hard to read
// or leaves out something ICMR asks for, a dead link, a number that differs between the page and the paper.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { flowerLine } from "@/components/pilot/line";
import { ANSWERS, BESIDE, couldStillBe, DRAFT, EMERGENCY, JOIN, LATER, LOAD, N, PAPERS, SIDE_BY_SIDE, SOURCES, STEPS, STOPS, TRIED } from "@/components/pilot/plan";
import { CONSENT, ICMR_ASKS, SHEET, sheetText } from "@/components/pilot/words";
import { SiteProvider } from "@/components/site/site";
import { Pilot } from "@/pages/Pilot";
import { checkItems } from "../../Assets/Scripts/Core/Check";
import { CHECK_FORMS, CHECK_LIMIT_S } from "../../Assets/Scripts/Core/PurnaTypes";
import { pages } from "../scripts/papers/pilot/papers";

const pub = (path: string) => resolve(process.cwd(), "web/public", path), read = (html: string) => new DOMParser().parseFromString(html, "text/html");
const show = () => render(<SiteProvider><Pilot /></SiteProvider>).container.querySelector("main")!;
const papers = pages().map((p) => ({ ...p, doc: read(p.html) }));
const paper = (file: string) => papers.find((p) => p.file === file)!.doc;
const wordsOf = (d: ParentNode) => (d as HTMLElement).textContent!.replace(/\s+/g, " ");

/** The address of a page of ours leads somewhere: the page exists, and so does the heading it points at. */
function leads(href: string): boolean {
  const [, dir, name, anchor] = /^\/(?:(docs|guides)\/)?([\w-]+)(?:\?[\w=]+)?(?:#([\w-]+))?$/.exec(href) ?? [];
  if (!name) return false;
  if (!dir) return existsSync(resolve(process.cwd(), "web", `${name}.html`));
  const file = resolve(process.cwd(), "web/src/content", dir, `${name}.md`);
  if (!existsSync(file) || !anchor) return existsSync(file);
  return [...readFileSync(file, "utf8").matchAll(/^#{1,6} (.+)$/gm)].some((m) => m[1].toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-") === anchor);
}

/** What nobody may write about the pilot, on the page or on paper. */
const NEVER = [
  /\b(underway|under way|recruiting|starting soon|has started|is running|approved by)\b/i, /\bpatients?\b/i, /\bgames?\b/i, /\brehab/i, /\b(proven|clinically tested|recovery?)\b/i,
  /[—→←]| · /, /₹|\bRs\.?\s?\d|\bINR\b|\blakh/i, /(\+91|\b[6-9]\d{4}\s?\d{5}\b)/, /\b(?:[A-Z][\w.’]+ )+(?:Hospitals?|Medical College|Institute|University)\b(?! of East Anglia)/, /\bDr\.? [A-Z]/,
  /\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December)\b/, /\b(January|February|March|April|May|June|July|August|September|October|November|December) 2027\b/,
];

describe("the line of four weeks", () => {
  const f = flowerLine({ cx: 260, cy: 262, r: 246, ground: 610, from: 0, to: 520, width: 7 });
  it("is one line with a petal for every session, week 2 on the left and week 3 on the right", () => {
    expect(f.d.match(/M/g)).toHaveLength(1);
    expect(f.petals.map((p) => p.n)).toEqual(Array.from({ length: N.sessions }, (_, i) => i + 1));
    for (const p of f.petals) expect(p.x < 260 ? 2 : 3, `petal ${p.n}`).toBe(p.week);
    expect(f.petals.filter((p) => p.week === 2)).toHaveLength(5);
  });
  it("stays inside its circle and lands back on the ground where it was told to", () => {
    for (const p of f.petals) expect(Math.hypot(p.x - 260, p.y - 262)).toBeLessThan(246);
    expect(f.d.startsWith("M0 610")).toBe(true);
    expect(f.d.endsWith("H520")).toBe(true);
    expect(f.d).not.toMatch(/NaN|undefined/);
  });
});

describe("the page", () => {
  it("asks its question first, and says straight away where the pilot stands", () => {
    show();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Can people with neglect use Purna safely at home?");
    const top = screen.getByRole("region", { name: /Can people with neglect/ }).textContent!;
    expect(top).toContain("It doesn’t ask whether Purna treats anything.");
    expect(top).toContain("First pilot in preparation, planned for 2027. No clinic has agreed yet and no ethics committee has been asked.");
    expect(top).toContain("for a lead doctor to change");
  });

  it("claims nothing it can't: no hospital, no date, no money, and none of the words we don't use", () => {
    const main = show().textContent!;
    for (const no of NEVER) expect(main.match(no)?.[0], String(no)).toBeUndefined();
  });

  it("keeps Purna's own check out of what answers the question", () => {
    show();
    const answers = screen.getByRole("table", { name: "What answers the pilot’s question" }), tried = screen.getByRole("table", { name: "What is tried out for a bigger study" });
    expect(within(answers).getAllByRole("rowheader")).toHaveLength(ANSWERS.length);
    expect(answers.textContent).not.toMatch(/own check|KF-NAP|Bells/);
    for (const m of TRIED) expect(tried.textContent).toContain(m.what);
    expect(within(tried).getByRole("row", { name: /Neglect in daily life/ }).textContent).toContain("never sees the Purna results");
  });

  it("says the same about the check as the check itself: its four tables, their lamps and its limit", () => {
    const tables = CHECK_FORMS.map((form) => checkItems(form, "L"));
    expect(N.checks).toBe(CHECK_FORMS.length);                     // so nobody in the pilot meets a table twice
    for (const t of tables) for (const kind of ["whole", "chipped"]) expect(t.filter((i) => i.kind === kind)).toHaveLength(N.lamps);
    expect(N.checkMinutes * 60).toBe(CHECK_LIMIT_S);
    show();
    const drawn = screen.getByRole("img", { name: /one of the check’s tables/ });
    expect(drawn.querySelectorAll(".nt-chip")).toHaveLength(N.lamps);
    expect(drawn.querySelectorAll(".nt-lamp:not(.nt-chip)")).toHaveLength(N.lamps);
    expect(drawn.querySelectorAll(".lit")).toHaveLength(0);        // as it stands before anyone starts: nobody's result
  });

  it("says who isn't in it although they're often asked about, and why", () => {
    const main = show().textContent!, plan = wordsOf(paper("pilot-plan").body);
    for (const text of [main, plan]) for (const x of [LATER.who, LATER.why, LATER.then]) expect(text).toContain(x);
    expect(main).toContain("They aren’t in this one.");
    expect(plan).toContain("aren’t in it.");
  });

  it("says on the page and in the plan who else takes part, who sets the weeks since the stroke, and what a doctor would stop it for", () => {
    const main = show().textContent!, plan = wordsOf(paper("pilot-plan").body);
    for (const text of [main, plan]) for (const x of [BESIDE, ...JOIN.can, ...JOIN.cannot, EMERGENCY.b, ...STOPS.flatMap((s) => [s.when, s.then])]) expect(text).toContain(x);
    expect(JOIN.cannot.join()).toMatch(/weeks ago than the lead doctor sets/);
    expect(STOPS[0].when).toMatch(/or a fall/);
    expect(EMERGENCY.b).toMatch(/blow to the head.*worst headache.*new stroke.*suddenly missing much more/);
  });

  it("does its sums right", () => {
    const main = show().textContent!;
    expect(LOAD).toEqual({ sessions: 30, calls: 30, tests: 30, checks: 40 });
    for (const [n, what] of [[30, "sessions with the therapist"], [30, "phone calls"], [30, "rounds of tests"]] as const) expect(within(screen.getByRole("region", { name: "Who brings what" })).getByText(what).nextElementSibling!.textContent).toBe(String(n));
    // Nobody harmed out of 15: with a true chance of 18.1 in 100, that would still happen one time in twenty.
    expect((1 - couldStillBe(N.start)) ** N.start).toBeCloseTo(0.05, 6);
    expect(main).toContain("could still be as high as 18 in 100");
  });

  it("says how long each step takes, and that it stands at the first", () => {
    const steps = [...show().querySelectorAll('section[aria-labelledby="steps-h"] li')].map((x) => x.textContent!);
    expect(steps).toHaveLength(STEPS.length);
    expect(steps[0]).toContain("This is where it stands.");
    for (const [i, s] of STEPS.entries()) if (i) expect(steps[i]).toContain(s.long);
  });

  it("names what isn't settled, and who settles it", () => {
    show();
    const open = screen.getByRole("table", { name: "What isn’t settled yet" });
    for (const what of [/sponsor/, /harmed/, /stay on the tablet/, /registry/, /regulator/]) expect(within(open).getByRole("rowheader", { name: what })).toBeTruthy();
    for (const row of within(open).getAllByRole("row").slice(1)) expect(within(row).getAllByRole("cell")[0].textContent!.replace("Who decides: ", "").length).toBeGreaterThan(5);
  });

  it("leads somewhere with every link, and hands over every paper", () => {
    const main = show(), known = new Set<string>([...Object.values(SOURCES).map((s) => s.href), SIDE_BY_SIDE]);
    for (const a of main.querySelectorAll("a[href]")) {
      const href = a.getAttribute("href")!;
      expect(a.textContent!.trim() || a.querySelector("img")?.getAttribute("alt"), href).toBeTruthy();
      if (href.startsWith("#")) expect(main.querySelector(href), href).toBeTruthy();
      else if (href.startsWith("https://")) expect(known.has(href), href).toBe(true);
      else if (/^\/print\//.test(href)) expect(existsSync(pub(href.slice(1))), href).toBe(true);
      else if (href.startsWith("mailto:")) expect(href).toMatch(/^mailto:harshbhx@gmail\.com/);
      else expect(leads(href), href).toBe(true);
    }
    for (const p of PAPERS) expect(main.querySelector(`a[href="/print/${p.file}.pdf"]`), p.file).toBeTruthy();
    for (const img of main.querySelectorAll("img")) expect(existsSync(pub(img.getAttribute("src")!.slice(1))), img.getAttribute("src")!).toBe(true);
  });

  it("prints every answer, and closes them again afterwards as they were", () => {
    const answers = [...show().querySelectorAll("details")], open = () => answers.map((d) => d.open);
    expect(answers.length).toBeGreaterThan(10);
    answers[3].open = true;
    const before = open();
    fireEvent(window, new Event("beforeprint"));
    expect(open().every(Boolean)).toBe(true);
    fireEvent(window, new Event("afterprint"));
    expect(open()).toEqual(before);
    expect(new Set(answers.map((d) => d.getAttribute("name")))).toEqual(new Set(["questions"]));
  });

  it("ends with the form", () => {
    show();
    const yes = screen.getByRole("region", { name: "How to say yes" });
    for (const label of ["Your name", "What you do", "Clinic or hospital", "City and country"]) expect(within(yes).getByLabelText(label)).toBeTruthy();
    expect(within(yes).getByRole("button", { name: "Write the email" })).toBeTruthy();
  });
});

describe("the papers", () => {
  const printed = JSON.parse(readFileSync(resolve(process.cwd(), "scripts/papers/pilot/printed.json"), "utf8")) as Record<string, string>;

  it.each(PAPERS)("$file is A4, has all its pages, and was printed from today's words", (p) => {
    const file = readFileSync(pub(`print/${p.file}.pdf`)), text = file.toString("latin1");
    expect(text.startsWith("%PDF-")).toBe(true);
    expect(text.match(/\/Type\s*\/Page\b(?!s)/g)).toHaveLength(p.pages);
    for (const box of text.match(/\/MediaBox\s*\[[^\]]+\]/g)!) expect(box).toMatch(/0 0 59[45](\.\d+)? 84[12](\.\d+)?/);
    expect(createHash("sha256").update(papers.find((x) => x.file === p.file)!.html).digest("hex").slice(0, 16), "print it again: see scripts/papers/pilot/print.ts").toBe(printed[p.file]);
    expect(paper(p.file).querySelectorAll(".page")).toHaveLength(p.pages);
  });

  it("says on every page that it's a draft, and leaves room for the clinic's own version and date", () => {
    for (const p of papers.filter((x) => x.lang === "en")) for (const page of p.doc.querySelectorAll(".page")) {
      expect(page.querySelector(".top")!.textContent, p.file).toBe(DRAFT);
      expect(page.querySelector(".foot")!.textContent, p.file).toMatch(/Clinic’s version .*Date/);
    }
  });

  it("claims nothing it can't, and names no hospital, date or sum of money", () => {
    for (const p of papers) for (const no of NEVER) expect(wordsOf(p.doc.body).match(no)?.[0], `${p.file} ${no}`).toBeUndefined();
  });

  it("gives the plan the same numbers as the page", () => {
    const text = wordsOf(paper("pilot-plan").body);
    for (const m of [...ANSWERS, ...TRIED]) for (const x of [m.what, m.when, m.who]) expect(text).toContain(x);
    for (const s of STEPS) expect(text).toContain(s.t);
    for (const x of ["10 to 15 people", "20 healthy people", "Twice in week 1", "20 whole lamps among 20 broken ones", "could still be as high as 18 in 100", "No clinic has agreed yet".toLowerCase(), "3 people stop because they felt unwell"]) expect(text).toContain(x);
  });

  it("gives the card ten sessions, the check in the middle, and the emergency number", () => {
    const card = paper("pilot-home-card"), rows = [...card.querySelectorAll("tbody tr")].map((r) => r.textContent!);
    expect(rows).toHaveLength(N.sessions + 1);
    expect(rows[5]).toMatch(/Halfway/);
    expect(card.querySelector(".now")!.textContent).toMatch(/Call 112 at once.*fit.*fainting.*new stroke.*no more Purna/);
    for (const r of [...card.querySelectorAll("tbody tr:not(.half)")]) expect(r.querySelectorAll(".box")).toHaveLength(3);
  });

  it("keeps the first visit away from whoever scores the second, and names off the form", () => {
    const text = wordsOf(paper("pilot-visit-form").body);
    expect(text).toMatch(/don’t look at the first one before the second/);
    expect(text).toMatch(/Write the code here, never the name/);
    expect(text).toMatch(/I haven’t seen this person’s Purna results/);
  });
});

/** Flesch-Kincaid: the school year in which most people can read it. Counts syllables the usual rough way. */
function grade(text: string): number {
  const sentences = text.split(/[.?!:\n]+/).filter((s) => /\w/.test(s)), words = text.match(/[A-Za-z0-9’'-]+/g)!;
  const syllables = (w: string) => { const s = w.toLowerCase().replace(/[^a-z]/g, "").replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, ""); return Math.max(1, (s.match(/[aeiouy]{1,2}/g) ?? []).length); };
  return 0.39 * (words.length / sentences.length) + 11.8 * (words.reduce((n, w) => n + syllables(w), 0) / words.length) - 15.59;
}

describe("the information sheet and the consent form", () => {
  it("can be read by a twelve-year-old", () => {
    expect(grade("Myocardial infarction necessitates immediate cardiological intervention and pharmacological management.")).toBeGreaterThan(12);
    expect(grade(sheetText())).toBeLessThan(6);
    for (const s of sheetText().split(/[.?!\n]+/)) expect(s.trim().split(/\s+/).length, s).toBeLessThanOrEqual(20);
    expect(sheetText()).not.toMatch(/\b\w+(n’t|’ll|’re|’ve|n't)\b/);
  });

  it("is set in letters of 14 points or more", () => {
    const css = paper("pilot-information-sheet").querySelector("style")!.textContent!, own = css.slice(css.indexOf(".edge{"));
    expect(own).toMatch(/body\{font-size:14pt/);
    for (const [, size] of own.matchAll(/font-size:([\d.]+)pt/g)) expect(Number(size)).toBeGreaterThanOrEqual(14);
  });

  it("has a bright line down both sides of every page, so either side can be found", () => {
    for (const file of ["pilot-information-sheet", "pilot-consent-form"]) for (const page of paper(file).querySelectorAll(".page")) expect(page.querySelectorAll(".edge.l, .edge.r"), file).toHaveLength(2);
  });

  it("says the ten things ICMR asks a sheet to say", () => {
    expect([...new Set(SHEET.parts.flatMap((p) => p.icmr))].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const text = sheetText();
    for (const say of [/This is research/, /10 to 15 people/, /four weeks/, /may not help you/, /tired or dizzy/, /treatment is free/, /usual care stays the same/, /stop at any time/, /code, not your name/, /other countries/, /pay back your travel/, /ethics committee/, /tell you what we found/]) expect(text).toMatch(say);
    expect(paper("pilot-information-sheet").querySelectorAll(".ask .blank")).toHaveLength(7);
  });

  it("says that they could fall, what to call 112 for, what the camera does, and that whoever sits with them can say no", () => {
    const text = sheetText(), card = paper("pilot-home-card");
    for (const say of [/you could fall/, /hit your head in a fall, your family must call 112 at once/, /suddenly cannot see well or lose your balance/, /People may have tried it on the website\. Nobody has studied how it went\./, /camera is off unless you switch it on, and its pictures never leave the tablet/, /Whoever sits with you at home takes part too\. They can also say no, or stop\./]) expect(text).toMatch(say);
    expect(CONSENT.signs[1].as![0]).toMatch(/I agree to take part too, and I can stop at any time/);
    expect(card.querySelector(".today")!.textContent).toMatch(/After a fall.*phone the clinic.*Either of you can stop/);
    expect(card.querySelector(".now")!.textContent).toMatch(/blow to the head.*worst headache.*balance or sight.*miss much more/);
  });

  it("shows a committee where the sheet says each of the ten", () => {
    show();
    const rows = within(screen.getByRole("list", { name: "The ten things, and where the sheet says them" })).getAllByRole("listitem");
    expect(rows).toHaveLength(ICMR_ASKS.length);
    for (const [i, row] of rows.entries()) {
      expect(row.textContent).toContain(ICMR_ASKS[i]);
      const where = SHEET.parts.filter((p) => p.icmr.includes(i + 1));
      expect(where.length, ICMR_ASKS[i]).toBeGreaterThan(0);
      for (const p of where) expect(row.textContent).toContain(p.h);
    }
  });

  it("has room to sign for the person, someone with them and the clinician, and for a thumbprint", () => {
    const form = paper("pilot-consent-form"), signs = [...form.querySelectorAll(".sign")];
    expect(signs.map((s) => s.querySelector("h2")!.textContent)).toEqual(CONSENT.signs.map((s) => s.who));
    for (const s of signs) expect([...s.querySelectorAll(".fields span")].map((x) => x.textContent)).toEqual([expect.stringMatching(/^Name/), "Signature", "Date"]);
    expect(signs[0].querySelector(".thumb")).toBeTruthy();
    expect(form.querySelectorAll(".lines .box")).toHaveLength(CONSENT.lines.length + 1);
  });
});
