// Writes docs/pilot-translations.md: every sentence of the Hindi and Gujarati papers beside the English it came from and its
// way back into English, with the ones to look at first on top. The way back (back-hi.ts, back-gu.ts) was written from the
// Hindi and the Gujarati alone. web-test/volunteers.test.tsx fails when the document is older than the words. In family/:
//
//   npx esbuild scripts/papers/pilot/side-by-side.ts --bundle --platform=node --format=esm --packages=external --tsconfig=tsconfig.web.json --outfile=.tmp/papers/side-by-side.mjs --log-level=warning && node .tmp/papers/side-by-side.mjs --write
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { UNCHECKED } from "@/components/pilot/plan";
import { EN, lines, type Papers } from "@/components/pilot/words";
import { GU } from "@/components/pilot/words-gu";
import { HI } from "@/components/pilot/words-hi";
import * as gu from "./back-gu";
import * as hi from "./back-hi";

/** One translation: its papers, the way back, what to look at first with the reason, and the English it was made from. */
export interface Way { name: string; w: Papers; back: Record<string, string>; look: Record<string, string>; from: string }
export const WAYS: Way[] = [{ name: "Hindi", w: HI, back: hi.BACK, look: hi.LOOK, from: hi.MADE_FROM }, { name: "Gujarati", w: GU, back: gu.BACK, look: gu.LOOK, from: gu.MADE_FROM }];
/** A fingerprint of all the English there is to translate. */
export const made = () => createHash("sha256").update(lines(EN).map((x) => x.join("\t")).join("\n")).digest("hex").slice(0, 16);
const PARTS = [["sheet", "The information sheet"], ["consent", "The consent form"], ["card", "The home card"], ["volunteers", "The volunteers’ paper"], ["names", "What the papers are called"], ["small", "Small words beside a line or at the foot"]] as const;

/** Inside a table: no bars, and a place to fill in is a line, not Markdown's own mark. */
const cell = (t: string) => t.replace(/\|/g, "\\|").replace(/_{3}/g, "……").replace(/__/g, "…").replace(/\{n\}/g, "1").replace(/\{of\}/g, "2");
const english = new Map(lines(EN));

export function sideBySide(): string {
  const out = [
    "# The pilot's papers in Hindi and Gujarati, and back again", "",
    `**${UNCHECKED}.** We wrote these. Before an ethics committee sees them, a translator has to check them, and somebody else has to turn them back into English without seeing the original. India's national guidelines ask for both, the version in the local language and its way back ([ICMR, 2017, box 4.4](https://ethics.ncdirindia.org/asset/pdf/ICMR_National_Ethical_Guidelines.pdf)).`, "",
    "This is where to start. Each sentence stands beside the English it came from, and beside what it says when only the Hindi or the Gujarati is read and put back into English, word for word. The way back is ours too, so it isn't an independent check: it shows where we already saw something drift.", "",
    "**Bold** is bold on the paper, and … is a place the clinic fills in. The papers are on [purna.byharsh.cv/pilot](https://purna.byharsh.cv/pilot#papers), as PDFs and as Word files to change. This page is written by `family/scripts/papers/pilot/side-by-side.ts` from the papers' own words, so change those, not this.", "",
    "- [Hindi](#hindi)", "- [Gujarati](#gujarati)", "",
  ];
  for (const { name, w, back, look } of WAYS) {
    const theirs = lines(w);
    out.push(`## ${name}`, "", `### Look at these first, in ${name}`, "", "We're least sure of these.", "", `| ${name} | What it says | Why we're not sure |`, "|---|---|---|");
    for (const [k, t] of theirs) if (look[k]) out.push(`| ${cell(t)} | ${cell(back[k])} | ${cell(look[k])} |`);
    out.push("");
    for (const [part, title] of PARTS) {
      out.push(`### ${title}, in ${name}`, "", `| English | ${name} | Back in English |`, "|---|---|---|");
      for (const [k, t] of theirs) if (k.startsWith(`${part}.`)) out.push(`| ${cell(english.get(k) ?? "")} | ${cell(t)} | ${cell(back[k] ?? "")} |`);
      out.push("");
    }
  }
  return `${out.join("\n").trimEnd()}\n`;
}

if (process.argv.includes("--made")) console.log(made());
if (process.argv.includes("--write")) { const to = resolve(process.cwd(), "../docs/pilot-translations.md"); writeFileSync(to, sideBySide()); console.log("wrote", to); }
