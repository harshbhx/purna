// The family: who else can see this page, a reminder in their own calendar, everything as a file, and the way out.
import { CalendarPlus, Download, FileUp, LogOut, Plus, QrCode, Share, Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { LanguageMenu } from "@/components/site/language-menu";
import { useSite } from "@/components/site/site";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError, parseImport } from "@/lib/api";
import { makeReminder } from "@/lib/calendar";
import { fmtDate } from "@/lib/format";
import type { Step } from "@/lib/here";
import { foundWords, locale, presetName, useLang, useT } from "@/lib/i18n";
import { useInstall } from "@/lib/install";
import { diary, everyRound, everything, fileName, saveFile } from "@/lib/my-data";
import { applyTheme, useResolvedTheme, type Theme } from "@/lib/theme";
import type { Me, NoticedDay } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "./app";
import { Block, BlockH, Small } from "./block";
import { TabTitle } from "./frame";
import { SendLink } from "./send-link";

type Msg = { kind: "success" | "danger"; text: string } | null;

export function FamilyTab({ onSignOut, onDeleted }: { onSignOut: () => void; onDeleted: () => void }) {
  const words = useT(), t = words.family, { demo, own } = useApp();
  return (
    <>
      <TabTitle className="[&_h1]:max-w-[12ch]">{t.h}</TabTitle>
      <div className="grid gap-3 lg:grid-cols-12 lg:gap-4">
        {own ? <OnlyHere /> : <Invite />}
        <Reminder />
        <HomeScreen />
        {!demo && <YourData />}
        <ThisPage onSignOut={onSignOut} onDeleted={onDeleted} />
      </div>
    </>
  );
}

/** Ticks one of the first steps off, once. */
function useStep(): (s: Step) => void {
  const { here, keep } = useApp(), done = here.steps ?? [];
  return (s) => { if (done.indexOf(s) < 0) keep({ steps: [...done, s] }); };
}

function Invite() {
  const t = useT().family, { me, demo, familyKey } = useApp(), step = useStep();
  // The key travels in the part of the address after #, which browsers never send to a server.
  const url = `${location.origin}/join#k=${familyKey ?? ""}`;
  return (
    <Block on="marigold" id="invite" className="justify-between gap-8 lg:col-span-6">
      <BlockH id="invite" className="text-[clamp(27px,2.7vw,36px)] leading-[1.1]">{t.b}</BlockH>
      {demo ? <p className="m-0 max-w-[46ch] text-[18px]">{t.exampleB}</p> : (
        <Dialog>
          <DialogTrigger asChild><Button size="xl" className="self-start max-sm:w-full"><QrCode className="!size-6" />{t.show}</Button></DialogTrigger>
          <DialogContent wide className="gap-6">
            <DialogHeader><DialogTitle>{t.title}</DialogTitle><DialogDescription className="text-[18px]">{t.titleB}</DialogDescription></DialogHeader>
            <SendLink id="invite-link" url={url} line={t.line(me.patient.name)} subject={t.title} copyWord={t.copy} qrWord={t.qr} onSent={() => step("invite")} />
          </DialogContent>
        </Dialog>
      )}
    </Block>
  );
}

/** A page that's only on this device: what that means, and a copy of it. */
function OnlyHere() {
  const t = useT().own, { said, busy, take } = useCopy();
  return (
    <Block on="marigold" id="only-here" className="justify-between gap-8 lg:col-span-6">
      <div><BlockH id="only-here">{t.h}</BlockH><p className="m-0 mt-4 max-w-[46ch] text-[19px] leading-normal">{t.b}</p></div>
      <div>
        <Button size="xl" className="max-sm:w-full" disabled={busy} onClick={() => void take()}><Download className="!size-6" />{t.copy}</Button>
        <p role="status" className="m-0 mt-3 text-[17px] font-semibold empty:hidden">{said?.text}</p>
      </div>
    </Block>
  );
}

