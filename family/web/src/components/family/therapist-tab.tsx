// The therapist: a link for them, what they've written back, and good questions to take to the next visit.
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Mark } from "@/components/brand/flower";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import type { Share } from "@/lib/types";
import { useApp } from "./app";
import { Block, BlockH, Small } from "./block";
import { TabTitle } from "./frame";
import { Fit } from "./pictures";
import { SendLink, useCopy } from "./send-link";

export function TherapistTab() {
  const t = useT().therapist;
  return (
    <>
      <TabTitle className="[&_h1]:max-w-[12ch]">{t.h}</TabTitle>
      <div className="grid gap-3 lg:grid-cols-12 lg:gap-4">
        <LinkBlock />
        <Notes />
        <Questions />
      </div>
    </>
  );
}

const linkOf = (token: string) => `${location.origin}/doctor#t=${token}`;

function LinkBlock() {
  const words = useT(), t = words.therapist, lang = useLang(), { me, demo, familyKey, shares, setShares, here, keep } = useApp();
  const [open, setOpen] = useState<string | null>(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ kind: "success" | "danger"; text: string } | null>(null);
  const links = here.links ?? {}, until = (s: Share) => fmtDate(s.expiresAt, { weekday: "long", day: "numeric", month: "long" }, lang);
  // The one being shown: the one just made or asked for, else the newest this device knows the link of.
  const shown = shares.find((s) => s.id === open && links[s.id]) ?? shares.find((s) => links[s.id]);

  async function make() {
    setBusy(true);
    try {
      const r = await api<{ id: string; token: string; expiresAt: string }>("/me/shares", { method: "POST", body: { days: 7 }, auth: familyKey });
      keep({ links: { ...links, [r.id]: r.token } });
      setShares((s) => [{ id: r.id, expiresAt: r.expiresAt, createdAt: new Date().toISOString() }, ...s]);
      setOpen(r.id);
      setMsg(null);
    } catch (e) { setMsg({ kind: "danger", text: (e as Error).message }); } finally { setBusy(false); }
  }
  async function stop(id: string) {
    try {
      await api(`/me/shares/${id}`, { method: "DELETE", auth: familyKey });
      setShares((s) => s.filter((x) => x.id !== id));
      const { [id]: _, ...rest } = links;
      keep({ links: rest });
      setMsg({ kind: "success", text: t.stopped });
    } catch (e) { setMsg({ kind: "danger", text: (e as Error).message }); }
  }
  return (
    <Block on="night" id="link" className="gap-6 lg:col-span-7">
      {shown ? (
        <>
          <div>
            <BlockH id="link">{t.ready}</BlockH>
            <Small className="mt-2.5 max-w-[54ch] text-[18px]">{t.readyB(until(shown))}</Small>
          </div>
          <SendLink id="share-new" url={linkOf(links[shown.id])} line={t.line(me.patient.name, until(shown))} subject={t.subject(me.patient.name)} copyWord={t.copy} qrWord={t.qr} />
        </>
      ) : (
        <div className="grid items-center gap-x-10 gap-y-7 sm:grid-cols-[1fr_170px]">
          <div className="flex flex-col items-start gap-5">
            <BlockH id="link" className="text-[clamp(28px,2.9vw,38px)] leading-[1.08]">{t.b}</BlockH>
            {demo ? (
              <><Small className="max-w-[46ch] text-[18px]">{t.exampleB}</Small><Button asChild size="xl"><a href="/doctor#demo">{t.exampleSee}</a></Button></>
            ) : (
              <><Button size="xl" disabled={busy} onClick={() => void make()}>{busy ? t.making : t.make}</Button><Small className="text-[18px]">{t.works}</Small></>
            )}
          </div>
          <Mark tone="night" className="size-[170px] opacity-90 max-sm:hidden" />
        </div>
      )}
      {shares.length > 0 && (
        <div id="share-list" className="border-t-2 border-border pt-5">
          <h3 className="m-0 font-sans text-[18px] font-semibold tracking-normal">{t.linksH}</h3>
          <ul className="m-0 mt-1 list-none p-0">
            {shares.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border py-2.5 text-[17px] last:border-b-0">
                <span className="mr-auto min-w-0">{t.until(fmtDate(s.expiresAt, { weekday: "short", day: "numeric", month: "short" }, lang))}{!links[s.id] && <span className="block text-night-muted">{t.elsewhere}</span>}</span>
                {links[s.id] && s !== shown && <Button variant="ghost" className="h-12" onClick={() => setOpen(s.id)}>{t.show}</Button>}
                <Button variant="night" className="h-12" onClick={() => void stop(s.id)}>{t.stop}</Button>
              </li>
            ))}
          </ul>
          {shown && <Button variant="link" className="mt-2 h-12 px-0" disabled={busy} onClick={() => void make()}>{busy ? t.making : t.another}</Button>}
        </div>
      )}
      <div id="share-msg" className="empty:hidden">{msg && <Alert variant={msg.kind}>{msg.text}</Alert>}</div>
    </Block>
  );
}

