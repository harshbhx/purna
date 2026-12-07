// Language for the public pages (landing, /play, /install), shared with the family dashboard (one saved choice).
// A visitor whose browser asks for a language other than English is greeted once by a small chooser, written in
// each language, so nobody has to read English to find their own. Everyone has the Languages button in the header.
import { Languages } from "lucide-react";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { browserLang, chosenLang, getLang, LANGS, saveLang, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** The page's language and a setter that also remembers it. */
export function useSiteLang(): [Lang, (l: Lang) => void] {
  const [lang, setLang] = useState<Lang>(getLang);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return [lang, (l: Lang) => { saveLang(l); setLang(l); }];
}

// The chooser's title and line, in the visitor's own language where Purna has it.
const ASK: Record<Lang, { title: string; line: string }> = {
  en: { title: "Choose your language", line: "Purna's pages are in five languages. You can change this at any time with the Languages button at the top." },
  es: { title: "Elige tu idioma", line: "Las páginas de Purna están en cinco idiomas. Puedes cambiarlo cuando quieras con el botón Idiomas de arriba." },
  fr: { title: "Choisissez votre langue", line: "Les pages de Purna existent en cinq langues. Vous pouvez changer à tout moment avec le bouton Langues en haut." },
  pt: { title: "Escolha o seu idioma", line: "As páginas do Purna estão em cinco idiomas. Você pode mudar quando quiser no botão Idiomas, lá em cima." },
  hi: { title: "अपनी भाषा चुनें", line: "पूर्ण के पेज पाँच भाषाओं में हैं। ऊपर दिए भाषा बटन से आप इसे कभी भी बदल सकते हैं।" },
};
const BUTTON: Record<Lang, string> = { en: "Languages", es: "Idiomas", fr: "Langues", pt: "Idiomas", hi: "भाषा" };

function Choices({ lang, onPick }: { lang: Lang; onPick: (l: Lang) => void }) {
  return (
    <ul role="list" className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
      {LANGS.map((l) => (
        <li key={l.code}>
          <button
            type="button"
            lang={l.code}
            aria-current={l.code === lang ? "true" : undefined}
            onClick={() => onPick(l.code)}
            className={cn(
              "flex w-full cursor-pointer items-center justify-between rounded-xl border px-4 py-3 text-left text-[17px] transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              l.code === lang ? "border-[var(--lamp,#e8a33d)] bg-[color-mix(in_oklch,var(--glow)_30%,transparent)] font-semibold" : "border-border bg-card hover:bg-muted",
            )}
          >
            {l.name}
            {l.code === lang && <span aria-hidden="true">✓</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The header button, and the one-time welcome for browsers that ask for another language. */
/** `welcome`: this instance greets other-language browsers (only one per page should). */
export function LanguageButton({ lang, onChange, compact = false, welcome = true, labelClass }: { lang: Lang; onChange: (l: Lang) => void; compact?: boolean; welcome?: boolean; labelClass?: string }) {
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState<Lang>(lang);
  useEffect(() => {
    if (!welcome || chosenLang()) return;
    const b = browserLang();
    if (b === null) return;                              // an English browser: no popup, the button is there
    setAsk(b === "other" ? "en" : b);
    setOpen(true);
  }, [welcome]);
  const pick = (l: Lang) => { onChange(l); setOpen(false); };
  const t = ASK[open ? ask : lang];
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !chosenLang()) onChange(lang); setOpen(o); }}>
      <button
        type="button"
        onClick={() => { setAsk(lang); setOpen(true); }}
        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[14px] text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        aria-haspopup="dialog"
      >
        <Languages className="size-4" aria-hidden="true" />
        <span className={compact ? "sr-only" : labelClass}>{BUTTON[lang]}</span>
      </button>
      <DialogContent lang={open ? ask : lang}>
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
          <DialogDescription>{t.line}</DialogDescription>
        </DialogHeader>
        <Choices lang={open && !chosenLang() ? ask : lang} onPick={pick} />
      </DialogContent>
    </Dialog>
  );
}