function Reminder() {
  const t = useT().family, lang = useLang(), step = useStep();
  const [days, setDays] = useState([0, 2, 4]), [time, setTime] = useState("17:00"), [said, setSaid] = useState<Msg>(null);
  // 1 January 2024 was a Monday.
  const name = (i: number, weekday: "short" | "long") => new Date(2024, 0, 1 + i, 12).toLocaleDateString(locale(lang), { weekday }).replace(/\.$/, "");
  const turn = (i: number) => { setSaid(null); setDays((d) => (d.indexOf(i) >= 0 ? d.filter((x) => x !== i) : [...d, i].sort())); };
  function add(e: FormEvent) {
    e.preventDefault();
    if (!days.length || !/^\d{2}:\d{2}$/.test(time)) return setSaid({ kind: "danger", text: t.pick });
    saveFile("purna.ics", "text/calendar;charset=utf-8", makeReminder({ days, time, url: `${location.origin}/play`, title: t.event, body: t.eventB }));
    step("remind");
    setSaid({ kind: "success", text: t.added });
  }
  return (
    <Block on="petal" id="remind" className="lg:col-span-6">
      <BlockH id="remind">{t.remindH}</BlockH>
      <Small className="mt-2.5 max-w-[52ch] text-[18px]">{t.remindB}</Small>
      <form onSubmit={add} className="mt-6 flex flex-1 flex-col gap-5">
        <fieldset className="m-0 min-w-0 border-0 p-0">
          <legend className="mb-2.5 p-0 text-[17px] font-semibold">{t.days}</legend>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <label key={i} className={cn("grid min-h-[52px] cursor-pointer place-items-center rounded-2xl border-[3px] bg-card px-1 text-[17px] font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring", days.indexOf(i) >= 0 ? "border-marigold bg-marigold text-[#2a1140]" : "border-transparent hover:border-petal-line")}>
                <input type="checkbox" checked={days.indexOf(i) >= 0} onChange={() => turn(i)} aria-label={name(i, "long")} className="sr-only" /><span aria-hidden="true">{name(i, "short")}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-auto flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-2"><Label htmlFor="remind-time">{t.time}</Label><Input id="remind-time" type="time" value={time} onChange={(e) => { setTime(e.target.value); setSaid(null); }} required className="w-[150px] tabular-nums" /></div>
          <Button type="submit" size="lg" className="min-h-[54px] max-sm:basis-full"><CalendarPlus />{t.add}</Button>
        </div>
        <p id="remind-said" role="status" className={cn("m-0 text-[17px] empty:hidden", said?.kind === "danger" ? "font-semibold text-danger" : "text-muted-foreground")}>{said?.text}</p>
      </form>
    </Block>
  );
}

/** Purna as an app on this phone or computer, where the browser can do that and it isn't there yet. In Safari it's more than one tap less:
 *  an app there is the only place where this page's key lasts, and it can't see a page that's only in Safari (lib/home-app.ts). */
function HomeScreen() {
  const t = useT().family, { own } = useApp(), { way, add } = useInstall();
  if (way !== "ask" && way !== "ios") return null;
  return (
    <Block on="plain" id="home-screen" className="flex-row flex-wrap items-center gap-x-6 gap-y-5 lg:col-span-12">
      <img src="/icon-192.png" alt="" width={84} height={84} className="size-[84px] shrink-0 rounded-[22px]" />
      <div className="min-w-[15rem] flex-1">
        <BlockH id="home-screen">{t.homeH}</BlockH>
        <Small className="mt-1.5 max-w-[56ch] text-[18px]">{way === "ask" ? t.homeB : own ? t.homeOwn : t.homeKeeps}</Small>
      </div>
      {way === "ask" ? <Button id="home-add" size="xl" className="max-sm:w-full" onClick={add}><Plus className="!size-6" />{t.homeAdd}</Button>
        : <p id="home-ios" className="m-0 flex max-w-[30ch] items-start gap-3 text-[18px] font-semibold"><Share aria-hidden="true" className="mt-0.5 size-6 shrink-0" />{t.homeIos}</p>}
    </Block>
  );
}

