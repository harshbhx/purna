// The one-page practice report a therapist prints (or saves as a PDF) for a patient file, laid out like a clinical
// report: a letterhead, a patient and report block, a numbered results table (latest, first sessions, last
// sessions, change, which way is better), the course over time and the latest search, the session log, the plan
// and notes, how to read the numbers, a line for the clinician to sign, and a footer that says plainly what Purna
// is not. One fixed A4 layout; only the values change. Hidden on screen; "Print or save as PDF" shows only this.
import { createPortal } from "react-dom";
import { DiyaMark } from "@/components/purna/logo";
import { Replay } from "@/components/purna/replay";
import { TrendChart } from "@/components/purna/trend-chart";
import { fmtDate, titleCase } from "@/lib/format";
import { bisectWords, COMFORT_WORDS, patientSide, playedOn, sessionSide, type PlayedOn } from "@/lib/session";
import type { Note, Plan, SessionJson } from "@/lib/types";

const fix = (n: number | null | undefined, d = 2) => (n === null || n === undefined || Number.isNaN(n) ? "–" : n.toFixed(d));
const long = (iso: string) => fmtDate(iso, { day: "numeric", month: "long", year: "numeric" });
const short = (iso: string) => fmtDate(iso, { day: "numeric", month: "short", year: "numeric" });
const mean = (xs: (number | null)[]) => { const v = xs.filter((x): x is number => x !== null && !Number.isNaN(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

const DEVICE: Record<PlayedOn, string> = { browser: "Screen, in a browser", headset: "Headset, in its browser", glasses: "Snap SPECS" };

type Row = { measure: string; latest: string; first: string; last: string; change: string; better: string };

export function SummarySheet({ name, sessions, plan, notes, note, source }: { name: string; sessions: SessionJson[]; plan: Plan | null; notes: Note[]; note?: string; source?: string }) {
  if (!sessions.length) return null;
  const latest = sessions[0];
  const first = sessions[sessions.length - 1];
  const side = patientSide(sessions);
  const sw = side === "R" ? "Right" : "Left";
  const ow = side === "R" ? "Left" : "Right";
  // Change: the mean of the first k sessions against the mean of the last k (k up to 3, never overlapping).
  const k = Math.min(3, Math.floor(sessions.length / 2));
  const chron = sessions.slice().reverse();
  const firstK = chron.slice(0, k), lastK = chron.slice(-k);
  const found = (s: SessionJson, which: "L" | "R") => { const n = s.near; const [h, t] = which === "L" ? [n.leftHits, n.leftTotal] : [n.rightHits, n.rightTotal]; return t ? (h / t) * 100 : null; };
  const turnOf = (s: SessionJson) => (side === "R" ? s.head.maxRightDeg : s.head.maxLeftDeg);
  const hintsOf = (s: SessionJson) => s.cues.hint1 + s.cues.hint2;
  const bisOf = (s: SessionJson) => (s.bisection && s.bisection.meanDevPct !== null ? s.bisection.meanDevPct : null);
  const row = (measure: string, get: (s: SessionJson) => number | null, d: number, unit: string, better: string): Row => {
    const a = k ? mean(firstK.map(get)) : null, b = k ? mean(lastK.map(get)) : null, l = get(latest);
    const f = (x: number | null) => (x === null ? "–" : x.toFixed(d) + unit);
    const ch = a === null || b === null ? "–" : `${b - a > 0 ? "+" : b - a < 0 ? "−" : "±"}${Math.abs(b - a).toFixed(d)}${unit}`;
    return { measure, latest: f(l), first: f(a), last: f(b), change: ch, better };
  };
  const rows: Row[] = [
    row(`${sw} side found`, (s) => found(s, side), 0, "%", "Higher"),
    row(`${ow} side found`, (s) => found(s, side === "R" ? "L" : "R"), 0, "%", "Steady"),
    row("Centre of Cancellation", (s) => s.near.coc, 2, "", "Closer to 0"),
    row("Hints per session", hintsOf, 1, "", "Fewer"),
    row(`Turned ${sw.toLowerCase()} (max)`, turnOf, 0, "°", "Wider, if items are missed"),
  ];
  if (sessions.some((s) => bisOf(s) !== null)) rows.push(row("Line halving deviation", bisOf, 0, "%", "Closer to 0%"));
  rows.push(row("Possible slips", (s) => s.near.possibleSlips ?? 0, 1, "", "Fewer"));

  const felt = { fine: 0, tired: 0, dizzy: 0, none: 0 };
  for (const s of sessions) felt[s.comfort ?? "none"]++;
  const points = chron.map((s) => ({ date: s.startedAt, left: s.near.leftTotal ? s.near.leftHits / s.near.leftTotal : null, right: s.near.rightTotal ? s.near.rightHits / s.near.rightTotal : null }));
  const reportId = `PUR-${latest.startedAt.slice(0, 10).replace(/-/g, "")}-${latest.sessionId.replace(/[^a-z0-9]/gi, "").slice(-6).toUpperCase()}`;
  const planLine = plan
    ? `${titleCase(plan.preset)} level; ${plan.cueMode === "sound" ? "bell only" : plan.cueMode === "light" ? "beam only" : "bell and beam"}${plan.cueMode !== "light" && plan.bellVolume && plan.bellVolume !== "normal" ? ` (${plan.bellVolume} bell)` : ""}; hint after ${plan.hintDelayS} s${plan.adaptiveDelay === false ? "" : ", adapting to their pace"}; ${plan.side === "R" ? "right" : "left"} side${plan.feedback === "simple" ? "; simple feedback" : ""}. Set ${short(plan.setAt)}.`
    : "No plan set. Purna picks the next level from the recent sessions.";
  const latestBis = bisOf(latest);

  // A direct child of <body>, so printing can hide everything else with one rule.
  return createPortal(
    <article id="summary-sheet" aria-hidden="true" className="summary-sheet">
      <header className="ss-letter">
        <div className="ss-brand">
          <DiyaMark className="ss-mark" />
          <div>
            <p className="ss-word">Purna <span lang="hi">पूर्ण</span></p>
            <p className="ss-kicker">Practice report for spatial neglect</p>
          </div>
        </div>
        <div className="ss-doc">
          <p className="ss-doc-title">Home practice report</p>
          <p>Generated {long(new Date().toISOString())}</p>
        </div>
      </header>

      <dl className="ss-patient">
        <div><dt>Name</dt><dd>{name}</dd></div>
        <div><dt>Side practised</dt><dd>{sw}</dd></div>
        <div><dt>Period</dt><dd>{short(first.startedAt)} to {short(latest.startedAt)}</dd></div>
        <div><dt>Sessions</dt><dd>{sessions.length}</dd></div>
        <div><dt>Latest level</dt><dd>{titleCase(latest.settings.preset)}</dd></div>
        <div><dt>Recorded on</dt><dd>{source ?? [...new Set(sessions.map(playedOn))].map((d) => DEVICE[d]).join("; ")}</dd></div>
        <div><dt>Task</dt><dd>Table cancellation</dd></div>
        <div><dt>Report</dt><dd>{reportId}</dd></div>
      </dl>
      {note && <p className="ss-demo">{note}</p>}

      <section className="ss-sec">
        <h2 className="ss-h"><span className="ss-n">1</span>At a glance: results<em>latest session {short(latest.startedAt)}; first {k || "–"} sessions against last {k || "–"}</em></h2>
        <table className="ss-results">
          <thead><tr><th>Measure</th><th>Latest</th><th>First {k || ""}</th><th>Last {k || ""}</th><th>Change</th><th>Better when</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.measure}><th scope="row">{r.measure}</th><td className="ss-strong">{r.latest}</td><td>{r.first}</td><td>{r.last}</td><td className="ss-strong">{r.change}</td><td className="ss-muted">{r.better}</td></tr>)}</tbody>
        </table>
      </section>

      <div className="ss-figs">
        <section className="ss-sec">
          <h2 className="ss-h"><span className="ss-n">2</span>Course over time<em>share of items found per side</em></h2>
          <TrendChart points={points} height={180} />
          <p className="ss-cap">Solid line: left side. Dashed line: right side. One point per session.</p>
        </section>
        <section className="ss-sec">
          <h2 className="ss-h"><span className="ss-n">3</span>Latest search<em>{short(latest.startedAt)}</em></h2>
          <Replay session={latest} replayKey={0} />
          <p className="ss-cap">Numbers: order found. Dashed circles: missed. Open rings: broken ones.{latestBis !== null ? ` Line halving: ${bisectWords(latestBis)}.` : ""}</p>
        </section>
      </div>

      <section className="ss-sec">
        <h2 className="ss-h"><span className="ss-n">4</span>Session log<em>most recent first, up to ten</em></h2>
        <table className="ss-table">
          <thead><tr><th>Date</th><th>Level</th><th>Side</th><th>Left</th><th>Right</th><th>CoC</th><th>Hints</th><th>Turned</th><th>Slips</th><th>Line halving</th><th>Felt</th></tr></thead>
          <tbody>
            {sessions.slice(0, 10).map((s) => (
              <tr key={s.sessionId}>
                <td>{fmtDate(s.startedAt)}</td><td>{titleCase(s.settings.preset)}</td><td>{sessionSide(s) === "R" ? "R" : "L"}</td>
                <td>{s.near.leftHits}/{s.near.leftTotal}</td><td>{s.near.rightHits}/{s.near.rightTotal}</td><td>{fix(s.near.coc)}</td>
                <td>{hintsOf(s)}</td><td>{Math.round(sessionSide(s) === "R" ? s.head.maxRightDeg : s.head.maxLeftDeg)}°</td><td>{s.near.possibleSlips ?? 0}</td>
                <td>{bisOf(s) === null ? "–" : `${bisOf(s)! > 0 ? "+" : ""}${bisOf(s)!.toFixed(0)}%`}</td>
                <td>{s.comfort ? COMFORT_WORDS[s.comfort] : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="ss-cols">
        <section className="ss-sec">
          <h2 className="ss-h"><span className="ss-n">5</span>Plan for the next session</h2>
          <p>{planLine}</p>
          <p className="ss-muted">How sessions felt: fine {felt.fine}, tired {felt.tired}, dizzy {felt.dizzy}{felt.none ? `, not asked ${felt.none}` : ""}.</p>
        </section>
        <section className="ss-sec">
          <h2 className="ss-h"><span className="ss-n">6</span>Therapist notes</h2>
          <p>{notes.length ? <>{notes[0].text} <span className="ss-muted">({short(notes[0].createdAt)})</span></> : <span className="ss-muted">No notes yet.</span>}</p>
        </section>
      </div>

      <section className="ss-sec ss-read">
        <h2 className="ss-h"><span className="ss-n">7</span>Reading the numbers</h2>
        <p>Centre of Cancellation (CoC): the average position of the items found, from −1 (all on the left) to +1 (all on the right); 0 is balanced. Paper-test cut-offs don't apply to Purna's table, so read the change over time. Turned: how far they turned to look, with the head on glasses or a headset, with the view on a screen. Line halving: mean shift from the true middle, as % of half the line; + is to the right. A possible slip: a broken one touched within a second of, and next to, the one lit before it. Fatigue lowers scores, so compare sessions that felt fine.</p>
      </section>

      <div className="ss-sign">
        <p>Reviewed by<span /></p>
        <p>Signature<span /></p>
        <p>Date<span /></p>
      </div>

      <footer className="ss-foot">
        <p><b>Practice record, not a diagnosis.</b> Purna is a practice tool, not a medical device. It has not been tested with patients or cleared by any regulator. These numbers come from practice at home, for a qualified clinician to read alongside standard assessments.</p>
        <p className="ss-legal"><span>Purna · purna.byharsh.cv · free and open source</span><span>Report {reportId} · Page 1 of 1</span></p>
      </footer>
    </article>,
    document.body,
  );
}
