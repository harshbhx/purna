// The people whose links this therapist has opened. Beside the page on a computer, the first screen on a phone. Everything
// here is kept in this browser; the rounds behind each flower were fetched just now and are forgotten with the page.
import { Bell, CalendarX2, CircleAlert, CircleCheck, Clock3, EllipsisVertical, Link2, Link2Off, Moon, QrCode, Sun, TrendingDown, Undo2, UserRoundPlus, UsersRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Flower } from "@/components/brand/flower";
import { Logo } from "@/components/purna/logo";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { byNeed, callThem, daysPlayed, keyIn, signalOf, type Person, type Signal } from "@/lib/clinic";
import { inSafari } from "@/lib/home-app";
import { minuteShort, minuteWords, practised } from "@/lib/practice";
import { flowerOf } from "@/lib/flower";
import { applyTheme, useResolvedTheme } from "@/lib/theme";
import type { DoctorData } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BUD } from "./first-look";
import { Days } from "./parts";

/** Someone on the list, with what was just fetched for them, if it was. */
export interface Listed { person: Person; data?: DoctorData; /** Couldn't be reached just now. */ away?: boolean }
export const SIGNAL_ICON: Record<Signal["kind"], typeof Bell> = { stopped: Link2Off, other: CircleAlert, dizzy: CircleAlert, less: TrendingDown, aside: Undo2, theirs: QrCode, quiet: CalendarX2, ending: Clock3, new: Bell, tired: CircleAlert, start: Clock3, all: CircleCheck, last: CircleCheck };

/** What stands beside a name, once it's known. */
export const signalFor = ({ person: p, data }: Listed): Signal | null => (data?.sessions.length || p.stopped ? signalOf(data?.sessions ?? [], p, Date.now(), data) : null);
/** Whether everybody's rounds are in, or can't be had. Until then the list keeps its order, so nobody moves away under a finger. */
export const allIn = (people: Listed[]) => people.every((w) => w.data || w.away || w.person.stopped);
/** The list in the order of who needs looking at. */
export const inOrder = (people: Listed[]): Listed[] => (allIn(people) ? byNeed(people, signalFor) : people);

/** What Purna saw, and what has been done about it. */
export function SignalLine({ signal }: { signal: Signal }) {
  const Icon = SIGNAL_ICON[signal.kind];
  return <span className={cn("cp-signal", signal.look && "cp-look")}><Icon aria-hidden="true" /><span>{signal.text}{signal.done && <span className="block font-normal text-muted-foreground">{signal.done}</span>}</span></span>;
}

function Row({ who, on, big, onOpen, onEdit }: { who: Listed; on: boolean; big: boolean; onOpen: () => void; onEdit: () => void }) {
  const { person: p, data, away } = who, s = data?.sessions[0], name = callThem(p), signal = signalFor(who), week = daysPlayed(data?.sessions ?? [], WEEK), time = practised(data?.sessions ?? [])?.week.minutes ?? 0;
  return (
    <li className={cn("cp-row", on && "cp-on")}>
      <button type="button" className="cp-open" aria-current={on || undefined} onClick={onOpen}>
        <span className={cn("shrink-0", big ? "size-15" : "size-12", !s && "opacity-60")}><Flower petals={s ? flowerOf(s) : BUD} ground="page" /></span>
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate font-semibold", big ? "text-[20px]" : "text-[17.5px]")}>{name}</span>
          {s ? <span className="mt-0.5 flex items-center gap-2.5 text-[15px] leading-snug text-muted-foreground tabular-nums"><Days played={week} n={WEEK} /><span aria-hidden="true">{week.size} of {WEEK} days{big && week.size > 0 && `, ${minuteShort(time)}`}</span><span className="sr-only">Practised on {week.size} of the last {WEEK} days{week.size > 0 && `, ${minuteWords(time)} in all`}</span></span>
            : <span className="block text-[15px] leading-snug text-muted-foreground">{p.stopped ? "The family can let it work again" : away ? "Couldn’t be reached just now" : data ? "No rounds yet" : "Opening…"}</span>}
          {signal && <SignalLine signal={signal} />}
        </span>
      </button>
      <button type="button" className="cp-more" aria-label={`Rename or remove ${name}`} onClick={onEdit}><EllipsisVertical aria-hidden="true" className="size-5" /></button>
    </li>
  );
}
/** The days a row shows. */
const WEEK = 7;

