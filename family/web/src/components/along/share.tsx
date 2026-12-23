// On the page that plays: the button that lets somebody watch along, the card with the letters for them, and the sign that
// says somebody does. The letters are the main thing: whoever wears a headset can only read them out.
import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { Qr } from "@/components/family/qr";
import { useCopy } from "@/components/family/send-link";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { spaced } from "@/lib/along";
import type { Own } from "@/lib/along-own";
import { ALONG } from "@/lib/along-text";
import type { Lang } from "@/lib/lang";
import { cn } from "@/lib/utils";

/** `open`: the card is up. The page holds that, because its Back button closes it. */
export function ShareAlong({ own, lang, open, onOpen, className }: { own: Own; lang: Lang; open: boolean; onOpen: (open: boolean) => void; className?: string }) {
  const t = ALONG[lang], on = own.sharing === "on", link = `${location.origin}/along#${own.room}`, [copied, copy] = useCopy();
  return (
    <>
      <button id="along-open" type="button" onClick={() => { onOpen(true); void own.open(); }}
        className={cn("flex min-h-11 w-fit max-w-full cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent p-0 text-left text-[18px] font-semibold text-inherit outline-none hover:underline hover:underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ring", className)}>
        <Eye className="size-6 shrink-0" aria-hidden="true" />
        {on ? <span><span className="mr-2.5 tracking-[.08em] tabular-nums">{spaced(own.room)}</span><span className="font-normal">{t.watching(own.watching)}</span></span> : t.open}
      </button>
      <Dialog open={open} onOpenChange={onOpen}>
        <DialogContent id="along-card" lang={lang} className="gap-0 p-6 sm:p-8">
          <DialogTitle className="pr-12 text-[clamp(28px,4vw,34px)]">{t.h}</DialogTitle>
          <DialogDescription className="mt-2 text-[18px]">{on || own.sharing === "making" ? t.lede(location.host) : own.sharing === "over" ? t.over : t.failed}</DialogDescription>
          {on ? (
            <>
              <p className="display m-0 mt-5 rounded-2xl bg-muted py-4 text-center text-[clamp(44px,12.5vw,66px)] leading-none tracking-[.1em] whitespace-nowrap tabular-nums">
                <span className="sr-only">{t.letters([...own.room].join(" "))}</span>
                <span id="along-letters" aria-hidden="true" className="mr-[-.1em]">{spaced(own.room)}</span>
              </p>
              <div className="mt-5 grid grid-cols-[112px_minmax(0,1fr)] items-center gap-5 sm:grid-cols-[136px_minmax(0,1fr)] sm:gap-7">
                <Qr text={link} label={t.scan} className="rounded-2xl" />
                <div>
                  <p className="m-0 text-[17px] text-muted-foreground">{t.scan}</p>
                  <Button size="lg" variant="outline" className="mt-3 max-w-full whitespace-normal" onClick={() => void copy(link)}>{copied ? <Check /> : <Copy />}<span aria-live="polite">{copied ? t.copied : t.copy}</span></Button>
                </div>
              </div>
              <p className="m-0 mt-6 flex items-center gap-2.5 text-[18px] font-semibold" role="status"><Eye className="size-5 shrink-0" aria-hidden="true" />{t.watching(own.watching)}</p>
              <p className="m-0 mt-1.5 text-[16px] leading-normal text-muted-foreground">{t.plain}</p>
              <Button id="along-stop" size="lg" variant="ghost" className="mt-4 -ml-3 w-fit" onClick={() => { own.close(); onOpen(false); }}><EyeOff />{t.stop}</Button>
            </>
          ) : own.sharing === "making" ? <p className="m-0 mt-6 text-[18px]" role="status">{t.making}</p>
            : <Button id="along-again" size="lg" className="mt-6 w-fit" onClick={() => void own.open()}>{own.sharing === "over" ? t.open : t.retry}</Button>}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** In view for as long as somebody watches a round: nobody is ever watched without a sign of it. */
export function WatchedSign({ own, lang, className }: { own: Own; lang: Lang; className?: string }) {
  if (!own.watching) return null;
  return <p id="along-sign" role="status" className={cn("m-0 flex w-fit items-center gap-2 rounded-full bg-[rgb(23_10_38/0.72)] px-3.5 py-1.5 text-[16px] text-white", className)}><Eye className="size-5" aria-hidden="true" />{ALONG[lang].sign(own.watching)}</p>;
}
