// The therapist's side. A family's link opens one person; every link opened here joins a list that only this browser keeps
// (lib/clinic.ts), so a therapist with several people sees them together. The address says which one, never the link's key:
//   /doctor#t=<key>   a link from a family       /doctor#p/<id>   someone on this browser's list
//   /doctor#demo      an example clinic          /doctor#played   the rounds played in this tab
//   /doctor#demo/<id> someone in the example      /doctor#here     the page that's kept on this device alone (lib/own.ts)
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Everyone } from "@/components/clinic/everyone";
import { AddDialog, EditDialog, Kept, OpenLink, PeopleList, Rail, type Listed } from "@/components/clinic/people";
import { PersonPage, Waiting, type PersonActions } from "@/components/clinic/person-page";
import "@/components/clinic/clinic.css";
import { Logo } from "@/components/purna/logo";
import { SkipLink } from "@/components/purna/skip-link";
import { TellEveryone } from "@/components/site/tell-everyone";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { api, ApiError, takeFragment } from "@/lib/api";
import { HERE, ownName } from "@/lib/own";
import { callThem, canKeep, CLINIC_KEY, exampleToday, mark, mayReturn, readPeople, remember, savePeople, type ExampleClinic, type Person } from "@/lib/clinic";
import { readPlayed } from "@/lib/session";
import type { DoctorData, Plan } from "@/lib/types";
import { cn } from "@/lib/utils";

type Mode = "clinic" | "example" | "played" | "here";
interface Route { mode: Mode; who: string | null }
/** The key of the link open in this tab: what a reload falls back on when the browser won't keep a list. */
const TOKEN_KEY = "purna.doctorToken";
const tab = { get: () => { try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; } }, set: (t: string | null) => { try { if (t) sessionStorage.setItem(TOKEN_KEY, t); else sessionStorage.removeItem(TOKEN_KEY); } catch { /* private mode */ } } };

function readRoute(): Route {
  const h = typeof location === "undefined" ? "" : location.hash;
  if (h === "#played" && readPlayed().length) return { mode: "played", who: "you" };
  if (h === "#here" && ownName() !== null) return { mode: "here", who: "here" };
  if (h === "#played" || /^#demo(\/|$)/.test(h)) return { mode: "example", who: /^#demo\/([a-z]+)$/.exec(h)?.[1] ?? null };
  return { mode: "clinic", who: /^#p\/([a-z0-9]{6})$/.exec(h)?.[1] ?? null };
}
/** Puts someone in the address. `push`: Back returns to whoever was open before. */
function setAddress(hash: string, push = false): void { history[push ? "pushState" : "replaceState"](null, "", location.pathname + location.search + hash); }
const toTop = () => { window.scrollTo({ top: 0, behavior: "instant" }); window.setTimeout(() => document.getElementById("who")?.focus({ preventScroll: true }), 0); };

/** Wide enough for the list to stand beside the page. */
function useWide(): boolean {
  const q = "(min-width: 1024px)", [wide, setWide] = useState(() => typeof matchMedia !== "undefined" && matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q), on = () => setWide(m.matches); on(); m.addEventListener?.("change", on); return () => m.removeEventListener?.("change", on); }, []);
  return wide;
}

