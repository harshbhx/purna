// The therapist: a link for them that works for as long as the family says, what they've written back, and good questions
// to take to the next visit.
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Mark } from "@/components/brand/flower";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import { handOn } from "@/lib/hand-on";
import { useLang, useT } from "@/lib/i18n";
import type { Share } from "@/lib/types";
import { useApp } from "./app";
import { Block, BlockH, Small } from "./block";
import { TabTitle } from "./frame";
import { Fit } from "./pictures";
import { SendLink, useCopy } from "./send-link";

export function TherapistTab() {
  const t = useT().therapist, { own } = useApp();
  return (
    <>
      <TabTitle className="[&_h1]:max-w-[12ch]">{t.h}</TabTitle>
      <div className="grid gap-3 lg:grid-cols-12 lg:gap-4">
        {own ? <HereBlock /> : <LinkBlock />}
        <Notes />
        <Questions />
      </div>
    </>
  );
}

/** A page that's only on this device has no link to send: the therapist reads it here. */
function HereBlock() {
  const t = useT().own;
  return (
    <Block on="night" id="link" className="justify-center gap-6 lg:col-span-7">
      <div className="grid items-center gap-x-10 gap-y-7 sm:grid-cols-[1fr_170px]">
        <div className="flex flex-col items-start gap-5">
          <BlockH id="link" className="text-[clamp(28px,2.9vw,38px)] leading-[1.08]">{t.therapistH}</BlockH>
          <Small className="max-w-[46ch] text-[18px]">{t.therapistB}</Small>
          <Button asChild size="xl"><a href="/doctor#here">{t.therapist}</a></Button>
        </div>
        <Mark tone="night" className="size-[170px] opacity-90 max-sm:hidden" />
      </div>
    </Block>
  );
}

const linkOf = (token: string) => `${location.origin}/doctor#t=${token}`;
/** How long a link can work: a week, a month or three. The server takes no more than three months from now. */
const SPANS = [7, 30, 90] as const, MONTH = 30, MOST = 90;
type Span = (typeof SPANS)[number];
const daysLeft = (s: Share, now = Date.now()) => Math.max(0, Math.ceil((Date.parse(s.expiresAt) - now) / 86_400_000));

