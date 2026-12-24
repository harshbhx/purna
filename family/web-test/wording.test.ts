// Where Purna stands, said the same way everywhere (rule 7 in AGENTS.md). Two mistakes would do harm: a page that says a pilot
// is further along than it is, and a page a clinician or a family acts on that forgets to say who has tested Purna so far.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { LANGS } from "@/lib/lang";
import { words } from "@/lib/reading";
import { loadText } from "@/lib/site-text";
import { library, plain } from "../scripts/markdown";

const root = resolve(process.cwd(), ".."), read = (file: string) => readFileSync(join(root, file), "utf8");
const inside = (dir: string): string[] => readdirSync(join(root, dir)).flatMap((f) => { const at = `${dir}/${f}`; return statSync(join(root, at)).isDirectory() ? inside(at) : /\.(tsx?|md)$/.test(f) ? [at] : []; });
/** Everything a visitor or a reader of the repo sees. Not AGENTS.md, which quotes what mustn't be written. */
const files = [...inside("family/web/src"), ...inside("docs"), "README.md", "ACCESSIBILITY.md", "CONTRIBUTING.md", "CITATION.cff", "family/scripts/pages.ts"];
/** The words only: no tags, no links, no line breaks inside a sentence. */
const bare = (s: string) => s.replace(/\]\([^)]*\)/g, "]").replace(/<[^<>]*>/g, "").replace(/[*_[\]>`]/g, "").replace(/\s+/g, " ");

/** "pilot" and, later in the same sentence, one of these. */
const said = (pilot: string, ...ways: string[]) => new RegExp(`(?<!\\p{L})${pilot}(?!\\p{L})[^.!?;।]{0,60}(?<!\\p{L})(?:${ways.join("|")})(?!\\p{L})`, "iu");
/** A pilot that has begun, or been approved, or is about to begin, in each language the site speaks. */
const FURTHER = [
  said("pilots?", "(?:is|are|has|have)(?: now| already| been)* (?:under ?way|running|ongoing|approved|begun|started|starting|recruiting|enrolling)", "(?:starts?|begins?|launch(?:es)?|starting|beginning) (?:soon|shortly|now|this|next)"),
  /\b(ongoing|running|approved|current) pilot\b/i,
  said("piloto", "en marcha", "en curso", "ha empezado", "ha comenzado", "empieza", "comienza", "muy pronto", "aprobad[oa]", "em andamento", "em curso", "começou", "começa", "em breve", "aprovad[oa]"),
  said("pilote", "en cours", "a commencé", "a débuté", "commence", "démarre", "bientôt", "approuvé"),
  /पायलट[^।!?]{0,60}(शुरू (हो|हुई|हुआ)|जारी है|मंज़ूरी|जल्द)/,
];
/** "Before the pilot is approved" and "no pilot has started" are fine. */
const NOT_YET = /\b(before|until|once|when|after|if|unless|no|not|never|nobody)\b|n[’']t\b/i;
const further = (sentence: string) => FURTHER.some((r) => r.test(sentence)) && !NOT_YET.test(sentence);
/** What we used to write. Purna is open to anyone, so nobody can know that no one with neglect has used it. */
const OLD = /(tried|used|tested) with patients|(nobody|no one) with neglect has|simulated players, not patients/i;

describe("where Purna stands", () => {
  it("is never said to be further along than it is", () => {
    for (const s of ["The first pilot is now under way.", "Our pilot starts soon.", "Part of an approved pilot.", "La prueba piloto ha comenzado.", "L’essai pilote a commencé.", "O teste piloto já começou.", "पहली पायलट स्टडी शुरू हो गई है।"]) expect(further(s), s).toBe(true);
    for (const s of ["The first pilot is in preparation.", "Nothing changes until the pilot is approved.", "La primera prueba piloto está en preparación."]) expect(further(s), s).toBe(false);
    expect(files.flatMap((f) => bare(read(f)).split(/(?<=[.!?।])\s/).filter(further).map((s) => `${f}: ${s.slice(0, 200)}`))).toEqual([]);
  });

  it("is said as where it is, and not as what's missing", () => {
    // The brand's own page and guide have a test of their own.
    expect(files.filter((f) => !/pages\/Brand\.tsx$|docs\/brand\//.test(f) && OLD.test(bare(read(f))))).toEqual([]);
  });

  it.each([
    ["The page for therapists", "family/web/src/pages/Therapists.tsx"], ["The science page", "family/web/src/pages/Science.tsx"],
    ["Someone's page, for their therapist,", "family/web/src/components/clinic/person-page.tsx"], ["The printed report", "family/web/src/components/purna/summary-sheet.tsx"],
    ["The invitation under every guide", "family/web/src/components/reading/parts.tsx"],
    ...["clinicians", "therapists", "results", "safety", "terms", "accessibility"].map((id) => [`/docs/${id}`, `family/web/src/content/docs/${id}.md`]),
    ["The README", "README.md"], ["ACCESSIBILITY.md", "ACCESSIBILITY.md"],
  ])("%s says who has tested it so far, with an “only”, and what's in preparation", (_name, file) => {
    const s = bare(read(file));
    expect(s).toMatch(/tested( so far)? only with simulated players/i);
    expect(s).toMatch(/first pilot[^.;]* in preparation/i);
  });

  it.each(LANGS.map((l) => [l.english, l.code] as const))("is on the label and in the first answer of the home page, in %s", async (_name, code) => {
    const { lang, text } = await loadText(code);
    expect(lang).toBe(code);
    const PREPARING = { en: /pilot[^.]* in preparation/i, es: /prueba piloto[^.]* en preparación/i, fr: /essai pilote[^.]* en préparation/i, pt: /teste piloto[^.]* em preparação/i, hi: /छोटी रिसर्च की तैयारी/, gu: /નાના સંશોધનની તૈયારી/ }[code];
    const ONLY_SIMULATED = { en: /only with simulated players/, es: /solo se ha probado con personas simuladas/, fr: /n’a été testé qu’avec des séances simulées/, pt: /só foi testado com pessoas simuladas/, hi: /सिर्फ़ कंप्यूटर के बनाए राउंड/, gu: /ફક્ત કમ્પ્યુટરે બનાવેલા રાઉન્ડ/ }[code];
    for (const s of [text.hero.honest, text.truth.next, text.faq.list[0].a]) expect(s).toMatch(PREPARING);
    expect(text.faq.list[0].a).toMatch(ONLY_SIMULATED);
  });

  it("never says as a fact that practice makes people better at looking", () => {
    // Small trials that don't agree, and nobody has tested it with Purna. "May" is as far as it goes, or what a handbook says of weak evidence.
    const FLAT = /\b(makes? people|people (do |will )?get) better at (looking|searching)|\bhelps? (searching|scanning)\b|\bproven (exercise|practice|therapy)/i, said = (s: string) => FLAT.test(s) && !/\bmay\b|too weak/i.test(s);
    for (const s of ["Practice makes people better at looking.", "Because people do get better at looking.", "Practice at searching helps searching, in a clinic."]) expect(said(s), s).toBe(true);
    expect(files.flatMap((f) => bare(read(f)).split(/(?<=[.!?])\s/).filter(said).map((s) => `${f}: ${s.slice(0, 200)}`))).toEqual([]);
  });

  it("says the same everywhere about who pays, and gives old numbers their years", () => {
    for (const f of ["family/web/src/components/partners/stands.tsx", "family/web/src/content/docs/clinicians.md"]) expect(bare(read(f)), f).toMatch(/Families never pay\. The plan is that clinics pay by the month, after the pilot\. It isn[’']t settled yet\./);
    expect(files.filter((f) => /nothing for sale|not for sale/i.test(bare(read(f))))).toEqual([]);
    // The study of therapy in Indian hospitals followed people treated from 2009 to 2013.
    for (const f of files) for (const line of read(f).split("\n").filter((l) => /INSPIRE/.test(l) && /7\.6/.test(l) || /1 in 13 had occupational/.test(l))) expect(line, f).toMatch(/2009 (to|and) 2013|\[2009, 2013\]/);
  });

  it("leads from every help page that speaks of the first pilot to its plan", () => {
    const links = (x: unknown): string[] => (Array.isArray(x) ? (x[0] === "a" ? [x[1] as string] : x.flatMap(links)) : []);
    const about = library().pages.filter((p) => /first pilot/i.test(`${words(p.lede)} ${plain(p.blocks)}`));
    expect(about.length).toBeGreaterThan(5);
    for (const p of about) expect(links([p.lede, p.blocks]), p.path).toContain("/pilot");
  });
});
