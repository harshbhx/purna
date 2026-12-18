import { ChevronDown, Download, Printer } from "lucide-react";
import { Fragment, useEffect, useMemo, useState, type FormEvent } from "react";
import { AppHeader } from "@/components/purna/app-header";
import { Replay } from "@/components/purna/replay";
import { TrendChart } from "@/components/purna/trend-chart";
import { AttentionOverTime } from "@/components/purna/attention-over-time";
import CountUp from "@/components/reactbits/CountUp";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { api, takeFragment } from "@/lib/api";
import { toCsv } from "@/lib/csv";
import { fix, fmtDate, titleCase } from "@/lib/format";
import { BELL_WORDS, COMFORT_WORDS, CUE_WORDS, dayToDay, measures, patientSide, PLAYED_KEY, progress, sessionSide, soundCheckLine, therapistRows } from "@/lib/session";
import { SummarySheet } from "@/components/purna/summary-sheet";
import { LookChart } from "@/components/purna/look-chart";
import { briefOf, chooseNext, HINT_DELAYS, PRESET_CHOICES, suggestNext } from "../../../../Assets/Scripts/Core/Next";
import { absoluteCoc } from "../../../../Assets/Scripts/Core/Metrics";
import { ReferenceCard } from "@/components/purna/reference-card";
import type { DoctorData, Note, Plan, SessionJson } from "@/lib/types";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { SkipLink } from "@/components/purna/skip-link";
import { termLinker } from "@/lib/terms";

const TOKEN_KEY = "purna.doctorToken";
/** /doctor#demo: the same view filled with the labelled demo sessions, so anyone (judges included) can see it. */
const isDemo = () => typeof location !== "undefined" && (location.hash === "#demo" || location.hash === "#played");
/** /doctor#played: the sessions you played on /play in this tab, shown as a therapist would see them. */
const isPlayed = () => typeof location !== "undefined" && location.hash === "#played";

function playedSessions(): SessionJson[] {
  try { return JSON.parse(sessionStorage.getItem(PLAYED_KEY) || "[]") as SessionJson[]; } catch { return []; }
}

function readToken(): string | null {
  if (isDemo()) return null;
  const t = takeFragment("t");
  try {
    if (t) sessionStorage.setItem(TOKEN_KEY, t);
    return t ?? sessionStorage.getItem(TOKEN_KEY);
  } catch { return t; }
}

const COLS: [string, (s: SessionJson) => string][] = [
  ["Date", (s) => new Date(s.startedAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })],
  ["Level", (s) => titleCase(s.settings.preset)],
  ["Side", (s) => (sessionSide(s) === "R" ? "Right" : "Left")],
  ["Left", (s) => `${s.near.leftHits}/${s.near.leftTotal}`],
  ["Right", (s) => `${s.near.rightHits}/${s.near.rightTotal}`],
  ["CoC", (s) => fix(s.near.coc)],
  ["|CoC|", (s) => fix(absoluteCoc(s.near.coc))],
  ["Ego asym", (s) => fix(s.near.egoAsym)],
  ["Allo asym", (s) => String(s.near.alloAsym)],
  ["Chip L/R", (s) => `${s.near.fpChipLeft}/${s.near.fpChipRight}`],
  ["Best r", (s) => fix(s.near.bestR)],
  ["Crossings", (s) => String(s.near.crossings)],
  ["Revisits", (s) => String(s.near.revisits)],
  ["Hints", (s) => String(s.cues.hint1 + s.cues.hint2)],
  ["Max left", (s) => s.head.maxLeftDeg.toFixed(0) + "°"],
  ["Time left", (s) => Math.round(s.head.pctTimeLeft * 100) + "%"],
  ["Slips", (s) => String(s.near.possibleSlips ?? 0)],
  ["Line halving", (s) => (s.bisection && s.bisection.meanDevPct !== null ? (s.bisection.meanDevPct > 0 ? "+" : "") + s.bisection.meanDevPct.toFixed(0) + "%" : "–")],
  ["Felt", (s) => (s.comfort ? COMFORT_WORDS[s.comfort] : "–")],
];

