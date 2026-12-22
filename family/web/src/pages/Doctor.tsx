import { ChevronDown, Download, Printer } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AppHeader } from "@/components/purna/app-header";
import { Replay } from "@/components/purna/replay";
import { TrendChart } from "@/components/purna/trend-chart";
import { AttentionOverTime } from "@/components/purna/attention-over-time";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { api, takeFragment } from "@/lib/api";
import { toCsv } from "@/lib/csv";
import { fix, fmtDate, fmtWhen, titleCase } from "@/lib/format";
import { answer, BELL_WORDS, COMFORT_WORDS, CUE_WORDS, dayToDay, measures, patientSide, playedOn, readPlayed, sessionSide, soundCheckLine, therapistRows } from "@/lib/session";
import { SummarySheet } from "@/components/purna/summary-sheet";
import { LookChart } from "@/components/purna/look-chart";
import { briefOf, chooseNext, HINT_DELAYS, PRESET_CHOICES, suggestNext } from "../../../../Assets/Scripts/Core/Next";
import { absoluteCoc } from "../../../../Assets/Scripts/Core/Metrics";
import { ReferenceCard } from "@/components/purna/reference-card";
import type { DoctorData, Note, Plan, SessionJson } from "@/lib/types";
import { SkipLink } from "@/components/purna/skip-link";
import { cn } from "@/lib/utils";
import { termLinker } from "@/lib/terms";

const TOKEN_KEY = "purna.doctorToken";
/** /doctor#demo: the same view filled with the labelled demo sessions, so anyone can see it. */
const isDemo = () => typeof location !== "undefined" && (location.hash === "#demo" || location.hash === "#played");
/** /doctor#played: the sessions you played on /play in this tab, shown as a therapist would see them. */
const isPlayed = () => typeof location !== "undefined" && location.hash === "#played";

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
  ["Broken L/R", (s) => `${s.near.fpChipLeft}/${s.near.fpChipRight}`],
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
  ["Allo asym", "Broken ones touched with the gap on the left, minus those with the gap on the right. Positive: the left of each object is missed; negative: the right."],
  ["Best r", "How orderly the search was, from 0 to 1."],
  ["Max left, Time left", "The furthest they turned to the left, and the share of the time they were turned left: the head on glasses or a headset, the view on a screen."],
  ["Slips", "Broken ones touched within a second of, and next to, the one lit before: maybe the hand, not attention. Check the search."],
  ["Line halving", "Mean deviation of the marked middles from the true middles, % of half the line; + is right. Left neglect tends to mark right."],
  ["Felt", "The one-tap check after the session: fine, tired or dizzy."],
];

