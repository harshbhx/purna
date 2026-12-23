// All five, in the order they're listed on the page.
import { card, consent, sheet } from "./hand";
import { html, type Paper } from "./paper";
import { plan } from "./the-plan";
import { visit } from "./visit-form";

export const ALL: Paper[] = [plan, sheet, consent, card, visit];
export const pages = () => ALL.map((p) => ({ file: p.file, title: p.title, html: html(p) }));
