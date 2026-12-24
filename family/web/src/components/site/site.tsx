// The language and words every public page shares, and the frame around them: header, main, footer.
import { createContext, startTransition, StrictMode, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { picturesAhead, whenQuiet } from "@/lib/ahead";
import { onSafari } from "@/lib/home-app";
import { getLang, keepLinkLang, saveLang, type Lang } from "@/lib/lang";
import { en, loadText, type SiteText } from "@/lib/site-text";
import { SiteFooter } from "./footer";
import { SiteHeader, type NavId } from "./header";
import { TellEveryone } from "./tell-everyone";
import { Safe } from "./safe";

interface Site { t: SiteText; lang: Lang; setLang: (l: Lang) => void }
const Ctx = createContext<Site>({ t: en, lang: "en", setLang: () => {} });
export const useSite = () => useContext(Ctx);

/** `learn`: fetches the words of a page that isn't a public one, before it changes its language (lib/words/learn.ts). */
type Learn = (l: Lang) => Promise<void>;
export function SiteProvider({ first, learn, children }: { first?: { lang: Lang; text: SiteText }; learn?: Learn; children: ReactNode }) {
  const [now, setNow] = useState(first ?? { lang: "en" as Lang, text: en });
  useEffect(() => { if (!first && getLang() !== "en") void loadText(getLang(), learn).then(setNow); }, [first, learn]);
  useEffect(() => { document.documentElement.lang = now.lang; }, [now.lang]);
  const value = useMemo<Site>(() => ({ t: now.text, lang: now.lang, setLang: (l) => { saveLang(l); void loadText(l, learn).then(setNow); } }), [now, learn]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Puts a page on screen in the visitor's language. A page drawn ahead of time (src/prerender.tsx) is taken over where it
 *  stands. Anything else renders as a transition, so React works in small slices and a long page never blocks a slow phone; so
 *  does a round, whose first screen is only a picture until then (data-early). */
export function mountSite(page: ReactNode, learn?: Learn): void {
  keepLinkLang();
  if (onSafari()) whenQuiet(() => { void import("@/lib/point-home").then((m) => m.pointHome(), () => { /* the usual manifest */ }); });
  const root = document.getElementById("root")!, lang = getLang();
  const tree = (first?: { lang: Lang; text: SiteText }) => <StrictMode><SiteProvider first={first} learn={learn}><Safe>{page}</Safe></SiteProvider></StrictMode>;
  if (lang === "en" && root.hasChildNodes() && !root.querySelector("[data-early]")) { startTransition(() => { hydrateRoot(root, tree()); }); return; }
  void loadText(lang, learn).then((first) => {
    startTransition(() => createRoot(root).render(tree(first)));
    document.documentElement.removeAttribute("data-wait");           // set by public/theme.js when the drawn page isn't in their language
  });
}

/** Some pages are drawn after they load, so by the time a section exists the browser has stopped looking for the "#section"
 *  in the address. This goes there: once the page is up, and again if the right letters arrive and move things. */
function useSection() {
  useEffect(() => {
    const id = location.hash.slice(1), go = () => document.getElementById(id)?.scrollIntoView?.({ behavior: "instant" });
    if (!id) return;
    let mine = true;
    const theirs = () => { mine = false; };                     // the visitor has started moving: leave the page alone
    const moves = ["wheel", "touchstart", "keydown"];
    moves.forEach((m) => window.addEventListener(m, theirs, { once: true, passive: true }));
    go();
    void document.fonts?.ready.then(() => { if (mine) go(); });
    return () => { mine = false; moves.forEach((m) => window.removeEventListener(m, theirs)); };
  }, []);
}

/** `plain`: no closing invitation. `english`: a page for professionals, written in English only. `film`: the page opens with
 *  the film, and the header lies on top of it. */
export function SiteFrame({ at, plain = false, english = false, film = false, children }: { at?: NavId; plain?: boolean; english?: boolean; film?: boolean; children: ReactNode }) {
  const { t, lang } = useSite();
  useSection();
  // The film sees to this itself, once it has everything it needs (home/story.tsx).
  useEffect(() => { if (film) return; let stop = () => {}; const off = whenQuiet(() => { stop = picturesAhead(); }); return () => { off(); stop(); }; }, [film]);
  return (
    <div lang={lang}>
      <a href="#main" className="sr-only z-[60] rounded-full bg-primary px-6 py-3.5 font-semibold text-primary-foreground no-underline focus:not-sr-only focus:fixed focus:top-4 focus:left-4">{t.nav.skip}</a>
      <TellEveryone lang={english ? "en" : undefined} />
      <SiteHeader at={at} film={film} />
      <main id="main" tabIndex={-1} lang={english ? "en" : undefined} className="outline-none">{children}</main>
      <SiteFooter plain={plain} />
    </div>
  );
}