/** The key of a family's link, taken out of the address so it never stays there. */
const keyInAddress = () => (/^#(demo|played)/.test(location.hash) ? null : takeFragment("t"));

export function Doctor() {
  const [key, setKey] = useState(keyInAddress), [route, setRoute] = useState(readRoute);
  // Another link pasted over this address, or Back.
  useEffect(() => {
    const on = () => { const k = keyInAddress(); if (k) setKey(k); setRoute(readRoute()); };
    window.addEventListener("hashchange", on);
    window.addEventListener("popstate", on);
    return () => { window.removeEventListener("hashchange", on); window.removeEventListener("popstate", on); };
  }, []);
  // The list, the example and the rounds played here never mix: each starts from nothing.
  return <Workspace key={route.mode} link={key} setLink={setKey} route={route} setRoute={setRoute} />;
}

function Workspace({ link: key, setLink: setKey, route, setRoute }: { /** A link's key, on its way to the list. */ link: string | null; setLink: (k: string | null) => void; route: Route; setRoute: (r: Route) => void }) {
  const [people, setPeople] = useState<Person[]>(() => (route.mode === "clinic" ? readPeople() : []));
  const [data, setData] = useState<Record<string, DoctorData>>({}), [away, setAway] = useState<Record<string, string>>({}), [error, setError] = useState<string | null>(null);
  /** Links that said they had stopped when this visit asked. Only those count: the family may have let one work again since the last visit. */
  const [over, setOver] = useState<Record<string, true>>({});
  const [adding, setAdding] = useState(false), [editing, setEditing] = useState<string | null>(null), wide = useWide(), opened = useRef(false);
  const latest = useRef(people), kept = useRef(route.mode === "clinic" && canKeep());
  /** The rounds each person had been seen with when the page opened: a new one stays marked until the next visit. */
  const seenBefore = useRef(new Map(people.map((p) => [p.id, p.seen])));
  latest.current = people;

  /** Changes the list. What the browser keeps is read again first, so two links opened in two tabs don't undo each other. */
  const change = useCallback((f: (list: Person[]) => Person[]) => { const next = f(kept.current ? readPeople() : latest.current); if (kept.current) savePeople(next); latest.current = next; setPeople(next); }, []);
  const changeOne = (id: string, x: Partial<Person>) => change((list) => list.map((p) => (p.id === id ? { ...p, ...x } : p)));
  useEffect(() => {
    if (!kept.current) return;
    const again = () => { const list = readPeople(); if (!list.length) tab.set(null); setPeople(list); };
    const on = (e: StorageEvent) => { if (e.key === CLINIC_KEY || e.key === null) again(); }, back = (e: PageTransitionEvent) => { if (e.persisted) again(); };
    window.addEventListener("storage", on);
    window.addEventListener("pageshow", back);
    return () => { window.removeEventListener("storage", on); window.removeEventListener("pageshow", back); };
  }, []);
  // The page on this device, or the rounds played in this tab, were deleted since this was drawn: in another tab, or before Back
  // brought it out of the browser's memory.
  useEffect(() => {
    const on = () => { const own = ownName(); if (route.mode === "here" ? own === null || own !== (latest.current[0]?.name ?? own) : route.mode === "played" && !readPlayed().length) location.reload(); };
    window.addEventListener("storage", on);
    window.addEventListener("pageshow", on);
    return () => { window.removeEventListener("storage", on); window.removeEventListener("pageshow", on); };
  }, [route.mode]);

  useEffect(() => setError(null), [route.who]);

  // The example, and the rounds played in this tab.
  useEffect(() => {
    if (route.mode === "played") {
      const sessions = readPlayed(), d: DoctorData = { patient: { name: "You" }, expiresAt: new Date(Date.now() + 7 * 864e5).toISOString(), sessions, notes: [], plan: null };
      setPeople([{ id: "you", token: "", name: "You", openedAt: "" }]);
      setData({ you: d });
    } else if (route.mode === "here") {
      api<DoctorData>("/doctor", { auth: HERE }).then((d) => { setPeople([{ id: "here", token: HERE, name: d.patient.name, openedAt: "" }]); setData({ here: d }); }, (e: Error) => setError(e.message));
    } else if (route.mode === "example") {
      fetch("/demo/clinic.json").then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<ExampleClinic>; }).then((c) => {
        const now = exampleToday(c).people;
        setPeople(now.map((p) => ({ id: p.id, token: "", name: p.name, expiresAt: p.expiresAt, openedAt: "" })));
        setData(Object.fromEntries(now.map((p) => [p.id, { patient: { name: p.name }, expiresAt: p.expiresAt, sessions: p.sessions, notes: p.notes, plan: p.plan, noticed: p.noticed }])));
      }).catch(() => setError("The example couldn’t load. Refresh to try again."));
    }
  }, [route.mode]);

  // A link on its way in: open it, remember who it was, and show them.
  useEffect(() => {
    if (route.mode !== "clinic") return;
    // Without a link: the one this tab had open, but only when the list can't say who that was.
    const lost = route.who ? !latest.current.some((p) => p.id === route.who) : !latest.current.length, k = key ?? (lost && !opened.current ? tab.get() : null);
    opened.current = true;
    if (!k) return;
    let mine = true;
    setError(null);
    api<DoctorData>("/doctor", { auth: k }).then((d) => {
      if (!mine) return;
      let id = "";
      change((list) => { const r = remember(list, k, d); id = r.id; return r.people; });
      tab.set(k);
      setData((x) => ({ ...x, [id]: d }));
      setAddress(`#p/${id}`);
      setRoute({ mode: "clinic", who: id });
      setKey(null);
    }).catch((e: Error) => {
      if (!mine) return;
      const known = latest.current.find((p) => p.token === k);
      if (known && e instanceof ApiError && e.status === 410) { changeOne(known.id, { stopped: true }); setOver((x) => ({ ...x, [known.id]: true })); setAddress(`#p/${known.id}`); setRoute({ mode: "clinic", who: known.id }); } else setError(e.message);
      if (e instanceof ApiError && e.status >= 400 && e.status < 500) tab.set(null);
      else if (!known) setAddress(`#t=${k}`);                                      // no connection, or trouble at Purna's end: the link is nowhere else, and reloading tries it again
      setKey(null);
    });
    return () => { mine = false; };
  }, [key, route.mode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Everyone else on the list, one at a time, the open one first: the flowers and signals need the rounds, and nothing keeps them.
  const waiting = route.mode === "clinic" && !key ? [...people].sort((a, b) => Number(b.id === route.who) - Number(a.id === route.who)).find((p) => (!p.stopped || mayReturn(p)) && !over[p.id] && !data[p.id] && !away[p.id]) : undefined;
  useEffect(() => {
    if (!waiting) return;
    let mine = true;
    api<DoctorData>("/doctor", { auth: waiting.token }).then((d) => {
      if (!mine) return;
      setData((x) => ({ ...x, [waiting.id]: d }));
      changeOne(waiting.id, { name: d.patient.name, expiresAt: d.expiresAt, stopped: undefined });
    }).catch((e: Error) => {
      if (!mine) return;
      if (e instanceof ApiError && e.status === 410) { changeOne(waiting.id, { stopped: true }); setOver((x) => ({ ...x, [waiting.id]: true })); }
      else setAway((x) => ({ ...x, [waiting.id]: e.message }));
    });
    return () => { mine = false; };
  }, [waiting?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const person = people.find((p) => p.id === route.who) ?? null, theirs = person ? data[person.id] : undefined;
  // Opening someone counts as having seen their newest round.
  useEffect(() => { if (route.mode === "clinic" && person && theirs?.sessions[0]) { tab.set(person.token); changeOne(person.id, { seen: mark(theirs.sessions[0].sessionId) }); } }, [person?.id, theirs]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (id: string) => { setError(null); setAddress(route.mode === "example" ? `#demo/${id}` : `#p/${id}`, true); setRoute({ mode: route.mode, who: id }); toTop(); };
  const toList = () => { setAddress(route.mode === "example" ? "#demo" : "", true); setRoute({ mode: route.mode, who: null }); toTop(); };
  const rename = (id: string, label: string) => changeOne(id, { label: label || undefined });
  const forget = (id: string | null) => {
    const gone = people.filter((p) => id === null || p.id === id);
    if (gone.some((p) => p.token && p.token === tab.get())) tab.set(null);
    change((list) => (id === null ? [] : list.filter((p) => p.id !== id)));
    if (gone.some((p) => p.id === route.who)) toList();
  };

  const actions = useMemo<PersonActions | null>(() => {
    if (!person) return null;
    const put = (change: (d: DoctorData) => DoctorData) => setData((x) => ({ ...x, [person.id]: change(x[person.id]) })), auth = person.token, real = route.mode === "clinic" || route.mode === "here";
    return {
      savePlan: async (f) => { const plan = real ? (await api<{ plan: Plan }>("/doctor/plan", { method: "POST", body: f, auth })).plan : { ...f, setAt: new Date().toISOString() }; put((d) => ({ ...d, plan })); },
      clearPlan: async () => { if (real) await api("/doctor/plan", { method: "DELETE", auth }); put((d) => ({ ...d, plan: null })); },
      sendNote: async (text) => {
        const at = new Date().toISOString();
        if (!real) { put((d) => ({ ...d, notes: [{ id: `n${at}`, text, createdAt: at, mine: true }, ...d.notes] })); return; }
        await api("/doctor/notes", { method: "POST", body: { text }, auth });
        const { notes } = await api<DoctorData>("/doctor", { auth });
        put((d) => ({ ...d, notes }));
      },
      takeBack: async (id) => { if (real) await api(`/doctor/notes/${id}`, { method: "DELETE", auth }); put((d) => ({ ...d, notes: d.notes.filter((n) => n.id !== id) })); },
    };
  }, [person?.id, person?.token, route.mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const listed: Listed[] = people.map((p) => ({ person: { ...p, seen: seenBefore.current.get(p.id) ?? p.seen }, data: data[p.id], away: !!away[p.id] })), example = route.mode === "example", alone = route.mode === "played" || route.mode === "here", edit = alone ? null : people.find((p) => p.id === editing) ?? null, opening = !!key;
  const rail = wide && !alone && (people.length > 0 || example);
  return (
    <div className={rail ? "clinic" : "min-h-dvh"}>
      <SkipLink />
      {rail && <Rail people={listed} at={person?.id ?? null} example={example} onOpen={open} onAll={toList} onEdit={setEditing} onAdd={() => setAdding(true)} onForgetAll={() => forget(null)} />}
      <main id="main" tabIndex={-1} className="min-w-0 outline-none">
        <TellEveryone lang="en" />
        <div>
          {error && <div id="out" className="px-4 pt-7 sm:px-7 xl:px-10"><Alert variant="danger">{error}</Alert></div>}
          {person && theirs && actions && !opening ? (
            <PersonPage key={person.id} person={person} data={theirs} mode={route.mode} actions={actions} onBack={rail || alone ? undefined : toList} onEdit={alone ? undefined : () => setEditing(person.id)} />
          ) : person && !opening ? (
            <Waiting name={callThem(person)} onBack={rail ? undefined : toList}>
              {person.stopped && (over[person.id] || !mayReturn(person)) ? <><Alert variant="danger">This link has stopped working.</Alert><p className="m-0 max-w-[60ch] text-[17px] text-muted-foreground">The family can let it work again on their page, under Therapist, or send you a new one. Either way {callThem(person)} stays in the same place on your list, with your name for them.</p>{mayReturn(person) && <Button variant="outline" onClick={() => setOver((x) => { const { [person.id]: _, ...rest } = x; return rest; })}>Try again</Button>}</> : away[person.id] ? <><Alert variant="danger">{away[person.id]}</Alert><Button variant="outline" onClick={() => setAway((x) => { const { [person.id]: _, ...rest } = x; return rest; })}>Try again</Button></> : <p role="status" className="m-0 text-[17px] text-muted-foreground">Opening…</p>}
            </Waiting>
          ) : opening ? <Waiting><p role="status" className="m-0 text-[17px] text-muted-foreground">Opening…</p></Waiting> : (
            <Home people={listed} example={example} wide={rail} onOpen={open} onEdit={setEditing} onKey={setKey} onForgetAll={() => forget(null)} />
          )}
        </div>
      </main>
      <AddDialog open={adding} onClose={() => setAdding(false)} onOpen={setKey} />
      <EditDialog person={edit} example={example} onClose={() => setEditing(null)} onRename={rename} onForget={forget} />
    </div>
  );
}

/** No one open: the list on a phone, everyone at a glance beside it on a wide screen, and how to open a link. */
function Home({ people, example, wide, onOpen, onEdit, onKey, onForgetAll }: { people: Listed[]; example: boolean; wide: boolean; onOpen: (id: string) => void; onEdit: (id: string) => void; onKey: (key: string) => void; onForgetAll: () => void }) {
  const any = people.length > 0;
  return (
    <div className={cn("mx-auto flex flex-col gap-8 px-4 pt-6 pb-20 sm:px-7 md:pt-10", wide && any ? "max-w-[1560px] xl:px-10" : "max-w-[760px]")}>
      {!wide && <a href="/for-therapists" aria-label="Purna, for therapists" className="self-start rounded-lg no-underline"><Logo className="h-9" /></a>}
      <div>
        <h1 id="who" tabIndex={-1} className="display m-0 text-[clamp(36px,6vw,54px)] leading-[1.05] outline-none">{example ? "Example clinic" : any ? "Your people" : "See how they search at home"}</h1>
        <p className="m-0 mt-3 max-w-[56ch] text-[18px] text-muted-foreground">{example ? "Four simulated players, not real people. Each of them searches in a different way: open one and see." : any ? (wide ? "The ones with a reason to look come first." : "Everyone whose link you’ve opened in this browser.") : "The family of the person you treat sends you a link. Open it, and every round they play at home is here, step by step. No account, nothing to install."}</p>
      </div>
      {any && (wide ? <Everyone people={people} onOpen={onOpen} /> : <PeopleList people={people} at={null} big onOpen={onOpen} onEdit={onEdit} />)}
      {!example && <div className="on-dusk w-full max-w-[704px] rounded-[28px] p-5 sm:p-7"><OpenLink onOpen={onKey} /><p className="m-0 mt-4 text-[16px] text-muted-foreground">Families make one on their own page. They choose how long it works, and can stop it at any time.</p></div>}
      {!example && !any && <div className="flex flex-wrap gap-3"><Button asChild size="lg" variant="outline"><a href="/doctor#demo">Open an example</a></Button><Button asChild size="lg" variant="ghost"><a href="/for-therapists">Purna for therapists</a></Button></div>}
      {!example && any && !wide && <div className="text-[16px] text-muted-foreground"><Kept onForgetAll={onForgetAll} /></div>}
      {example && !wide && <p className="m-0 text-[17px]"><a href="/pilot">The first pilot</a> with real people is in preparation.</p>}
    </div>
  );
}
