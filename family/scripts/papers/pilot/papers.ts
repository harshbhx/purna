// All of them, in the order they're listed on the page: first the ones in English, then each translation.
import { SHELVES } from "@/components/pilot/plan";
import { EN, type Papers } from "@/components/pilot/words";
import { GU } from "@/components/pilot/words-gu";
import { HI } from "@/components/pilot/words-hi";
import { committee } from "./committee-form";
import { harm, list, person } from "./folder";
import { card, consent, last, sheet, volunteers } from "./hand";
import { dissertation, doctor } from "./one-pagers";
import { html, type Paper } from "./paper";
import { plan } from "./the-plan";
import { visit } from "./visit-form";

/** What someone reads, signs or takes home, in one language. */
const held = (w: Papers): Paper[] => [sheet(w), consent(w), card(w), last(w), volunteers(w)];
const made = [doctor, dissertation, plan, committee, ...held(EN), person, visit, harm, list];
export const ALL: Paper[] = [...SHELVES.flatMap((s) => s.list.map((p) => made.find((x) => x.file === p.file)!)), ...held(HI), ...held(GU)];
export const pages = () => ALL.map((p) => ({ file: p.file, lang: p.lang ?? "en" as const, title: p.title, html: html(p) }));