function LinkBlock() {
  const words = useT(), t = words.therapist, lang = useLang(), { me, demo, familyKey, shares, setShares, ended, setEnded, here, keep } = useApp();
  const [open, setOpen] = useState<string | null>(null), [span, setSpan] = useState<Span>(7), [another, setAnother] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ kind: "success" | "danger"; text: string } | null>(null);
  const links = here.links ?? {}, until = (s: Pick<Share, "expiresAt">) => fmtDate(s.expiresAt, { weekday: "long", day: "numeric", month: "long" }, lang);
  const short = (s: Share) => fmtDate(s.expiresAt, { weekday: "short", day: "numeric", month: "short" }, lang);
  // What was pressed goes away once a link is there, or once somebody asks for another: the focus goes on to what's new.
  useEffect(() => { if (open) document.getElementById("link-h")?.focus(); }, [open]);
  useEffect(() => { if (another) document.querySelector<HTMLInputElement>("#link input:checked")?.focus(); }, [another]);
  // A link that's stopped goes with its button: what came of it is what's read next.
  useEffect(() => { if (msg) handOn("share-msg"); }, [msg]);
  // The one being shown: the one just made or asked for, else the newest this device knows the link of.
  const shown = shares.find((s) => s.id === open && links[s.id]) ?? shares.find((s) => links[s.id]);

  async function make() {
    setBusy(true);
    try {
      const r = await api<{ id: string; token: string; expiresAt: string }>("/me/shares", { method: "POST", body: { days: span }, auth: familyKey });
      keep({ links: { ...links, [r.id]: r.token } });
      setShares((s) => [{ id: r.id, expiresAt: r.expiresAt, createdAt: new Date().toISOString() }, ...s]);
      setOpen(r.id);
      setAnother(false);
      setMsg(null);
    } catch (e) { setMsg({ kind: "danger", text: (e as Error).message }); } finally { setBusy(false); }
  }
  /** The same link, for longer: a month more than it has, or a month from now if it had run out. */
  async function longer(s: Share) {
    setBusy(true);
    try {
      const r = await api<{ expiresAt: string }>(`/me/shares/${s.id}`, { method: "PATCH", body: { days: Math.min(MOST, daysLeft(s) + MONTH) }, auth: familyKey }), next = { ...s, expiresAt: r.expiresAt };
      setShares((list) => (list.some((x) => x.id === s.id) ? list.map((x) => (x.id === s.id ? next : x)) : [next, ...list]));
      setEnded((list) => list.filter((x) => x.id !== s.id));
      setMsg({ kind: "success", text: t.later(until(next)) });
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
  const howLong = (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-2.5 p-0 text-[18px] font-semibold">{t.howLong}</legend>
      <div className="seg seg-big max-sm:grid! max-sm:w-full! max-sm:grid-cols-3">
        {SPANS.map((d, i) => <label key={d} className="flex"><input type="radio" name="link-days" checked={span === d} onChange={() => setSpan(d)} /><span className="min-h-12! max-sm:w-full max-sm:justify-center max-sm:px-1.5! max-sm:text-center">{t.spans[i]}</span></label>)}
      </div>
    </fieldset>
  );
  const makeIt = <Button size="xl" disabled={busy} onClick={() => void make()}>{busy ? t.making : t.make}</Button>;
  const row = "flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border py-2.5 text-[17px] last:border-b-0";
  return (
    <Block on="night" id="link" className="gap-6 lg:col-span-7">
      {shown ? (
        <>
          <div>
            <BlockH id="link" focus className="scroll-mt-28 outline-none">{t.ready}</BlockH>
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
              <>{howLong}{makeIt}<Small className="text-[18px]">{t.works}</Small></>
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
              <li key={s.id} className={row}>
                <span className="mr-auto min-w-0">{t.until(short(s))}{!links[s.id] && <span className="block text-night-muted">{t.elsewhere}</span>}</span>
                {links[s.id] && s !== shown && <Button variant="ghost" className="h-12" onClick={() => setOpen(s.id)}>{t.show}</Button>}
                {daysLeft(s) + MONTH <= MOST && <Button variant="night" className="h-12" disabled={busy} onClick={() => void longer(s)}>{t.longer}</Button>}
                <Button variant="night" className="h-12" onClick={() => void stop(s.id)}>{t.stop}</Button>
              </li>
            ))}
          </ul>
          {shown && (another ? <div className="mt-4 flex flex-col items-start gap-5">{howLong}{makeIt}</div> : <Button variant="link" className="mt-2 h-12 px-0" onClick={() => setAnother(true)}>{t.another}</Button>)}
        </div>
      )}
      {ended.length > 0 && (
        <div id="share-ended" className="border-t-2 border-border pt-5">
          <h3 className="m-0 font-sans text-[18px] font-semibold tracking-normal">{t.endedH}</h3>
          <ul className="m-0 mt-1 list-none p-0">
            {ended.map((s) => (
              <li key={s.id} className={row}>
                <span className="mr-auto min-w-0">{t.endedOn(short(s))}{!links[s.id] && <span className="block text-night-muted">{t.elsewhere}</span>}</span>
                <Button variant="night" className="h-12" disabled={busy} onClick={() => void longer(s)}>{t.again}</Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div id="share-msg" tabIndex={-1} className="outline-none empty:hidden">{msg && <Alert variant={msg.kind}>{msg.text}</Alert>}</div>
    </Block>
  );
}

/** What the therapist wrote, newest first, each as something said. */
function Notes() {
  const { therapist: t, own } = useT(), lang = useLang(), { me } = useApp();
  return (
    <Block on="petal" id="notes" className="gap-5 lg:col-span-5">
      <BlockH id="notes">{t.notesH}</BlockH>
      {me.notes.length ? (
        <ol className="m-0 flex list-none flex-col gap-5 p-0">
          {me.notes.map((n) => (
            <li key={n.id} className="note flex flex-col items-start gap-2">
              <p className="m-0 max-w-full rounded-[24px] rounded-bl-md bg-card px-5 py-4 text-[18px] leading-[1.5] whitespace-pre-wrap [overflow-wrap:anywhere]">{n.text}</p>
              <span className="pl-1 text-[17px] text-muted-foreground">{fmtDate(n.createdAt, { weekday: "long", day: "numeric", month: "long" }, lang)}</span>
              {n.file && <span className="note-file -mt-1.5 pl-1 text-[17px] text-muted-foreground">{own.fromFile}</span>}
            </li>
          ))}
        </ol>
      ) : <Small className="max-w-[40ch] text-[18px]">{t.notesNone}</Small>}
      {me.notes.some((n) => n.file) && <Small id="notes-file" className="text-[18px]">{own.fileAsk}</Small>}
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