export function Doctor() {
  const [demo] = useState(isDemo);
  const [token] = useState(readToken);
  const [data, setData] = useState<DoctorData | null>(null);
  const [error, setError] = useState<string | null>(token || demo ? null : "This link is missing its key. Ask the family to copy it again.");
  const [notes, setNotes] = useState<Note[]>([]);
  const [note, setNote] = useState("");
  const [noteMsg, setNoteMsg] = useState<{ kind: "success" | "danger"; text: string } | null>(null);
  const [open, setOpen] = useState<SessionJson | null>(null);
  const [choosing, setChoosing] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const explain = termLinker(new Set<string>(["centre-of-cancellation"]));
  type PlanForm = { preset: Plan["preset"]; hintDelayS: number; side: "L" | "R"; cueMode: NonNullable<Plan["cueMode"]>; adaptiveDelay: boolean; bellVolume: NonNullable<Plan["bellVolume"]>; feedback: NonNullable<Plan["feedback"]> };
  const [planForm, setPlanForm] = useState<PlanForm | null>(null);
  const [planMsg, setPlanMsg] = useState<{ kind: "success" | "danger"; text: string } | null>(null);

  useEffect(() => {
    if (!demo) return;
    const played = isPlayed() ? readPlayed() : [];
    (played.length ? Promise.resolve(played) : fetch("/demo/sessions.json").then((r) => r.json() as Promise<SessionJson[]>))
      .then((ss) => {
        const sessions = ss.slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));
        const notes: Note[] = played.length ? [] : [{ id: "demo", text: "Example note: a good week. The left side is coming back; keep the 6 s hints.", createdAt: sessions[0]?.startedAt ?? new Date().toISOString() }];
        setData({ patient: { name: played.length ? "You" : "Papa" }, expiresAt: new Date(Date.now() + 7 * 864e5).toISOString(), sessions, notes });
        setNotes(notes);
      })
      .catch(() => setError("The example couldn't load. Refresh to try again."));
  }, [demo]);

  useEffect(() => {
    if (!token) return;
    api<DoctorData>("/doctor", { auth: token })
      .then((d) => { setData(d); setNotes(d.notes); setPlan(d.plan ?? null); })
      .catch((e) => setError((e as Error).message));
  }, [token]);

  const said = useMemo(() => (data ? answer(data.sessions, data.patient.name) : null), [data]);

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
      setPlanMsg({ kind: "success", text: `Example only, not saved. The next session would be ${words}.` });
      return;
    }
    try {
      const r = await api<{ plan: Plan }>("/doctor/plan", { method: "POST", body: form, auth: token });
      setPlan(r.plan);
      setPlanMsg({ kind: "success", text: `Saved. The next session will be ${words}.` });
    } catch (x) { setPlanMsg({ kind: "danger", text: (x as Error).message }); }
  }

  async function clearPlan() {
    setPlanMsg(null);
    try {
      if (!demo) await api("/doctor/plan", { method: "DELETE", auth: token });
      setPlan(null);
      setPlanForm(null);
      setChoosing(false);
      setPlanMsg({ kind: "success", text: "Cleared. Purna will suggest the next session itself." });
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
  const latest = data?.sessions[0], next = data && latest ? chooseNext(data.sessions.slice(0, 3).map(briefOf), plan) : null;
  const earlierCocs = cocs.slice(1).filter((c): c is number => c !== null);

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <SkipLink />
      <AppHeader>
        <Badge variant="outline" className="hidden sm:inline-flex">{demo ? "Example therapist view" : "Therapist view, read only"}</Badge>
        {data && data.sessions.length > 0 && <Button variant="outline" size="sm" onClick={downloadCsv}><Download />Download CSV</Button>}
        {data && data.sessions.length > 0 && <Button id="print-summary" variant="outline" size="sm" onClick={printSummary}><Printer />Print or save as PDF</Button>}
      </AppHeader>
      {data && printing && <SummarySheet name={data.patient.name} sessions={data.sessions} plan={plan} notes={notes} source={demo && data.patient.name !== "You" ? "Simulated players" : undefined} note={isPlayed() && readPlayed().length > 0 ? "Played in this browser at purna.byharsh.cv." : demo ? "Example: simulated sessions, not a real person." : undefined} />}
      <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-[1240px] flex-1 flex-col gap-7 px-5 py-8 outline-none md:px-10 md:py-12">
        {error && <div id="out"><Alert variant="danger">{error}</Alert></div>}
        {demo && data && <Alert id="demo-banner" variant="warn">{data.patient.name === "You" ? "The rounds you played in this browser tab, the way a therapist would see them. Nothing was sent to show this." : "An example: rounds by simulated players, not a real person. Notes and choices here aren’t saved."}</Alert>}
        {!error && !data && <p className="text-muted-foreground">Loading…</p>}
        {data && said && (
          <div id="view" className="flex flex-col gap-8">
            <div className="max-w-[60rem]">
              <div className="flex flex-wrap items-baseline gap-x-2.5 text-[19px] leading-snug text-muted-foreground">
                <h1 className="m-0 text-[length:inherit] font-semibold tracking-normal text-foreground">{data.patient.name}: Purna practice</h1>
                {data.sessions.length > 0 && <span id="span">{data.sessions.length} session{data.sessions.length === 1 ? "" : "s"}{data.sessions.length > 1 && <>, {fmtDate(data.sessions[data.sessions.length - 1].startedAt)} to {fmtDate(data.sessions[0].startedAt)}</>}</span>}
              </div>
              <p id="answer" className="display m-0 mt-2 text-[clamp(29px,3.7vw,46px)] leading-[1.12] text-balance">{said.line}</p>
              <p className="m-0 mt-3 text-[17px] text-muted-foreground">{said.why}</p>
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_370px]">
              <div className="flex min-w-0 flex-col gap-6">
                <Card>
                  <CardHeader><CardTitle>Found on each side</CardTitle><CardDescription className="text-[15px]">Solid: left. Dashed: right.{side === "R" ? " This person practises for the right side." : ""}</CardDescription></CardHeader>
                  <CardContent id="trend" className="pt-3">
                    {anyTired && (
                      <label className="mb-3 flex min-h-6 items-center gap-2.5 py-1 text-[15.5px]">
                        <input id="skip-tired" type="checkbox" className="size-5 accent-[var(--primary)]" checked={skipTired} onChange={(ev) => setSkipTired(ev.target.checked)} />
                        Leave out sessions that felt tired or dizzy
                      </label>
                    )}
                    {points.length ? <TrendChart points={points} band={band} bandSide={side} /> : <p className="m-0 text-muted-foreground">No sessions yet.</p>}
                    {band && <p id="band-note" className="m-0 mt-2 text-[15px] text-muted-foreground">Shaded: {data.patient.name}’s usual change from one session to the next (±{Math.round(band.spread * 100)} points). A change inside it may be chance.</p>}
                  </CardContent>
                </Card>
                {latest && (
                  <Card id="latest">
                    <CardHeader className="flex-row flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><CardTitle>Latest session</CardTitle><span className="text-[15px] text-muted-foreground">{fmtWhen(latest.startedAt)}, {PRESET_LABEL[latest.settings.preset] ?? latest.settings.preset}{playedOn(latest) === "glasses" ? "" : `, on a ${playedOn(latest) === "headset" ? "headset" : "screen"}`}</span></CardHeader>
                    <CardContent className="pt-3"><OneSession s={latest} /></CardContent>
                  </Card>
                )}
              </div>
              <aside className={cn("flex flex-col gap-6", !choosing && !plan && !planMsg && "lg:sticky lg:top-6")}>
                <Card className="no-print">
                  <CardHeader><CardTitle>Next session</CardTitle></CardHeader>
                  <CardContent className="pt-2">
                    {next && <p id="next-step" className="m-0 text-[17px] leading-normal">{plan ? next.reason.replace("Set by your therapist", "Set by you") : `Purna suggests: ${next.reason}`}</p>}
                    <p className="m-0 mt-2 text-[15px] text-muted-foreground">{plan ? "It’s waiting for their next round. The family can still change it." : "Leave it to Purna, or choose it yourself. It’s used once, for their next round."}</p>
                    {!choosing && !plan && !planMsg && <Button id="plan-open" variant="outline" size="lg" className="mt-4" onClick={() => setChoosing(true)}>Choose it yourself</Button>}
                    {(choosing || plan || planMsg) && (
                    <form id="plan-form" onSubmit={savePlan} className="mt-5 flex flex-col gap-5 border-t border-border pt-5">
                      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                        <legend className="mb-2 text-[16px] font-semibold">Level</legend>
                        <p className="m-0 text-[15px] leading-normal text-muted-foreground">Dense has 20 smaller ones of each kind, for a finer Centre of Cancellation. Challenge is the same table with a hint only after 10 s or more, for someone who finds everything on Hard.</p>
                        <div className="seg seg-big">
                          {PRESET_CHOICES.map((p) => (
                            <label key={p}><input type="radio" name="plan-preset" value={p} checked={form.preset === p} onChange={() => setPlanForm({ ...form, preset: p as Plan["preset"], hintDelayS: p === "challenge" ? 10 : form.hintDelayS })} /><span>{PRESET_LABEL[p]}</span></label>
                          ))}
                        </div>
                      </fieldset>
                      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                        <legend className="mb-2 text-[16px] font-semibold">Hint after</legend>
                        <div className="seg seg-big">
                          {HINT_DELAYS.map((d) => (
                            <label key={d}><input type="radio" name="plan-delay" value={d} checked={form.hintDelayS === d} disabled={form.preset === "challenge" && d < 10} onChange={() => setPlanForm({ ...form, hintDelayS: d })} /><span>{d} s</span></label>
                          ))}
                        </div>
                      </fieldset>
                      <label className="flex items-start gap-3 text-[15.5px] leading-normal">
                        <input id="plan-adaptive" type="checkbox" className="mt-1 size-4 accent-[var(--flame)]" checked={form.adaptiveDelay} onChange={(ev) => setPlanForm({ ...form, adaptiveDelay: ev.target.checked })} />
                        <span><span className="font-semibold">Adapt the wait to their pace.</span> Starts at the time above, then follows how quickly they find things on their own (between half and double). Every wait is logged.</span>
                      </label>
                      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                        <legend className="mb-1 text-[16px] font-semibold">Hint given by</legend>
                        <p className="m-0 mb-1.5 text-[15px] leading-normal text-muted-foreground">Neglect can affect hearing too; a bell may then point the wrong way. {lastCheck ? `Last sound check: ${soundCheckLine(lastCheck)}.` : "The sound check in Settings suggests one."}</p>
                        <div className="seg seg-big">
                          {(["both", "sound", "light"] as const).map((m) => (
                            <label key={m}><input type="radio" name="plan-cue" value={m} checked={form.cueMode === m} onChange={() => setPlanForm({ ...form, cueMode: m })} /><span>{CUE_WORDS[m]}</span></label>
                          ))}
                        </div>
                      </fieldset>
                      {form.cueMode !== "light" && (
                        <fieldset id="plan-bell" className="m-0 flex flex-col gap-2 border-0 p-0">
                          <legend className="mb-2 text-[16px] font-semibold">Bell loudness</legend>
                          <div className="seg seg-big">
                            {(["soft", "normal", "loud"] as const).map((v) => (
                              <label key={v}><input type="radio" name="plan-bell" value={v} checked={form.bellVolume === v} onChange={() => setPlanForm({ ...form, bellVolume: v })} /><span>{BELL_WORDS[v]}</span></label>
                            ))}
                          </div>
                        </fieldset>
                      )}
                      <fieldset id="plan-feedback" className="m-0 flex flex-col gap-2 border-0 p-0">
                        <legend className="mb-1 text-[16px] font-semibold">At the end, they see</legend>
                        <p className="m-0 mb-1.5 text-[15px] leading-normal text-muted-foreground">With severe neglect, the {form.side === "R" ? "right" : "left"} of the replay may be missed too. One plain line says what they found. You still get every number here.</p>
                        <div className="seg seg-big">
                          {(["replay", "simple"] as const).map((v) => (
                            <label key={v}><input type="radio" name="plan-feedback" value={v} checked={form.feedback === v} onChange={() => setPlanForm({ ...form, feedback: v })} /><span>{v === "replay" ? "The replay" : "One plain line"}</span></label>
                          ))}
                        </div>
                      </fieldset>
                      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                        <legend className="mb-2 text-[16px] font-semibold">Neglected side</legend>
                        <div className="seg seg-big">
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
                    )}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>Notes for the family</CardTitle></CardHeader>
                  <CardContent className="flex flex-col gap-5 pt-3">
                    {!demo && (
                      <form id="note-form" onSubmit={sendNote} className="no-print flex flex-col gap-3">
                        <Label htmlFor="note" className="text-[16px]">Add a note for the family</Label>
                        <Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Good effort this week. Try mornings, when it’s quieter." className="text-[16px]" />
                        {noteMsg && <Alert variant={noteMsg.kind}>{noteMsg.text}</Alert>}
                        <Button type="submit" size="lg" className="self-start">Save note</Button>
                      </form>
                    )}
                    <div id="notes" className="flex flex-col gap-4">
                      {notes.length ? notes.map((n) => (
                        <div key={n.id} className="note text-[16px] leading-normal whitespace-pre-wrap"><span className="block text-[15px] text-muted-foreground">{fmtDate(n.createdAt, { day: "numeric", month: "long", year: "numeric" })}</span>{n.text}</div>
                      )) : <p className="m-0 text-[16px] text-muted-foreground">No notes yet.</p>}
                    </div>
                  </CardContent>
                </Card>
              </aside>
            </div>

            <Card className="overflow-hidden">
              <CardHeader><CardTitle>Every session</CardTitle><CardDescription className="text-[15px]">Press a date to see that search. What each column means is at the foot of the page.</CardDescription></CardHeader>
              <div className="pt-3">
                {data.sessions.length ? (
                  <Table id="table" label="Every session, scrolls sideways">
                    <TableCaption>Every session, newest first</TableCaption>
                    <TableHeader><TableRow>{COLS.map(([h]) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
                    <TableBody>{data.sessions.map((s) => (
                      <TableRow key={s.sessionId}>{COLS.map(([h, f], k) => (
                        <TableCell key={h}>{k === 0 ? <button type="button" className="open-session min-h-8 font-semibold text-link underline decoration-1 underline-offset-4" onClick={(e) => { opener.current = e.currentTarget; setOpen(s); }}>{f(s)}</button> : f(s)}</TableCell>
                      ))}</TableRow>
                    ))}</TableBody>
                  </Table>
                ) : <p className="px-5 pb-5 text-muted-foreground">No sessions yet.</p>}
              </div>
            </Card>

            <div className="gap-6 lg:columns-2 [&>*]:mb-6 [&>*]:break-inside-avoid">
              <Card>
                <CardHeader><CardTitle>Where the time went</CardTitle><CardDescription className="text-[15px]">Seconds to find one in each third of the table. A long left bar means the left took longer to search.</CardDescription></CardHeader>
                <CardContent id="look" className="pt-3"><LookChart sessions={data.sessions} /></CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Where they looked, over time</CardTitle><CardDescription className="text-[15px]">One row per session, oldest at the top. A row that warms toward the {side === "R" ? "right" : "left"} means more searching there.</CardDescription></CardHeader>
                <CardContent className="pt-3"><AttentionOverTime sessions={data.sessions} side={side} /></CardContent>
              </Card>
              <ReferenceCard latestCoc={cocs[0] ?? null} earlierCoc={earlierCocs.length ? earlierCocs.reduce((a, b) => a + b, 0) / earlierCocs.length : null} />
              <Card>
                <CardHeader><CardTitle>What the columns mean</CardTitle></CardHeader>
                <CardContent className="pt-3">
                  <dl className="m-0 flex flex-col gap-3">{GLOSSARY.map(([k, v]) => <div key={k}><dt className="text-[15px] font-semibold">{k}</dt><dd className="m-0 mt-0.5 text-[15px] leading-normal text-muted-foreground">{explain(v)}</dd></div>)}</dl>
                  <p className="m-0 mt-4 text-[15px]"><a href="/docs#measures">Definitions and formulas</a>, and the <a href="/docs#glossary">glossary</a></p>
                </CardContent>
              </Card>
            </div>
            <p className="m-0 text-[15px] text-muted-foreground">Practice results, not a diagnostic test.{!demo && <> This link works until {fmtDate(data.expiresAt, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}.</>}</p>
          </div>
        )}
      </main>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        {open && (
          <DialogContent wide className="max-w-[920px]" onCloseAutoFocus={(e) => { e.preventDefault(); opener.current?.focus(); }}>
            <DialogHeader>
              <DialogTitle>{fmtWhen(open.startedAt)}</DialogTitle>
              <DialogDescription>{open.summary}</DialogDescription>
            </DialogHeader>
            <OneSession s={open} />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

/** One search: the path on the table with where they faced, the measures in words, and every number on request. */
function OneSession({ s }: { s: SessionJson }) {
  return (
    <div className="one-session flex flex-col gap-5">
      <div className="grid gap-5 md:grid-cols-[1.25fr_1fr] md:items-start">
        <Replay session={s} animate={false} />
        <dl className="m-0 flex flex-col">
          {measures(s).map((m) => <div key={m.label} className="border-t border-border py-2.5 first:border-t-0 first:pt-0"><dt className="text-[15px] text-muted-foreground">{m.label}</dt><dd className="m-0 text-[16.5px] leading-snug font-semibold">{m.value}</dd></div>)}
        </dl>
      </div>
      <Collapsible>
        <CollapsibleTrigger className="all-numbers group flex h-12 w-full items-center justify-between rounded-xl border border-border px-4 text-[16px] font-semibold hover:bg-muted">
          Every number<ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <dl className="m-0 mt-4 gap-x-10 text-[15px] sm:columns-2 [overflow-wrap:anywhere]">{therapistRows(s).map(([k, v]) => <div key={k} className="flex break-inside-avoid justify-between gap-4 border-b border-border/70 py-1.5"><dt className="text-muted-foreground">{k}</dt><dd className="m-0 text-right tabular-nums">{v}</dd></div>)}</dl>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