/** The whole page as one file, also what's too old to be listed on it. Every detail (JSON) opens again as a page on one device
 *  (/family, "Open a copy"). */
function useCopy() {
  const t = useT().family, { noticed, familyKey, full } = useApp();
  const [said, setSaid] = useState<Msg>(null), [busy, setBusy] = useState(false);
  const whole = async (save: (all: Me, days: NoticedDay[]) => Promise<void> | void) => {
    setBusy(true);
    try {
      const all = await api<Me>("/me/all", { auth: familyKey });
      await save(all, noticed.ever(all.noticed));
      setSaid({ kind: "success", text: t.got });
    } catch (e) { setSaid({ kind: "danger", text: (e as Error).message }); } finally { setBusy(false); }
  };
  const take = () => whole(async (all, days) => {
    const rounds = await everyRound(all, full, familyKey, (n) => setSaid({ kind: "success", text: t.getting(n, all.sessions.length) }));
    saveFile(fileName(all.patient.name, ".json"), "application/json", everything(all, days, rounds));
  });
  return { said, busy, whole, take };
}

function YourData() {
  const words = useT(), t = words.family, lang = useLang(), { own } = useApp(), { said, busy, whole, take } = useCopy();
  const csv = () => whole((all, days) => saveFile(fileName(all.patient.name, ".csv"), "text/csv;charset=utf-8", diary(all, days, {
    ...t.diary, kind: (k) => (k === "none" ? words.noticed.none.today : words.noticed.kinds[k]), level: (p) => presetName(p, lang), felt: words.felt, found: (c) => foundWords(c, lang),
  })));
  return (
    <Block id="data" className="gap-6 lg:col-span-6">
      <div><BlockH id="data">{t.dataH}</BlockH><Small className="mt-2.5 text-[18px]">{t.dataB}</Small></div>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" variant="outline" disabled={busy} onClick={() => void csv()}><Download />{t.csv}</Button>
        {/* A page that's only here has its copy at the top. */}
        {!own && <Button size="lg" variant="outline" disabled={busy} onClick={() => void take()}><Download />{t.json}</Button>}
      </div>
      <p id="data-said" role="status" className={cn("m-0 text-[17px] empty:hidden", said?.kind === "danger" ? "font-semibold text-danger" : "text-muted-foreground")}>{said?.text}</p>
      <div className="mt-auto border-t-2 border-border pt-5"><ImportRound /></div>
    </Block>
  );
}

function ThisPage({ onSignOut, onDeleted }: { onSignOut: () => void; onDeleted: () => void }) {
  const words = useT(), t = words.family, { t: site } = useSite(), lang = useLang(), { me, demo, own } = useApp(), theme = useResolvedTheme();
  const from = me.patient.createdAt ?? me.sessions[me.sessions.length - 1]?.startedAt;
  const row = "flex min-h-[70px] flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t-2 border-border py-3";
  return (
    <Block on="plain" id="device" className={demo ? "lg:col-span-12" : "lg:col-span-6"}>
      <BlockH id="device">{t.deviceH}</BlockH>
      {from && <Small className="mt-2 text-[18px]">{t.since(me.patient.name, fmtDate(from, { day: "numeric", month: "long", year: "numeric" }, lang))}</Small>}
      <div className="mt-5 flex flex-col">
        <div className={row}><span className="text-[18px] font-semibold">{t.language}</span><LanguageMenu wordy className="[&>button]:h-12" /></div>
        <fieldset className={cn(row, "m-0 min-w-0 border-x-0 border-b-0 px-0")}>
          <legend className="sr-only">{t.look}</legend>
          <span aria-hidden="true" className="text-[18px] font-semibold">{t.look}</span>
          <div className="seg seg-big">
            {([["light", site.footer.light], ["dark", site.footer.dark]] as [Theme, string][]).map(([v, label]) => <label key={v}><input type="radio" name="app-theme" checked={theme === v} onChange={() => applyTheme(v)} /><span className="min-h-12!">{label}</span></label>)}
          </div>
        </fieldset>
        {!demo && (
          <div className="flex flex-wrap gap-3 border-t-2 border-border pt-5">
            {/* A page that's only here has no key to come back with. */}
            {!own && <Button size="lg" variant="outline" onClick={onSignOut}><LogOut />{words.signOut}</Button>}
            <DeleteAll onDeleted={onDeleted} />
          </div>
        )}
      </div>
    </Block>
  );
}

