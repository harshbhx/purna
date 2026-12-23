// The language menu. Purna opens in English for everyone; this is where another language is asked for. Every language is
// written in its own words, and the one the browser prefers comes right after English, so it's easy to spot.
import { Check, Globe } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { mailto } from "@/lib/facts";
import { browserLang, LANGS, type Lang } from "@/lib/lang";
import { cn } from "@/lib/utils";
import { useSite } from "./site";

const inOrder = () => { const mine = browserLang(); return [...LANGS].sort((a, b) => rank(a.code, mine) - rank(b.code, mine)); };
const rank = (l: Lang, mine: Lang | null) => (l === "en" ? 0 : l === mine ? 1 : 2);

/** The list itself: used by the menu, and laid out flat in the phone's menu. */
export function LanguageList({ onPick, className, flat = false }: { onPick?: () => void; className?: string; flat?: boolean }) {
  const { lang, setLang } = useSite();
  const [langs] = useState(inOrder);
  return (
    <ul className={cn("m-0 list-none p-0", flat ? "flex flex-wrap gap-2" : "flex flex-col", className)}>
      {langs.map((l) => (
        <li key={l.code}>
          <button type="button" lang={l.code} aria-current={l.code === lang || undefined} data-lang={l.code}
            onClick={() => { setLang(l.code); onPick?.(); }}
            className={cn("flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-2xl px-4 text-left text-[18px] text-foreground outline-none hover:bg-muted focus-visible:outline-3 focus-visible:outline-ring",
              flat && "w-auto rounded-full border-2 border-input/50 px-5", l.code === lang && "font-semibold", flat && l.code === lang && "border-marigold bg-marigold text-[#2a1140] hover:bg-marigold")}>
            <span>{l.name}</span>
            {!flat && l.code !== "en" && <span lang="en" className="text-[16px] font-normal text-muted-foreground">{l.english}</span>}
            {!flat && l.code === lang && <Check aria-hidden="true" className="ml-auto size-5" />}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** `up`: opens above the button (the foot of the page). `wordy`: says the language's name, not only the globe. */
export function LanguageMenu({ up = false, wordy = false, className }: { up?: boolean; wordy?: boolean; className?: string }) {
  const { t, lang } = useSite();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null), id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("focusin", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const now = LANGS.find((l) => l.code === lang)!;
  return (
    <div ref={box} className={cn("relative", className)}>
      <button ref={button} type="button" aria-expanded={open} aria-controls={id} aria-label={`${wordy ? "" : `${lang.toUpperCase()}, `}${t.lang.button}: ${now.name}`} onClick={() => setOpen((o) => !o)}
        className={cn("inline-flex h-11 cursor-pointer items-center gap-2 rounded-full text-[17px] text-foreground outline-none hover:bg-foreground/8 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring", wordy ? "border-2 border-input/55 px-5" : "px-3")}>
        <Globe aria-hidden="true" className="size-[21px]" />
        <span className={cn(!wordy && "uppercase")}>{wordy ? now.name : lang}</span>
      </button>
      {open && (
        <div id={id} data-menu="language" className={cn("absolute right-0 z-50 w-[300px] rounded-3xl border border-border bg-card p-3 text-foreground shadow-[0_30px_70px_-24px_rgb(23_10_38/0.45)] animate-[fade-in_140ms_ease-out]", up ? "bottom-[calc(100%+10px)]" : "top-[calc(100%+10px)]")}>
          <p className="display m-0 px-4 pt-3 pb-2 text-[20px] font-bold">{t.lang.h}</p>
          <LanguageList onPick={() => { setOpen(false); button.current?.focus(); }} />
          <p className="m-0 mt-2 border-t border-border px-4 pt-4 pb-2 text-[15px] leading-snug text-muted-foreground">{t.lang.note} <a href={mailto("Purna in another language")}>{t.lang.ask}</a></p>
        </div>
      )}
    </div>
  );
}