/** The people, those with an open reason first. `big`: the first screen on a phone, where the two halves have a heading each. */
export function PeopleList({ people, at, big = false, onOpen, onEdit }: { people: Listed[]; at: string | null; big?: boolean; onOpen: (id: string) => void; onEdit: (id: string) => void }) {
  const list = inOrder(people), look = allIn(people) ? list.filter((w) => signalFor(w)?.look) : [], rest = list.filter((w) => !look.includes(w));
  const rows = (some: Listed[]) => some.map((w) => <Row key={w.person.id} who={w} on={w.person.id === at} big={big} onOpen={() => onOpen(w.person.id)} onEdit={() => onEdit(w.person.id)} />), list_ = "people m-0 flex list-none flex-col gap-1 p-0";
  if (!big || !look.length || !rest.length) return <ul className={list_}>{rows(list)}</ul>;
  return (
    <div className="flex flex-col gap-7">
      {([["look-first", "Look at these first", look], ["look-rest", "Everyone else", rest]] as const).map(([id, h, some]) => <section key={id} aria-labelledby={id}><h2 id={id} className="display m-0 mb-1.5 text-[23px]">{h}</h2><ul className={list_}>{rows(some)}</ul></section>)}
    </div>
  );
}

/** Opens a link that was sent some other way than by clicking on it. */
export function OpenLink({ onOpen, id = "paste-link", focus = false }: { onOpen: (key: string) => void; id?: string; focus?: boolean }) {
  const [text, setText] = useState(""), [wrong, setWrong] = useState(false);
  const go = (e: FormEvent) => { e.preventDefault(); const key = keyIn(text); setWrong(!key); if (key) { setText(""); onOpen(key); } };
  return (
    <form onSubmit={go} className="flex flex-col gap-2.5">
      <Label htmlFor={id}>The link the family sent you</Label>
      <div className="flex flex-wrap gap-2.5"><Input id={id} value={text} autoFocus={focus} autoComplete="off" spellCheck={false} aria-invalid={wrong || undefined} aria-describedby={wrong ? `${id}-wrong` : undefined} placeholder={`${typeof location === "undefined" ? "" : location.host}/doctor#t=…`} onChange={(e) => { setText(e.target.value); setWrong(false); }} className="min-w-0 flex-[1_1_16rem]" /><Button type="submit" className="h-[54px] px-7">Open</Button></div>
      {wrong && <p id={`${id}-wrong`} role="alert" className="m-0 text-[16px] font-semibold text-danger">That isn’t a therapist’s link. It ends in “#t=” and a long run of letters and numbers.</p>}
    </form>
  );
}

function ThemeSwitch() {
  const dark = useResolvedTheme() === "dark";
  return <Button variant="ghost" size="icon" aria-label={dark ? "Light colours" : "Dark colours"} onClick={() => applyTheme(dark ? "light" : "dark")}>{dark ? <Sun /> : <Moon />}</Button>;
}

/** The list beside the page. */
export function Rail({ people, at, example, onOpen, onAll, onEdit, onNew, onAdd, onForgetAll }: { people: Listed[]; at: string | null; example: boolean; onOpen: (id: string) => void; /** Everyone at a glance. */ onAll: () => void; onEdit: (id: string) => void; /** Somebody new, at the bedside. */ onNew: () => void; onAdd: () => void; onForgetAll: () => void }) {
  return (
    <aside aria-label="People" className="no-print cp-rail">
      <div className="flex items-center justify-between gap-3 pr-1 pl-2.5"><a href="/for-therapists" aria-label="Purna, for therapists" className="rounded-lg no-underline"><Logo className="h-8" /></a><ThemeSwitch /></div>
      <h2 className="m-0 mt-7 mb-2 flex items-baseline justify-between px-2.5 font-sans text-[16px] font-semibold tracking-normal">{example ? "Example clinic" : "Your people"}<span className="font-normal text-muted-foreground tabular-nums">{people.length}</span></h2>
      {people.length > 1 && <button type="button" aria-current={!at || undefined} onClick={onAll} className="cp-all"><UsersRound aria-hidden="true" />Everyone at a glance</button>}
      <PeopleList people={people} at={at} onOpen={onOpen} onEdit={onEdit} />
      {!example && <div className="mx-2.5 mt-4 flex flex-col items-start gap-2.5"><Button variant="outline" onClick={onNew}><UserRoundPlus />Start with someone new</Button><Button variant="outline" onClick={onAdd}><Link2 />Open a link</Button></div>}
      <div className="mt-auto px-2.5 pt-10 text-[15px] leading-normal text-muted-foreground">
        {example ? <p className="m-0">Four simulated players, not real people. <a href="/pilot">The first pilot</a> is in preparation.</p> : <Kept people={people} onForgetAll={onForgetAll} />}
      </div>
    </aside>
  );
}

/** What this list is, and the way out of it. */
export function Kept({ people, onForgetAll }: { people: Listed[]; onForgetAll: () => void }) {
  const waiting = people.filter((w) => w.person.theirs).length;
  return <><p className="m-0">Links and names are kept in this browser only. Rounds are fetched when you open this page, and never kept.{inSafari() && " Safari clears the list after seven days without a visit, so keep the messages the links came in."}</p>{waiting > 0 && <p className="m-0 mt-2 font-semibold text-foreground">{waiting === 1 ? "One family hasn’t" : `${waiting} families haven’t`} got {waiting === 1 ? "its" : "their"} page yet. Forgetting everyone throws the only key to it away.{inSafari() && " So does Safari, after seven days without a visit: let them scan it soon."}</p>}<Button variant="link" className="mt-1 h-auto min-h-9 px-0 text-left text-[15px] whitespace-normal" onClick={onForgetAll}>Forget everyone on this device</Button></>;
}

export function AddDialog({ open, onClose, onOpen }: { open: boolean; onClose: () => void; onOpen: (key: string) => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent><DialogHeader><DialogTitle>Open a link</DialogTitle><DialogDescription>A family makes one on their own page. They choose how long it works, and can stop it at any time.</DialogDescription></DialogHeader><OpenLink focus onOpen={(k) => { onClose(); onOpen(k); }} /></DialogContent>
    </Dialog>
  );
}

/** Rename someone for yourself, or take them off the list. */
export function EditDialog({ person, example, onClose, onRename, onForget }: { person: Person | null; example: boolean; onClose: () => void; onRename: (id: string, label: string) => void; onForget: (id: string) => void }) {
  return (
    <Dialog open={!!person} onOpenChange={(o) => !o && onClose()}>
      {person && <DialogContent aria-describedby={undefined}><Edit key={person.id} person={person} example={example} onClose={onClose} onRename={onRename} onForget={onForget} /></DialogContent>}
    </Dialog>
  );
}
function Edit({ person: p, example, onClose, onRename, onForget }: { person: Person; example: boolean; onClose: () => void; onRename: (id: string, label: string) => void; onForget: (id: string) => void }) {
  const [label, setLabel] = useState(p.label ?? "");
  return (
    <form onSubmit={(e) => { e.preventDefault(); onRename(p.id, label.trim()); onClose(); }} className="flex flex-col gap-5">
      <DialogHeader><DialogTitle>{callThem(p)}</DialogTitle></DialogHeader>
      <div className="flex flex-col gap-2.5"><Label htmlFor="own-name">What you call them</Label><Input id="own-name" value={label} maxLength={60} placeholder={p.name} autoComplete="off" onChange={(e) => setLabel(e.target.value)} /><p className="m-0 text-[16px] text-muted-foreground">Only you see it, only in this browser. The family’s own name for them is {p.name}.</p></div>
      {example && <Alert>An example: changes here last until you close the page.</Alert>}
      {p.theirs && <Alert variant="warn">Their family hasn’t got the page yet. Removing them throws the only key to it away.</Alert>}
      <DialogFooter className="sm:justify-between"><Button type="button" variant="destructive-outline" onClick={() => { onForget(p.id); onClose(); }}>Remove from this list</Button><Button type="submit">Save</Button></DialogFooter>
      <p className="m-0 text-[16px] text-muted-foreground">Removing them deletes nothing the family has. Their link still works if you open it again.</p>
    </form>
  );
}
