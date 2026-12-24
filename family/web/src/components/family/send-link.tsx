// A link to hand to someone: the code to scan when they're in the room, and the ways to send it when they aren't. Nothing is
// sent by Purna: the device's own share menu, WhatsApp or the mail app does that, with the words already written.
//
// There's a key in the link, so it never goes into an address on the web that isn't ours. A chat's own website takes a
// message as part of its address, and with it the key would reach its maker's server before anybody has sent anything. The
// ways here ask no server: a menu or an app on the device, or the clipboard. web-test/key-stays.test.tsx holds them to that.
import { Check, Copy, Mail, MessageCircle, Share } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Qr } from "./qr";

/** `copy` says whether it's on the clipboard now. If the browser won't, the text stands there to be copied by hand. */
export function useCopy(): [copied: boolean, copy: (text: string) => Promise<boolean>] {
  const t = useT(), [copied, setCopied] = useState(false), timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [copied, async (text) => {
    try { await navigator.clipboard.writeText(text); } catch { window.prompt(t.copyThis, text); return false; }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2400);
    return true;
  }];
}

/** How a message gets into WhatsApp from here: by the device's share menu; on a phone that has none, by the app itself; and on
 *  a computer that has none, by hand. */
type Way = "share" | "app" | "paste";
const wayToChat = (): Way => (typeof navigator !== "undefined" && typeof navigator.share === "function" ? "share" : typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches ? "app" : "paste");

export function SendLink({ id, url, line, subject, copyWord, qrWord, onSent, className }: {
  id: string; url: string; /** What the message says before the link. */ line: string; subject: string; copyWord: string; qrWord: string; onSent?: () => void; className?: string;
}) {
  const t = useT().therapist, words = useT(), [copied, copy] = useCopy(), [, copyMessage] = useCopy(), message = `${line}\n${url}`;
  const [way] = useState(wayToChat), [pasted, setPasted] = useState(false);
  const send = "min-h-[54px] max-sm:flex-1 max-sm:px-3";
  return (
    <div id={id} className={cn("grid items-center gap-6 sm:grid-cols-[minmax(0,232px)_minmax(0,1fr)] sm:gap-8", className)}>
      <Qr text={url} label={qrWord} className="mx-auto max-w-[264px]" />
      <div className="flex min-w-0 flex-col gap-4">
        <p className="linkbox m-0 rounded-2xl border-2 border-dashed border-input/70 px-4 py-3 font-mono text-[17px] leading-[1.4] break-all">{url}</p>
        <div className="flex flex-wrap gap-3">
          <Button size="lg" className={cn(send, "max-sm:basis-full")} onClick={() => { onSent?.(); void copy(url); }}>{copied ? <Check /> : <Copy />}<span aria-live="polite">{copied ? words.copied : copyWord}</span></Button>
          {way === "share" && <Button size="lg" variant="outline" className={cn(send, "max-sm:basis-full")} onClick={() => { onSent?.(); navigator.share({ title: subject, text: line, url }).catch(() => { /* they closed the menu */ }); }}><Share />{t.more}</Button>}
          {way === "app" && <Button size="lg" variant="outline" asChild className={send}><a href={`whatsapp://send?text=${encodeURIComponent(message)}`} onClick={onSent}><MessageCircle />{t.whatsapp}</a></Button>}
          {way === "paste" && <Button size="lg" variant="outline" className={send} onClick={() => { onSent?.(); void copyMessage(message).then(setPasted); }}><MessageCircle />{t.whatsapp}</Button>}
          <Button size="lg" variant="outline" asChild className={send}><a href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`} onClick={onSent}><Mail />{t.email}</a></Button>
        </div>
        {way === "paste" && <p role="status" className="m-0 text-[17px] leading-snug font-semibold empty:hidden">{pasted ? t.paste : ""}</p>}
      </div>
    </div>
  );
}
