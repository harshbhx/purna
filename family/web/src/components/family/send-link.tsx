// A link to hand to someone: the code to scan when they're in the room, and the ways to send it when they aren't. Nothing is
// sent by Purna: WhatsApp, the mail app or the phone's own share menu does that, with the words already written.
import { Check, Copy, Mail, MessageCircle, Share } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Qr } from "./qr";

export function useCopy(): [copied: boolean, copy: (text: string) => Promise<void>] {
  const t = useT(), [copied, setCopied] = useState(false), timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [copied, async (text) => {
    try { await navigator.clipboard.writeText(text); } catch { window.prompt(t.copyThis, text); return; }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2400);
  }];
}

export function SendLink({ id, url, line, subject, copyWord, qrWord, onSent, className }: {
  id: string; url: string; /** What the message says before the link. */ line: string; subject: string; copyWord: string; qrWord: string; onSent?: () => void; className?: string;
}) {
  const t = useT().therapist, words = useT(), [copied, copy] = useCopy(), message = `${line}\n${url}`;
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const send = "min-h-[54px] max-sm:flex-1 max-sm:px-3";
  return (
    <div id={id} className={cn("grid items-center gap-6 sm:grid-cols-[minmax(0,232px)_minmax(0,1fr)] sm:gap-8", className)}>
      <Qr text={url} label={qrWord} className="mx-auto max-w-[264px]" />
      <div className="flex min-w-0 flex-col gap-4">
        <p className="linkbox m-0 rounded-2xl border-2 border-dashed border-input/70 px-4 py-3 font-mono text-[17px] leading-[1.4] break-all">{url}</p>
        <div className="flex flex-wrap gap-3">
          <Button size="lg" className={cn(send, "max-sm:basis-full")} onClick={() => { onSent?.(); void copy(url); }}>{copied ? <Check /> : <Copy />}<span aria-live="polite">{copied ? words.copied : copyWord}</span></Button>
          <Button size="lg" variant="outline" asChild className={send}><a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" onClick={onSent}><MessageCircle />{t.whatsapp}</a></Button>
          <Button size="lg" variant="outline" asChild className={send}><a href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`} onClick={onSent}><Mail />{t.email}</a></Button>
          {canShare && <Button size="lg" variant="outline" className={cn(send, "max-sm:basis-full")} onClick={() => { onSent?.(); navigator.share({ title: subject, text: line, url }).catch(() => { /* they closed the menu */ }); }}><Share />{t.more}</Button>}
        </div>
      </div>
    </div>
  );
}
