// All of them, in the order they're listed on the page: first the ones in English, then each translation.
import { EN, type Papers } from "@/components/pilot/words";
import { GU } from "@/components/pilot/words-gu";
import { HI } from "@/components/pilot/words-hi";
import { card, consent, sheet, volunteers } from "./hand";
import { html, type Paper } from "./paper";
import { plan } from "./the-plan";
import { visit } from "./visit-form";

/** What someone reads, signs or takes home, in one language. */
const held = (w: Papers): Paper[] => [sheet(w), consent(w), card(w), volunteers(w)];
const [s, c, h, v] = held(EN);
export const ALL: Paper[] = [plan, s, c, h, v, visit, ...held(HI), ...held(GU)];
export const pages = () => ALL.map((p) => ({ file: p.file, lang: p.lang ?? "en" as const, title: p.title, html: html(p) }));