const GLOSSARY: [string, string][] = [
  ["CoC", "Centre of Cancellation, −1 to +1. Positive means the finds sat mostly on the right."],
  ["|CoC|", "Absolute Centre of Cancellation, 0 to 1: how far from the middle the finds sat, either way. Read it with the CoC: a large value toward the side away from the neglected one may be overcompensation."],
  ["Ego asym", "Right minus left hits over all hits. Positive: the left of the person’s own space is missed; negative: the right."],
  ["Allo asym", "Chipped diyas lit with the gap on the left, minus on the right. Positive: the left of each object is missed; negative: the right."],
  ["Best r", "How orderly the search was, from 0 to 1."],
  ["Slips", "Chipped items pinched within a second of, and next to, the one lit before: maybe the hand, not attention. Check the replay."],
  ["Line halving", "Mean deviation of the marked middles from the true middles, % of half the line; + is right. Left neglect tends to mark right."],
  ["Felt", "The one-tap check after the session: fine, tired or dizzy."],
];

export function Doctor() {
  const reduce = useReducedMotion();
  const [demo] = useState(isDemo);
  const [token] = useState(readToken);
  const [data, setData] = useState<DoctorData | null>(null);
  const [error, setError] = useState<string | null>(token || demo ? null : "This link is missing its key. Ask the family to copy it again.");
  const [notes, setNotes] = useState<Note[]>([]);
  const [note, setNote] = useState("");
  const [noteMsg, setNoteMsg] = useState<{ kind: "success" | "danger"; text: string } | null>(null);
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const [plan, setPlan] = useState<Plan | null>(null);
  const explain = termLinker(new Set<string>(["centre-of-cancellation"]));
  type PlanForm = { preset: Plan["preset"]; hintDelayS: number; side: "L" | "R"; cueMode: NonNullable<Plan["cueMode"]>; adaptiveDelay: boolean; bellVolume: NonNullable<Plan["bellVolume"]>; feedback: NonNullable<Plan["feedback"]> };
  const [planForm, setPlanForm] = useState<PlanForm | null>(null);
  const [planMsg, setPlanMsg] = useState<{ kind: "success" | "danger"; text: string } | null>(null);

  useEffect(() => {
    if (!demo) return;
    const played = isPlayed() ? playedSessions() : [];
    (played.length ? Promise.resolve(played) : fetch("/demo/sessions.json").then((r) => r.json() as Promise<SessionJson[]>))
      .then((ss) => {
        const sessions = ss.slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));
        const notes: Note[] = played.length ? [] : [{ id: "demo", text: "Example note: a good week. The left side is coming back; keep the 6 s hints.", createdAt: sessions[0]?.startedAt ?? new Date().toISOString() }];
        setData({ patient: { name: played.length ? "You" : "Papa" }, expiresAt: new Date(Date.now() + 7 * 864e5).toISOString(), sessions, notes });
        setNotes(notes);
        if (sessions[0]) setOpenIds(new Set([sessions[0].sessionId]));
      })
      .catch(() => setError("The example couldn't load. Refresh to try again."));
  }, [demo]);

  useEffect(() => {
    if (!token) return;
    api<DoctorData>("/doctor", { auth: token })
      .then((d) => { setData(d); setNotes(d.notes); setPlan(d.plan ?? null); if (d.sessions[0]) setOpenIds(new Set([d.sessions[0].sessionId])); })
      .catch((e) => setError((e as Error).message));
  }, [token]);

  const prog = useMemo(() => (data ? progress(data.sessions) : null), [data]);

  async function sendNote(e: FormEvent) {
    e.preventDefault();
    const text = note.trim();
    if (!text) return setNoteMsg({ kind: "danger", text: "Write a note first." });
    try {
      await api("/doctor/notes", { method: "POST", body: { text }, auth: token });
      setNote("");
      setNoteMsg({ kind: "success", text: "Saved. The family will see it on their page." });
      const d = await api<DoctorData>("/doctor", { auth: token });
      setNotes(d.notes);
    } catch (x) { setNoteMsg({ kind: "danger", text: (x as Error).message }); }
  }

  const PRESET_LABEL: Record<string, string> = { easy: "Easy", standard: "Standard", hard: "Hard", dense: "Dense", challenge: "Challenge" };
  const suggested = data && data.sessions.length ? suggestNext(data.sessions.slice(0, 3).map(briefOf)) : null;
  // The latest sound check, if any session had one, suggests how the hint should reach the person.
  const lastCheck = data ? data.sessions.find((x) => x.soundCheck) : undefined;
  const form: PlanForm = planForm ?? (plan
    ? { preset: plan.preset, hintDelayS: plan.hintDelayS, side: plan.side === "R" ? "R" : "L", cueMode: plan.cueMode ?? "both", adaptiveDelay: plan.adaptiveDelay !== false, bellVolume: plan.bellVolume ?? "normal", feedback: plan.feedback ?? "replay" }
    : {
        preset: (suggested?.preset ?? "standard") as Plan["preset"], hintDelayS: suggested?.hintDelayS ?? 6, side: (data ? patientSide(data.sessions) : "L") as "L" | "R",
        cueMode: lastCheck?.soundCheck?.suggested ?? "both", adaptiveDelay: true, bellVolume: "normal", feedback: "replay",
      });

  async function savePlan(e: FormEvent) {
    e.preventDefault();
    setPlanMsg(null);
    const words = `${PRESET_LABEL[form.preset]}, ${CUE_WORDS[form.cueMode].toLowerCase()}${form.cueMode !== "light" && form.bellVolume !== "normal" ? ` (${form.bellVolume} bell)` : ""}, hint after ${form.hintDelayS} s${form.adaptiveDelay ? " adapting to their pace" : ""}, ${form.side === "R" ? "right" : "left"} side${form.feedback === "simple" ? ", simple feedback" : ""}`;
    if (demo) {
      setPlan({ ...form, setAt: new Date().toISOString() });
      setPlanMsg({ kind: "success", text: `Example only, not saved: the glasses would load ${words} next time.` });
      return;
    }
    try {
      const r = await api<{ plan: Plan }>("/doctor/plan", { method: "POST", body: form, auth: token });
      setPlan(r.plan);
      setPlanMsg({ kind: "success", text: `Saved. The glasses will load ${words} for the next session.` });
    } catch (x) { setPlanMsg({ kind: "danger", text: (x as Error).message }); }
  }

  async function clearPlan() {
    setPlanMsg(null);
    try {
      if (!demo) await api("/doctor/plan", { method: "DELETE", auth: token });
      setPlan(null);
      setPlanForm(null);
      setPlanMsg({ kind: "success", text: "Cleared. The glasses will suggest the next step themselves." });
    } catch (x) { setPlanMsg({ kind: "danger", text: (x as Error).message }); }
  }

  /** Prints only the one-page report: it's drawn just for printing, then removed. "Save as PDF" in the print
   *  dialog makes the PDF. */
  const [printing, setPrinting] = useState(false);
  function printSummary() { setPrinting(true); }
  useEffect(() => {
    if (!printing) return;
    document.body.classList.add("printing-summary");
    const done = () => { document.body.classList.remove("printing-summary"); window.removeEventListener("afterprint", done); setPrinting(false); };
    window.addEventListener("afterprint", done);
    // print() returns once the dialog closes; afterprint covers browsers where it returns early.
    const t = window.setTimeout(() => { window.print(); done(); }, 80);
    return () => window.clearTimeout(t);
  }, [printing]);

  function downloadCsv() {
    if (!data) return;
    const blob = new Blob([toCsv(data.sessions)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `purna-${data.patient.name.replace(/[^\w-]+/g, "_")}.csv`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  const [skipTired, setSkipTired] = useState(false);
  const trendSessions = data ? data.sessions.filter((s) => !(skipTired && (s.comfort === "tired" || s.comfort === "dizzy"))) : [];
  const anyTired = data ? data.sessions.some((s) => s.comfort === "tired" || s.comfort === "dizzy") : false;
  const points = data ? trendSessions.slice().reverse().map((s) => ({ date: s.startedAt, left: s.near.leftTotal ? s.near.leftHits / s.near.leftTotal : null, right: s.near.rightTotal ? s.near.rightHits / s.near.rightTotal : null })) : [];
  const side = data ? patientSide(data.sessions) : "L";
  const band = dayToDay(points.map((p) => (side === "R" ? p.right : p.left)));
  const cocs = data ? data.sessions.map((s) => s.near.coc) : [];
  const earlierCocs = cocs.slice(1).filter((c): c is number => c !== null);

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <SkipLink />
      <AppHeader>
        <Badge variant="outline" className="hidden sm:inline-flex">{demo ? "Example therapist view" : "Therapist view, read only"}</Badge>
        {data && data.sessions.length > 0 && <Button variant="outline" size="sm" onClick={downloadCsv}><Download />Download CSV</Button>}
        {data && data.sessions.length > 0 && <Button id="print-summary" variant="outline" size="sm" onClick={printSummary}><Printer />Print or save as PDF</Button>}
      </AppHeader>
      {data && printing && <SummarySheet name={data.patient.name} sessions={data.sessions} plan={plan} notes={notes} note={isPlayed() && playedSessions().length > 0 ? "Played in a web browser at purna.byharsh.cv/play, not on the glasses." : demo ? "Example: simulated sessions, not a real person." : undefined} />}
      <main id="main" tabIndex={-1} className="outline-none mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-5 md:py-10">
        {error && <div id="out"><Alert variant="danger">{error}</Alert></div>}
        {demo && data && <Alert id="demo-banner" variant="warn">{data.patient.name === "You" ? "Your sessions from Try the table, kept only in this browser tab. Nothing was sent anywhere." : "Example: simulated sessions from Purna’s test players, not a real person. Saving notes is switched off here."}</Alert>}
        {!error && !data && <p className="text-muted-foreground">Loading…</p>}
        {data && (
          <div id="view" className="flex flex-col gap-6">
            <div>
              <h1 className="m-0 text-[32px] font-semibold tracking-[-0.03em] md:text-[40px]">{data.patient.name}: Purna practice</h1>
              <p className="m-0 mt-2 text-muted-foreground">Practice results from SPECS glasses, not a diagnostic test. This link works until {fmtDate(data.expiresAt, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}.</p>
            </div>

            {data.sessions.length > 0 && (() => {
              const next = chooseNext(data.sessions.slice(0, 3).map(briefOf), plan);
              return (
                <p id="next-step" className="m-0 rounded-2xl border border-border bg-card px-4 py-3 text-[14.5px] leading-relaxed">
                  <span className="font-semibold">{plan ? "The glasses will load next: " : "The glasses will suggest next: "}</span>{plan ? next.reason.replace("Set by your therapist", "Set by you") : next.reason}{" "}
                  <span className="text-muted-foreground">{plan ? "The family can still change it on the setup panel." : <><a href="#plan-form">Set the next session yourself</a>, or leave it to the glasses.</>}</span>
                </p>
              );
            })()}

            {prog && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { l: `${prog.side === "R" ? "Right" : "Left"} side found`, a: Math.round(prog.left[0] * 100), b: Math.round(prog.left[1] * 100), suf: "%", d: 0, sub: `first ${prog.k} sessions vs last ${prog.k}` },
                  { l: "Centre of Cancellation", a: prog.coc[0], b: prog.coc[1], suf: "", d: 2, sub: "0 is balanced; positive leans right" },
                  { l: "Hints per session", a: prog.hints[0], b: prog.hints[1], suf: "", d: 1, sub: `first ${prog.k} vs last ${prog.k}` },
                  { l: "Sessions", a: null, b: data.sessions.length, suf: "", d: 0, sub: `${fmtDate(data.sessions[data.sessions.length - 1].startedAt)} to ${fmtDate(data.sessions[0].startedAt)}` },
                ].map((t) => (
                  <Card key={t.l}><CardContent>
                    <p className="m-0 text-[13px] text-muted-foreground">{t.l}</p>
                    <p className="m-0 mt-1.5 text-[26px] font-semibold tracking-[-0.02em] tabular-nums">
                      {t.a !== null && <>{t.a.toFixed(t.d)}{t.suf} → </>}
                      {reduce ? t.b.toFixed(t.d) : <CountUp to={Number(t.b.toFixed(t.d))} decimals={t.d} duration={1.2} />}{t.suf}
                    </p>
                    <p className="m-0 mt-1 text-[13px] text-muted-foreground">{t.sub}</p>
                  </CardContent></Card>
                ))}
              </div>
            )}

            <Card className="overflow-hidden">
                  <CardHeader><CardTitle>Sessions</CardTitle></CardHeader>
                  <div className="pt-3">
                    {data.sessions.length ? (
                      <Table id="table" label="Every session, scrolls sideways">
                        <TableCaption>Every session, newest first</TableCaption>
                        <TableHeader><TableRow>{COLS.map(([h]) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
                        <TableBody>{data.sessions.map((s) => <TableRow key={s.sessionId}>{COLS.map(([h, f]) => <TableCell key={h}>{f(s)}</TableCell>)}</TableRow>)}</TableBody>
                      </Table>
                    ) : <p className="px-5 pb-5 text-muted-foreground">No sessions yet.</p>}
                  </div>
                </Card>
            <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
              <div className="flex min-w-0 flex-col gap-6">
                <Card>
                  <CardHeader><CardTitle>Share of diyas found, per side</CardTitle><CardDescription>Solid: left. Dashed: right.{side === "R" ? " This person practises for the right side." : ""}</CardDescription></CardHeader>
                  <CardContent id="trend" className="pt-3">
                    {anyTired && (
                      <label className="mb-3 flex min-h-6 items-center gap-2 py-1 text-[14px]">
                        <input id="skip-tired" type="checkbox" className="size-4 accent-[var(--flame)]" checked={skipTired} onChange={(ev) => setSkipTired(ev.target.checked)} />
                        Leave out sessions that felt tired or dizzy
                      </label>
                    )}
                    {points.length ? <TrendChart points={points} band={band} bandSide={side} /> : <p className="m-0 text-muted-foreground">No sessions yet.</p>}
                    {band && <p id="band-note" className="m-0 mt-2 text-[13px] text-muted-foreground">Shaded: {data!.patient.name}’s usual change from one session to the next (±{Math.round(band.spread * 100)} points). A change inside it may be chance.</p>}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>Where the time went</CardTitle><CardDescription>Seconds to find a diya in each third of the table. A long left bar means the left took longer to search.</CardDescription></CardHeader>
                  <CardContent id="look" className="pt-3"><LookChart sessions={data!.sessions} /></CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>Attention map over time</CardTitle><CardDescription>Where the head pointed, one row per session, oldest at the top. A row that warms toward the {side === "R" ? "right" : "left"} means more searching there.</CardDescription></CardHeader>
                  <CardContent className="pt-3"><AttentionOverTime sessions={data!.sessions} side={side} /></CardContent>
                </Card>
                <ReferenceCard latestCoc={cocs[0] ?? null} earlierCoc={earlierCocs.length ? earlierCocs.reduce((a, b) => a + b, 0) / earlierCocs.length : null} />
                <section aria-labelledby="replays-h" className="flex flex-col gap-3">
                  <h2 id="replays-h" className="m-0 text-[17px] font-semibold">Session replays</h2>
                  {data.sessions.slice(0, 20).map((s) => {
                    const isOpen = openIds.has(s.sessionId);
                    return (
                      <Collapsible key={s.sessionId} open={isOpen} onOpenChange={(o) => setOpenIds((prev) => { const n = new Set(prev); o ? n.add(s.sessionId) : n.delete(s.sessionId); return n; })}>
                        <Card>
                          <CollapsibleTrigger className="group flex w-full items-center justify-between gap-4 px-5 py-4 text-left">
                            <span><span className="block text-[13px] text-muted-foreground">{new Date(s.startedAt).toLocaleString()}</span><span className="text-[15px]">{s.summary}</span></span>
                            <ChevronDown className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <div className="grid grid-cols-1 gap-5 border-t border-border p-5 md:grid-cols-[1.2fr_1fr]">
                              <Replay session={s} animate={false} />
                              <div className="flex min-w-0 flex-col gap-3">
                                <div className="grid grid-cols-2 gap-2">{measures(s).map((m) => <div key={m.label} className="rounded-xl border border-border p-2.5"><p className="m-0 text-[12px] text-muted-foreground">{m.label}</p><p className="m-0 mt-0.5 text-[14px] font-medium">{m.value}</p></div>)}</div>
                                <dl className="m-0 grid grid-cols-[minmax(0,max-content)_minmax(0,1fr)] gap-x-4 gap-y-1 text-[13px] [overflow-wrap:anywhere]">{therapistRows(s).map(([k, v]) => <Fragment key={k}><dt className="text-muted-foreground">{k}</dt><dd className="m-0 tabular-nums">{v}</dd></Fragment>)}</dl>
                              </div>
                            </div>
                          </CollapsibleContent>
                        </Card>
                      </Collapsible>
                    );
                  })}
                </section>
              </div>

              <aside className="flex flex-col gap-6">
                <Card className="no-print">
                  <CardHeader><CardTitle>Set the next session</CardTitle><CardDescription>The glasses load it on the setup panel next time, once. The family can still change it.</CardDescription></CardHeader>
                  <CardContent className="pt-3">
                    <form id="plan-form" onSubmit={savePlan} className="flex flex-col gap-4">
                      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                        <legend className="mb-2 text-[14px] font-medium">Level</legend>
                        <p className="m-0 text-[12.5px] text-muted-foreground">Dense: 20 smaller lamps each kind, for a finer Centre of Cancellation. Challenge: Dense's table plus drifting lamps first and a hint wait of at least 10 s, for someone who finds everything on Hard.</p>
                        <div className="seg">
                          {PRESET_CHOICES.map((p) => (
                            <label key={p}><input type="radio" name="plan-preset" value={p} checked={form.preset === p} onChange={() => setPlanForm({ ...form, preset: p as Plan["preset"], hintDelayS: p === "challenge" ? 10 : form.hintDelayS })} /><span>{PRESET_LABEL[p]}</span></label>
                          ))}
                        </div>
                      </fieldset>
                      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                        <legend className="mb-2 text-[14px] font-medium">Hint after</legend>
                        <div className="seg">
                          {HINT_DELAYS.map((d) => (
                            <label key={d}><input type="radio" name="plan-delay" value={d} checked={form.hintDelayS === d} disabled={form.preset === "challenge" && d < 10} onChange={() => setPlanForm({ ...form, hintDelayS: d })} /><span>{d} s</span></label>
                          ))}
                        </div>
                      </fieldset>
                      <label className="flex items-start gap-3 text-[14px] leading-relaxed">
                        <input id="plan-adaptive" type="checkbox" className="mt-1 size-4 accent-[var(--flame)]" checked={form.adaptiveDelay} onChange={(ev) => setPlanForm({ ...form, adaptiveDelay: ev.target.checked })} />
                        <span><span className="font-medium">Adapt the wait to their pace.</span> Starts at the time above, then follows how quickly they find things on their own (between half and double). Every wait is logged.</span>
                      </label>
                      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                        <legend className="mb-1 text-[14px] font-medium">Hint given by</legend>
                        <p className="m-0 mb-1.5 text-[13px] text-muted-foreground">Neglect can affect hearing too; a bell may then point the wrong way. {lastCheck ? `Last sound check: ${soundCheckLine(lastCheck)}.` : "The sound check on the glasses suggests one."}</p>
                        <div className="seg">
                          {(["both", "sound", "light"] as const).map((m) => (
                            <label key={m}><input type="radio" name="plan-cue" value={m} checked={form.cueMode === m} onChange={() => setPlanForm({ ...form, cueMode: m })} /><span>{CUE_WORDS[m]}</span></label>
                          ))}
                        </div>
                      </fieldset>
                      {form.cueMode !== "light" && (
                        <fieldset id="plan-bell" className="m-0 flex flex-col gap-2 border-0 p-0">
                          <legend className="mb-2 text-[14px] font-medium">Bell loudness</legend>
                          <div className="seg">
                            {(["soft", "normal", "loud"] as const).map((v) => (
                              <label key={v}><input type="radio" name="plan-bell" value={v} checked={form.bellVolume === v} onChange={() => setPlanForm({ ...form, bellVolume: v })} /><span>{BELL_WORDS[v]}</span></label>
                            ))}
                          </div>
                        </fieldset>
                      )}
                      <fieldset id="plan-feedback" className="m-0 flex flex-col gap-2 border-0 p-0">
                        <legend className="mb-1 text-[14px] font-medium">At the end, they see</legend>
                        <p className="m-0 mb-1.5 text-[13px] text-muted-foreground">With severe neglect the replay's {form.side === "R" ? "right" : "left"} side may be missed too. Simple shows one plain line about what they found. You still get every number here.</p>
                        <div className="seg">
                          {(["replay", "simple"] as const).map((v) => (
                            <label key={v}><input type="radio" name="plan-feedback" value={v} checked={form.feedback === v} onChange={() => setPlanForm({ ...form, feedback: v })} /><span>{v === "replay" ? "The replay" : "One plain line"}</span></label>
                          ))}
                        </div>
                      </fieldset>
                      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                        <legend className="mb-2 text-[14px] font-medium">Neglected side</legend>
                        <div className="seg">
                          {(["L", "R"] as const).map((sd) => (
                            <label key={sd}><input type="radio" name="plan-side" value={sd} checked={form.side === sd} onChange={() => setPlanForm({ ...form, side: sd })} /><span>{sd === "L" ? "Left" : "Right"}</span></label>
                          ))}
                        </div>
                      </fieldset>
                      {planMsg && <Alert variant={planMsg.kind}>{planMsg.text}</Alert>}
                      <div className="flex flex-wrap gap-2">
                        <Button type="submit">{plan ? "Update next session" : "Set next session"}</Button>
                        {plan && <Button type="button" variant="outline" onClick={clearPlan}>Clear</Button>}
                      </div>
                    </form>
                  </CardContent>
                </Card>
                {!demo && <Card className="no-print">
                  <CardHeader><CardTitle>Note for the family</CardTitle></CardHeader>
                  <CardContent className="pt-3">
                    <form id="note-form" onSubmit={sendNote} className="flex flex-col gap-3">
                      <Label htmlFor="note">Add a note for the family</Label>
                      <Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="e.g. Good effort. Try hint delay 4 s next week." />
                      {noteMsg && <Alert variant={noteMsg.kind}>{noteMsg.text}</Alert>}
                      <Button type="submit">Save note</Button>
                    </form>
                  </CardContent>
                </Card>}
                <Card>
                  <CardHeader><CardTitle>Notes</CardTitle></CardHeader>
                  <CardContent id="notes" className="flex flex-col gap-3 pt-3">
                    {notes.length ? notes.map((n) => (
                      <div key={n.id} className="note border-l-2 border-flame pl-3 text-[14px] leading-relaxed whitespace-pre-wrap"><span className="block text-[12px] text-muted-foreground">{fmtDate(n.createdAt, { day: "numeric", month: "long", year: "numeric" })}</span>{n.text}</div>
                    )) : <p className="m-0 text-[14px] text-muted-foreground">No notes yet.</p>}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>What the measures mean</CardTitle></CardHeader>
                  <CardContent className="pt-3">
                    <dl className="m-0 flex flex-col gap-3">{GLOSSARY.map(([k, v]) => <div key={k}><dt className="text-[14px] font-semibold">{k}</dt><dd className="m-0 mt-0.5 text-[13px] leading-relaxed text-muted-foreground">{explain(v)}</dd></div>)}</dl>
                    <p className="m-0 mt-4 text-[13px]"><a href="/docs#measures">Definitions and formulas</a> · <a href="/docs#glossary">Glossary</a></p>
                  </CardContent>
                </Card>
              </aside>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
