// The therapist's side. A family's link opens one person; every link opened here joins a list that only this browser keeps
// (lib/clinic.ts), so a therapist with several people sees them together. The address says which one, never the link's key:
//   /doctor#t=<key>   a link from a family       /doctor#p/<id>   someone on this browser's list
//   /doctor#demo      an example clinic          /doctor#played   the rounds played in this tab
//   /doctor#demo/<id> someone in the example      /doctor#here     the page that's kept on this device alone (lib/own.ts)
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { Everyone } from "@/components/clinic/everyone";
import { HandedOver, HandOver, KeepThem, NewPersonDialog, NextUp } from "@/components/clinic/new-person";
import { AddDialog, allIn, EditDialog, Kept, OpenLink, PeopleList, Rail, signalFor, type Listed } from "@/components/clinic/people";
import type { PlanForm } from "@/components/clinic/next-round";
import { PersonPage, Waiting, type PersonActions } from "@/components/clinic/person-page";
import "@/components/clinic/clinic.css";
import { Logo } from "@/components/purna/logo";
import { SkipLink } from "@/components/purna/skip-link";
import { TellEveryone } from "@/components/site/tell-everyone";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { api, ApiError, takeFragment } from "@/lib/api";
import { newcomer, theirRounds } from "@/lib/new-person";
import { HERE, ownName } from "@/lib/own";
import { callThem, canKeep, CLINIC_KEY, exampleToday, mark, mayReturn, readPeople, remember, savePeople, type ExampleClinic, type Person } from "@/lib/clinic";
import { readPlayed } from "@/lib/session";
import { nextOf } from "@/lib/standing";
import type { Amount, DoctorData, Note, Plan, Standing } from "@/lib/types";
import { cn } from "@/lib/utils";

type Mode = "clinic" | "example" | "played" | "here";
/** Whose rounds they are while nobody has said. */
const YOU = "You";
/** Links asked at the same time: a list of twelve shouldn't take twelve times as long as one. */
const AT_ONCE = 3;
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

/** Somebody whose page has just been handed over, with the key to it. Never kept: it's gone with this page. */
interface Gave { id: string; key: string }
const without = <T,>(x: Record<string, T>, id: string): Record<string, T> => { const { [id]: _, ...rest } = x; return rest; };