/** What the therapist wrote, newest first, each as something said. */
function Notes() {
  const t = useT().therapist, lang = useLang(), { me } = useApp();
  return (
    <Block on="petal" id="notes" className="gap-5 lg:col-span-5">
      <BlockH id="notes">{t.notesH}</BlockH>
      {me.notes.length ? (
        <ol className="m-0 flex list-none flex-col gap-5 p-0">
          {me.notes.map((n) => (
            <li key={n.id} className="note flex flex-col items-start gap-2">
              <p className="m-0 max-w-full rounded-[24px] rounded-bl-md bg-card px-5 py-4 text-[18px] leading-[1.5] whitespace-pre-wrap [overflow-wrap:anywhere]">{n.text}</p>
              <span className="pl-1 text-[17px] text-muted-foreground">{fmtDate(n.createdAt, { weekday: "long", day: "numeric", month: "long" }, lang)}</span>
            </li>
          ))}
        </ol>
      ) : <Small className="max-w-[40ch] text-[18px]">{t.notesNone}</Small>}
      {me.notes.length < 3 && <Fit name="mug" h={128} className="mt-auto mr-6 ml-auto max-lg:hidden" />}
    </Block>
  );
}

function Questions() {
  const words = useT(), t = words.therapist, { here, keep } = useApp(), [copied, copy] = useCopy();
  const ticked = here.ask ?? [], picked = ticked.length ? ticked : t.ask.map((_, i) => i);
  const turn = (i: number) => keep({ ask: ticked.indexOf(i) >= 0 ? ticked.filter((x) => x !== i) : [...ticked, i].sort() });
  return (
    <Block id="ask" className="gap-5 lg:col-span-12">
      <div className="grid gap-x-14 gap-y-5 lg:grid-cols-[1fr_1.7fr] lg:grid-rows-[auto_1fr]">
        <div>
          <BlockH id="ask">{t.askH}</BlockH>
          <Small className="mt-2.5 text-[18px]">{t.askB}</Small>
        </div>
        <ul className="m-0 flex list-none flex-col p-0 lg:row-span-2">
          {t.ask.map((q, i) => (
            <li key={i} className="border-b-2 border-border last:border-b-0">
              <label className="flex min-h-[62px] cursor-pointer items-center gap-4 rounded-xl py-3 text-[19px] leading-snug has-focus-visible:outline-3 has-focus-visible:outline-ring">
                <input type="checkbox" checked={ticked.indexOf(i) >= 0} onChange={() => turn(i)} className="peer sr-only" />
                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-input bg-card text-transparent peer-checked:border-marigold peer-checked:bg-marigold peer-checked:text-[#2a1140]"><Check strokeWidth={3.2} className="size-[18px]" /></span>
                {q}
              </label>
            </li>
          ))}
        </ul>
        <Button size="lg" variant="outline" className="self-start justify-self-start" onClick={() => void copy(picked.map((i) => t.ask[i]).join("\n"))}>
          {copied ? <Check /> : <Copy />}<span aria-live="polite">{copied ? words.copied : t.askCopy(ticked.length)}</span>
        </Button>
      </div>
    </Block>
  );
}
