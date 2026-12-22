// The language and words every public page shares, and the frame around them: header, main, footer.
import { createContext, startTransition, StrictMode, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { getLang, saveLang, type Lang } from "@/lib/lang";
import { en, loadText, type SiteText } from "@/lib/site-text";
import { cn } from "@/lib/utils";
import { SiteFooter } from "./footer";
import { SiteHeader, type NavId } from "./header";

interface Site { t: SiteText; lang: Lang; setLang: (l: Lang) => void }
const Ctx = createContext<Site>({ t: en, lang: "en", setLang: () => {} });
export const useSite = () => useContext(Ctx);

export function SiteProvider({ first, children }: { first?: { lang: Lang; text: SiteText }; children: ReactNode }) {
  const [now, setNow] = useState(first ?? { lang: "en" as Lang, text: en });
  useEffect(() => { if (!first && getLang() !== "en") void loadText(getLang()).then(setNow); }, [first]);
  useEffect(() => { document.documentElement.lang = now.lang; }, [now.lang]);
  const value = useMemo<Site>(() => ({ t: now.text, lang: now.lang, setLang: (l) => { saveLang(l); void loadText(l).then(setNow); } }), [now]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Puts a page on screen in the visitor's language. It renders as a transition, so React works in small slices and a
 *  long page never blocks a slow phone. */
export function mountSite(page: ReactNode): void {
  void loadText(getLang()).then((first) => {
    const root = createRoot(document.getElementById("root")!);
    startTransition(() => root.render(<StrictMode><SiteProvider first={first}>{page}</SiteProvider></StrictMode>));
  });
}

/** Pages are drawn after they load, so by the time a section exists the browser has stopped looking for the "#section" in
 *  the address. This goes there: once the page is up, and again if the right letters arrive and move things. */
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

/** `over`: the page starts under the header, with a dark picture (the home page). `plain`: no closing picture. */
export function SiteFrame({ at, over = false, plain = false, children }: { at?: NavId; over?: boolean; plain?: boolean; children: ReactNode }) {
  const { t, lang } = useSite();
  useSection();
  return (
    <div lang={lang}>
      <a href="#main" className="sr-only z-[60] rounded-xl bg-card px-4 py-3 font-semibold text-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">{t.nav.skip}</a>
      <SiteHeader at={at} over={over} />
      <main id="main" tabIndex={-1} className={cn("outline-none", over && "-mt-[69px] md:-mt-[77px]")}>{children}</main>
      <SiteFooter plain={plain} />
    </div>
  );
}
