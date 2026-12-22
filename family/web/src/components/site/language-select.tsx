// Every language by its own name, in a plain select: one control that works the same with a mouse, a finger, a keyboard
// or a screen reader.
import { Languages } from "lucide-react";
import { LANGS, type Lang } from "@/lib/lang";
import { cn } from "@/lib/utils";
import { useSite } from "./site";

export function LanguageSelect({ id, className }: { id: string; className?: string }) {
  const { t, lang, setLang } = useSite();
  return (
    <div className={cn("inline-flex h-11 w-fit items-center gap-2 rounded-xl border border-input px-3 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ring", className)}>
      <Languages className="size-[18px] text-muted-foreground" aria-hidden="true" />
      <label htmlFor={id} className="sr-only">{t.footer.language}</label>
      <select id={id} value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="h-full cursor-pointer bg-transparent pr-1 text-[16px] text-foreground outline-none [&>option]:text-black">
        {LANGS.map((l) => <option key={l.code} value={l.code} lang={l.code}>{l.name}</option>)}
      </select>
    </div>
  );
}
