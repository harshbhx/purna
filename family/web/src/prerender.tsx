// The public pages as HTML, drawn at build time by the components the browser uses (scripts/site.ts puts them in the files,
// and scripts/guides.ts those of the guides and the help pages). In English, the language everyone starts in; the browser
// takes over from there (components/site/site.tsx, mountSite).
import { StrictMode, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { Late } from "@/components/site/late";
import { Safe } from "@/components/site/safe";
import { SiteProvider } from "@/components/site/site";
import { GLOSSARY } from "@/data/glossary";
import type { Page } from "@/lib/reading";
import { gu } from "@/lib/site-text/gu";
import { hi } from "@/lib/site-text/hi";
import { About } from "@/pages/About";
import { Along } from "@/pages/Along";
import { Brand } from "@/pages/Brand";
import { Devices } from "@/pages/Devices";
import { DocPage, Docs } from "@/pages/Docs";
import { Families } from "@/pages/Families";
import { Guide } from "@/pages/Guide";
import { Guides } from "@/pages/Guides";
import { Home } from "@/pages/Home";
import { NotFound } from "@/pages/NotFound";
import { Offline } from "@/pages/Offline";
import { Paper } from "@/pages/Paper";
import { Look } from "@/pages/Look";
import { Partners } from "@/pages/Partners";
import { Pilot } from "@/pages/Pilot";
import { Play } from "@/pages/Play";
import { Results } from "@/pages/Results";
import { Science } from "@/pages/Science";
import { Testers } from "@/pages/Testers";
import { Therapists } from "@/pages/Therapists";
import { Trust } from "@/pages/Trust";
import { Updates } from "@/pages/Updates";
import { EveryWord } from "@/pages/Words";

const PAGES: Record<string, ReactNode> = {
  "index.html": <Home />, "for-families.html": <Families />, "for-therapists.html": <Therapists />, "science.html": <Science />, "devices.html": <Devices />,
  "about.html": <About />, "updates.html": <Updates />, "brand.html": <Brand />, "404.html": <NotFound />, "offline.html": <Offline />,
  "results.html": <Results />, "pilot.html": <Pilot />, "trust.html": <Trust />, "partners.html": <Partners />, "paper.html": <Paper />, "testers.html": <Testers />, "look.html": <Look />, "along.html": <Along />, "words.html": <EveryWord />,
  "guides.html": <Guides />, "docs.html": <Docs />,
};
const html = (page: ReactNode) => renderToString(<StrictMode><SiteProvider><Safe>{page}</Safe></SiteProvider></StrictMode>);
export const draw = (file: string): string | null => (PAGES[file] ? html(PAGES[file]) : null);
/** A round's first screen, as somebody sees it who has never been here. While it's drawn it asks for the size of the window, for its
 *  own address and whether this device can draw a table: a phone's answers are to be had, and only for as long as that takes. */
export function drawRound(): string {
  const document = { hidden: false, createElement: () => ({ getContext: () => ({}) }) };
  const g = globalThis as Record<string, unknown>, lent = Object.entries({ window: { innerWidth: 360, innerHeight: 640 }, document, location: { origin: "", search: "", hash: "", pathname: "/play" } }).filter(([k]) => !(k in g));
  Object.assign(g, Object.fromEntries(lent));
  try { return html(<Play />); } finally { for (const [k] of lent) delete g[k]; }
}
/** What a page without words of its own shows when its scripts don't come. */
export const drawLate = (): string => renderToString(<Late />);

const READING = import.meta.glob<Page>("./content/*/*.md", { query: "?page", import: "default", eager: true });
/** A guide or a help page, by its address: /guides/what-is-spatial-neglect. */
export function drawReading(path: string): string {
  const page = READING[`./content${path}.md`];
  return html(page.shelf === "guides" ? <Guide page={page} /> : <DocPage page={page} glossary={page.id === "glossary" ? GLOSSARY : undefined} />);
}
/** A page families read, in a language that has its own address (scripts/languages.ts). */
export const drawIn = (file: string, lang: "hi" | "gu"): string =>
  renderToString(<StrictMode><SiteProvider first={{ lang, text: { hi, gu }[lang] }}><Safe>{PAGES[file]}</Safe></SiteProvider></StrictMode>);