/** For people testing glasses whose round couldn't be sent. */
function ImportRound() {
  const t = useT(), { familyKey, reload } = useApp();
  const [text, setText] = useState(""), [msg, setMsg] = useState<Msg>(null);
  async function add(e: FormEvent) {
    e.preventDefault();
    const session = parseImport(text);
    if (!session) return setMsg({ kind: "danger", text: t.notASession });
    try {
      const r = await api<{ duplicate?: boolean }>("/me/import", { method: "POST", body: { session }, auth: familyKey });
      setText("");
      setMsg({ kind: "success", text: r.duplicate ? t.alreadyHere : t.imported });
      await reload();
    } catch (x) { setMsg({ kind: "danger", text: (x as Error).message }); }
  }
  return (
    <Popup button={<Button size="lg" variant="outline"><FileUp />{t.importLogger}</Button>} title={t.importTitle} help={t.importHelp} onOpen={() => setMsg(null)}>
      <form onSubmit={add} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2"><Label htmlFor="import-text">{t.sessionLine}</Label><Textarea id="import-text" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} className="font-mono" /></div>
        <div id="import-msg" className="empty:hidden">{msg && <Alert variant={msg.kind}>{msg.text}</Alert>}</div>
        <DialogFooter><Button type="submit" size="lg">{t.importBtn}</Button></DialogFooter>
      </form>
    </Popup>
  );
}

function DeleteAll({ onDeleted }: { onDeleted: () => void }) {
  const t = useT(), { me, familyKey, own } = useApp(), [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(""), [msg, setMsg] = useState<Msg>(null), sent = useRef(false);   // sent once, and no answer came
  async function go(e: FormEvent) {
    e.preventDefault();
    try { await api("/me", { method: "DELETE", body: { confirm }, auth: familyKey }); onDeleted(); } catch (x) {
      const { status } = x instanceof ApiError ? x : { status: 0 };
      // Nobody knows this key any more: so the first time it did arrive, and only the answer got lost.
      if (sent.current && status === 401) { onDeleted(); return; }
      sent.current ||= status === 0 || status >= 500;
      setMsg({ kind: "danger", text: (x as Error).message });
    }
  }
  return (
    <Popup open={open} setOpen={setOpen} button={<Button size="lg" variant="destructive-outline"><Trash2 />{t.deleteAll}</Button>} title={t.deleteTitle} help={own ? t.own.deleteHelp : t.deleteHelp} onOpen={() => { setMsg(null); setConfirm(""); }}>
      <form id="delete-panel" onSubmit={go} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2"><Label htmlFor="delete-confirm">{t.typeToConfirm(me.patient.name)}</Label><Input id="delete-confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" /></div>
        {msg && <Alert variant={msg.kind}>{msg.text}</Alert>}
        <DialogFooter><Button type="button" size="lg" variant="outline" onClick={() => setOpen(false)}>{t.cancel}</Button><Button type="submit" size="lg" variant="destructive">{t.deleteAll}</Button></DialogFooter>
      </form>
    </Popup>
  );
}

function Popup({ button, title, help, onOpen, open, setOpen, children }: { button: ReactNode; title: string; help: string; onOpen: () => void; open?: boolean; setOpen?: (o: boolean) => void; children: ReactNode }) {
  return (
    <Dialog open={open} onOpenChange={(o) => { if (o) onOpen(); setOpen?.(o); }}>
      <DialogTrigger asChild>{button}</DialogTrigger>
      <DialogContent><DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{help}</DialogDescription></DialogHeader>{children}</DialogContent>
    </Dialog>
  );
}