/** The key of a family's link, taken out of the address so it never stays there. */
const keyInAddress = () => (/^#(demo|played)/.test(location.hash) ? null : takeFragment("t"));

export function Doctor() {
  const [key, setKey] = useState(keyInAddress), [route, setRoute] = useState(readRoute), [gave, setGave] = useState<Gave | null>(null);
  // Another link pasted over this address, or Back.
  useEffect(() => {
    const on = () => { const k = keyInAddress(); if (k) setKey(k); setRoute(readRoute()); };
    window.addEventListener("hashchange", on);
    window.addEventListener("popstate", on);
    return () => { window.removeEventListener("hashchange", on); window.removeEventListener("popstate", on); };
  }, []);
  // The list, the example and the rounds played here never mix: each starts from nothing.
  return <Workspace key={route.mode} link={key} setLink={setKey} route={route} setRoute={setRoute} gave={gave} setGave={setGave} />;
}

function Workspace({ link: key, setLink: setKey, route, setRoute, gave, setGave }: { /** A link's key, on its way to the list. */ link: string | null; setLink: (k: string | null) => void; route: Route; setRoute: (r: Route) => void; gave: Gave | null; setGave: (g: Gave | null) => void }) {
  const [people, setPeople] = useState<Person[]>(() => (route.mode === "clinic" ? readPeople() : []));
  const [data, setData] = useState<Record<string, DoctorData>>({}), [away, setAway] = useState<Record<string, string>>({}), [error, setError] = useState<string | null>(null);
  /** Links that said they had stopped when this visit asked. Only those count: the family may have let one work again since the last visit. */
  const [over, setOver] = useState<Record<string, true>>({});
  const [adding, setAdding] = useState(false), [starting, setStarting] = useState(false), [editing, setEditing] = useState<string | null>(null), wide = useWide(), opened = useRef(false);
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

  // Back, with a question still open over the page: it goes with the page it was asked on, and never stands over somebody else's.
  useEffect(() => { setError(null); setEditing(null); setAdding(false); setStarting(false); }, [route.who]);

  const readHere = () => api<DoctorData>("/doctor", { auth: HERE }).then((d) => { setPeople([{ id: "here", token: HERE, name: d.patient.name, openedAt: "" }]); setData({ here: d }); }, (e: Error) => setError(e.message));
  // The example, and the rounds played in this tab.
  useEffect(() => {
    if (route.mode === "played") {
      const sessions = readPlayed(), d: DoctorData = { patient: { name: "You" }, expiresAt: new Date(Date.now() + 7 * 864e5).toISOString(), sessions, notes: [], plan: null };
      // Somebody new, whose first round a therapist has just sat through, goes by their name.
      const who = newcomer(), theirs = who ? theirRounds(who) : [];
      setPeople([{ id: "you", token: "", name: theirs.length ? who!.name : YOU, openedAt: "" }]);
      setData({ you: theirs.length ? { ...d, sessions: theirs } : d });
    } else if (route.mode === "here") void readHere();
    else if (route.mode === "example") {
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

  // Looked at again after a while, it asks again, as the family's own page does. They may have practised since. And a family that has
  // stopped its link takes the page with it, also from a tab that has been open since last week.
  const [old, setOld] = useState<Record<string, true>>({});
  useEffect(() => {
    let last = Date.now();
    const again = () => {
      if (document.visibilityState !== "visible" || Date.now() - last < 60_000) return;
      last = Date.now();
      if (route.mode === "here") void readHere();
      if (route.mode !== "clinic") return;
      setOld(Object.fromEntries(latest.current.map((p) => [p.id, true])));
      setAway({});
      setOver({});
    };
    document.addEventListener("visibilitychange", again);
    window.addEventListener("focus", again);
    return () => { document.removeEventListener("visibilitychange", again); window.removeEventListener("focus", again); };
  }, [route.mode]);

  // Everyone else on the list, a few at a time, the open one first: the flowers and signals need the rounds, and nothing keeps them.
  const asking = useRef(new Set<string>()), here = useRef(true), [answers, setAnswers] = useState(0);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const due = route.mode === "clinic" && !key ? [...people].sort((a, b) => Number(b.id === route.who) - Number(a.id === route.who)).filter((p) => (!p.stopped || mayReturn(p)) && !over[p.id] && (!data[p.id] || old[p.id]) && !away[p.id]).map((p) => p.id).join(" ") : "";
  useEffect(() => {
    for (const id of due ? due.split(" ") : []) {
      const p = latest.current.find((x) => x.id === id);
      if (asking.current.size >= AT_ONCE) return;
      if (!p || asking.current.has(id)) continue;
      asking.current.add(id);
      // Only while they're still on the list with this link: a new one may have been opened meanwhile.
      const then = (f: () => void) => { asking.current.delete(id); if (!here.current) return; setAnswers((n) => n + 1); setOld((x) => without(x, id)); if (latest.current.some((x) => x.id === id && x.token === p.token)) f(); };
      api<DoctorData>("/doctor", { auth: p.token }).then((d) => then(() => {
        setData((x) => ({ ...x, [id]: d }));
        changeOne(id, { name: d.patient.name, expiresAt: d.expiresAt, stopped: undefined });
      }), (e: Error) => then(() => {
        if (e instanceof ApiError && e.status === 410) { changeOne(id, { stopped: true }); setOver((x) => ({ ...x, [id]: true })); setData((x) => without(x, id)); }
        else setAway((x) => ({ ...x, [id]: e.message }));          // what's there already stays until it can be asked again
      }));
    }
  }, [due, answers]); // eslint-disable-line react-hooks/exhaustive-deps

  const person = people.find((p) => p.id === route.who) ?? null, theirs = person ? data[person.id] : undefined;
  // Opening someone counts as having seen their newest round.
  useEffect(() => { if (route.mode === "clinic" && person && theirs?.sessions[0]) { tab.set(person.token); changeOne(person.id, { seen: mark(theirs.sessions[0].sessionId) }); } }, [person?.id, theirs]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (id: string) => { setError(null); setAddress(route.mode === "example" ? `#demo/${id}` : `#p/${id}`, true); setRoute({ mode: route.mode, who: id }); toTop(); };
  const toList = () => { setAddress(route.mode === "example" ? "#demo" : "", true); setRoute({ mode: route.mode, who: null }); toTop(); };
  const rename = (id: string, label: string) => changeOne(id, { label: label || undefined });
  const forget = (id: string | null) => {
    const gone = people.filter((p) => id === null || p.id === id);
    if (gone.some((p) => p.token && p.token === tab.get())) tab.set(null);
    if (gone.some((p) => p.id === gave?.id)) setGave(null);
    change((list) => (id === null ? [] : list.filter((p) => p.id !== id)));
    if (gone.some((p) => p.id === route.who)) toList();
  };

  // A page made from the rounds played in this tab. Its person joins the list at once, with the family's key beside them until it has
  // been handed over; the address is theirs from now on, so a reload finds them.
  const [made, setMade] = useState<{ id: string; name: string; key: string } | null>(null);
  const join = ({ key: theirs, token, expiresAt, name, rounds }: Parameters<ComponentProps<typeof KeepThem>["onMade"]>[0]) => {
    const r = remember(readPeople(), token, { patient: { name }, expiresAt, sessions: rounds });
    savePeople(r.people.map((p) => (p.id === r.id ? { ...p, theirs, seen: mark(rounds[0].sessionId) } : p)));
    tab.set(token);
    setPeople((list) => list.map((p) => ({ ...p, name })));
    setData((x) => ({ you: { ...x.you, sessions: rounds } }));
    setMade({ id: r.id, name, key: theirs });
    setAddress(`#p/${r.id}`);
    window.setTimeout(() => document.getElementById("hand-over-h")?.focus(), 0);
  };
  const handedOver = (id: string, theirs: string) => {
    setGave({ id, key: theirs });
    if (route.mode === "clinic") { changeOne(id, { theirs: undefined }); return; }
    savePeople(readPeople().map((p) => (p.id === id ? { ...p, theirs: undefined } : p)));
    setRoute({ mode: "clinic", who: id });
    toTop();
  };

  /** Not yet, after all: the square once more. */
  const again = () => {
    if (!gave) return;
    changeOne(gave.id, { theirs: gave.key });
    setGave(null);
    window.setTimeout(() => document.getElementById("hand-over-h")?.focus(), 0);
  };

  /** A note that was sent, and nobody knows whether it arrived. `had`: the notes there were before it. */
  const unsure = useRef<{ id: string; text: string; had: string[] } | null>(null), notesOf = useRef(data);
  notesOf.current = data;
  const actions = useMemo<PersonActions | null>(() => {
    if (!person) return null;
    const put = (change: (d: DoctorData) => DoctorData) => setData((x) => ({ ...x, [person.id]: change(x[person.id]) })), auth = person.token, real = route.mode === "clinic" || route.mode === "here";
    // What was set, and what comes next now. The example works it out here.
    const ask = async (method: "POST" | "DELETE", body: PlanForm | { stands: boolean }) => {
      const said = real ? await api<{ plan: Plan | null; standing?: Standing | null }>("/doctor/plan", { method, body, auth }) : null, now = "preset" in body ? { ...body, setAt: new Date().toISOString() } : null;
      put((d) => ({ ...d, ...(said ?? nextOf(body.stands ? (d.plan?.stands ? null : d.plan ?? null) : now, body.stands ? now : d.standing ?? null, d.sessions)) }));
    };
    return {
      savePlan: (f) => ask("POST", f),
      clearPlan: (stands) => ask("DELETE", { stands }),
      saveAmount: async (a) => {
        const amount = !a ? null : real ? (await api<{ amount: Amount }>("/doctor/amount", { method: "PUT", body: a, auth })).amount : { ...a, setAt: new Date().toISOString() };
        if (!a && real) await api("/doctor/amount", { method: "DELETE", auth });
        put((d) => ({ ...d, amount }));
      },
      sendNote: async (text) => {
        const at = new Date().toISOString(), show = (n: Note) => put((d) => ({ ...d, notes: [n, ...d.notes] }));
        if (!real) { show({ id: `n${at}`, text, createdAt: at, mine: true }); return; }
        // The last one was sent, and no answer came. It may be there all the same, and then the family would read it twice.
        if (unsure.current?.id === person.id) {
          const { notes } = await api<DoctorData>("/doctor", { auth }), there = notes.some((n) => n.mine && !unsure.current!.had.includes(n.id)) && unsure.current.text === text;
          put((d) => ({ ...d, notes }));
          unsure.current = null;
          if (there) return;
        }
        try {
          const { id, createdAt } = await api<{ id: string; createdAt: string }>("/doctor/notes", { method: "POST", body: { text }, auth });
          show({ id, text, createdAt, mine: true });
        } catch (e) {
          if (e instanceof ApiError && (e.status === 0 || e.status >= 500)) unsure.current = { id: person.id, text, had: (notesOf.current[person.id]?.notes ?? []).map((n) => n.id) };
          throw e;
        }
      },
      // Not there any more: it was taken back already, and only that answer got lost.
      takeBack: async (id) => { if (real) await api(`/doctor/notes/${id}`, { method: "DELETE", auth }).catch((e) => { if (!(e instanceof ApiError && e.status === 404)) throw e; }); put((d) => ({ ...d, notes: d.notes.filter((n) => n.id !== id) })); },
    };
  }, [person?.id, person?.token, route.mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const listed: Listed[] = people.map((p) => ({ person: { ...p, seen: seenBefore.current.get(p.id) ?? p.seen }, data: data[p.id], away: !!away[p.id] })), example = route.mode === "example", alone = route.mode === "played" || route.mode === "here", edit = alone ? null : people.find((p) => p.id === editing) ?? null, opening = !!key;
  const rail = wide && !alone && (people.length > 0 || example);
  return (
    <div className={rail ? "clinic" : "min-h-dvh"}>
      <SkipLink />
      {rail && <Rail people={listed} at={person?.id ?? null} example={example} onOpen={open} onAll={toList} onEdit={setEditing} onNew={() => setStarting(true)} onAdd={() => setAdding(true)} onForgetAll={() => forget(null)} />}
      <main id="main" tabIndex={-1} className="min-w-0 outline-none">
        <TellEveryone lang="en" />
        <div>
          {error && <div id="out" className="px-4 pt-7 sm:px-7 xl:px-10"><Alert variant="danger">{error}</Alert></div>}
          {person && theirs && actions && !opening ? (
            <PersonPage key={person.id} person={person} data={theirs} mode={route.mode} nobody={route.mode === "played" && person.name === YOU} actions={actions}
              top={made ? <HandOver name={made.name} familyKey={made.key} onDone={() => handedOver(made.id, made.key)} /> : person.theirs ? <HandOver name={callThem(person)} familyKey={person.theirs} onDone={() => handedOver(person.id, person.theirs!)} /> : gave?.id === person.id ? <HandedOver name={callThem(person)} onAgain={again} /> : route.mode === "played" ? <KeepThem onMade={join} onNobody={() => setPeople((list) => list.map((p) => ({ ...p, name: YOU })))} /> : undefined} onBack={rail || alone ? undefined : toList} onEdit={alone ? undefined : () => setEditing(person.id)} />
          ) : person && !opening ? (
            <Waiting name={callThem(person)} onBack={rail ? undefined : toList}>
              {person.stopped && (over[person.id] || !mayReturn(person)) ? <><Alert variant="danger">This link has stopped working.</Alert><p className="m-0 max-w-[60ch] text-[17px] text-muted-foreground">The family can let it work again on their page, under Therapist, or send you a new one. Either way {callThem(person)} stays in the same place on your list, with your name for them.</p>{mayReturn(person) && <Button variant="outline" onClick={() => setOver((x) => without(x, person.id))}>Try again</Button>}</> : away[person.id] ? <><Alert variant="danger">{away[person.id]}</Alert><Button variant="outline" onClick={() => setAway((x) => without(x, person.id))}>Try again</Button></> : <p role="status" className="m-0 text-[17px] text-muted-foreground">Opening…</p>}
            </Waiting>
          ) : opening ? <Waiting><p role="status" className="m-0 text-[17px] text-muted-foreground">Opening…</p></Waiting> : (
            <Home people={listed} example={example} wide={rail} onOpen={open} onEdit={setEditing} onNew={() => setStarting(true)} onKey={setKey} onForgetAll={() => forget(null)} />
          )}
        </div>
      </main>
      <NewPersonDialog open={starting} onClose={() => setStarting(false)} />
      <AddDialog open={adding} onClose={() => setAdding(false)} onOpen={setKey} />
      <EditDialog person={edit} example={example} onClose={() => setEditing(null)} onRename={rename} onForget={forget} />
    </div>
  );
}

/** No one open: the list on a phone, everyone at a glance beside it on a wide screen, and the two ways to begin with someone. */
function Home({ people, example, wide, onOpen, onEdit, onNew, onKey, onForgetAll }: { people: Listed[]; example: boolean; wide: boolean; onOpen: (id: string) => void; onEdit: (id: string) => void; onNew: () => void; onKey: (key: string) => void; onForgetAll: () => void }) {
  const any = people.length > 0, look = people.filter((w) => signalFor(w)?.look).length, count = `${look} of ${people.length} ${look === 1 ? "has" : "have"} an open reason to look today.`;
  return (
    <div className={cn("mx-auto flex flex-col gap-8 px-4 pt-6 pb-20 sm:px-7 md:pt-10", wide && any ? "max-w-[1560px] xl:px-10" : "max-w-[760px]")}>
      {!wide && <a href="/for-therapists" aria-label="Purna, for therapists" className="self-start rounded-lg no-underline"><Logo className="h-9" /></a>}
      <div>
        <h1 id="who" tabIndex={-1} className="display m-0 text-[clamp(36px,6vw,54px)] leading-[1.05] outline-none">{example ? "Example clinic" : any ? "Your people" : "See how they search at home"}</h1>
        <p id="today" aria-live="polite" className="m-0 mt-3 max-w-[56ch] text-[18px] text-muted-foreground">{!any ? (example ? "" : "Every round they play at home, search by search, on one page. No account, nothing to install.") : <>{allIn(people) ? (look ? count : "Nobody has an open reason to look today.") : `Getting everyone’s rounds: ${people.filter((w) => w.data || w.away || w.person.stopped).length} of ${people.length}.`}{example && " Four simulated players, not real people: each of them searches in a different way."}</>}</p>
      </div>
      {!example && <NextUp />}
      {any && (wide ? <Everyone people={people} onOpen={onOpen} /> : <PeopleList people={people} at={null} big onOpen={onOpen} onEdit={onEdit} />)}
      {!example && (
        <div className="grid w-full max-w-[760px] gap-3">
          <section aria-labelledby="new-h" className="on-marigold flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-[28px] p-5 sm:p-7">
            <div className="min-w-0 flex-[1_1_300px]"><h2 id="new-h" className="display m-0 text-[25px] leading-tight">Someone new, with you now?</h2><p className="m-0 mt-1.5 text-[17px] leading-normal">Play the first round together. Their page is made here, and the family gets it with one code.</p></div>
            <Button size="lg" onClick={onNew}>Start with someone new</Button>
          </section>
          <div className="on-dusk rounded-[28px] p-5 sm:p-7"><OpenLink onOpen={onKey} /><p className="m-0 mt-4 text-[16px] text-muted-foreground">A family with a page of their own makes one there, under Therapist. They choose how long it works, and can stop it at any time.</p></div>
        </div>
      )}
      {!example && !any && <div className="flex flex-wrap gap-3"><Button asChild size="lg" variant="outline"><a href="/doctor#demo">Open an example</a></Button><Button asChild size="lg" variant="ghost"><a href="/for-therapists">Purna for therapists</a></Button></div>}
      {!example && any && !wide && <div className="text-[16px] text-muted-foreground"><Kept people={people} onForgetAll={onForgetAll} /></div>}
      {example && !wide && <p className="m-0 text-[17px]"><a href="/pilot">The first pilot</a> with real people is in preparation.</p>}
    </div>
  );
}
