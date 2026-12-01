// The one-page summary a therapist can print for a patient file: who, when, the latest numbers, change since
// the start, how sessions felt, the latest replay, the last sessions in a table, the plan and notes. Hidden on
// screen; the "Print one-page summary" button shows only this sheet in print.
import { createPortal } from "react-dom";
import { Replay } from "@/components/purna/replay";
import { TrendChart } from "@/components/purna/trend-chart";
import { fmtDate, titleCase } from "@/lib/format";
import { bisectWords, COMFORT_WORDS, patientSide, progress, sessionSide } from "@/lib/session";
import type { Note, Plan, SessionJson } from "@/lib/types";

const fix = (n: number | null, d = 2) => (n === null ? "–" : n.toFixed(d));
const pct = (h: number, t: number) => (t ? Math.round((h / t) * 100) + "%" : "–");

export function SummarySheet({ name, sessions, plan, notes }: { name: string; sessions: SessionJson[]; plan: Plan | null; notes: Note[] }) {
  if (!sessions.length) return null;
  const latest = sessions[0];
  const first = sessions[sessions.length - 1];
  const side = patientSide(sessions);
  const sw = side === "R" ? "Right" : "Left";
  const prog = progress(sessions);
  const felt = { fine: 0, tired: 0, dizzy: 0, none: 0 };
  for (const s of sessions) felt[s.comfort ?? "none"]++;
  const slips = sessions.reduce((a, s) => a + (s.near.possibleSlips ?? 0), 0);
  const withBisect = sessions.filter((s) => s.bisection && s.bisection.meanDevPct !== null);
  const points = sessions.slice().reverse().map((s) => ({ date: s.startedAt, left: s.near.leftTotal ? s.near.leftHits / s.near.leftTotal : null, right: s.near.rightTotal ? s.near.rightHits / s.near.rightTotal : null }));
  const n = latest.near;
  const tiles: [string, string][] = [
    ["Sessions", `${sessions.length}, ${fmtDate(first.startedAt)} to ${fmtDate(latest.startedAt)}`],
    ["Neglected side", sw],
    ["Latest: left / right found", `${n.leftHits}/${n.leftTotal} (${pct(n.leftHits, n.leftTotal)}) · ${n.rightHits}/${n.rightTotal} (${pct(n.rightHits, n.rightTotal)})`],
    ["Latest Centre of Cancellation", fix(n.coc)],
    ["Latest hints", String(latest.cues.hint1 + latest.cues.hint2)],
    ["Latest head turn", side === "R" ? `${Math.round(latest.head.maxRightDeg)}° right` : `${Math.round(latest.head.maxLeftDeg)}° left`],
  ];
  if (withBisect.length) tiles.push(["Line halving (latest)", bisectWords(withBisect[0].bisection!.meanDevPct)]);
  tiles.push(["How sessions felt", `Fine ${felt.fine}, tired ${felt.tired}, dizzy ${felt.dizzy}${felt.none ? `, not asked ${felt.none}` : ""}`]);
  tiles.push(["Possible slips", slips ? `${slips} across all sessions` : "None"]);

  // A direct child of <body>, so printing can hide everything else with one rule.
  return createPortal(
    <section id="summary-sheet" aria-hidden="true" className="summary-sheet">
      <header className="ss-head">
        <div>
          <p className="ss-kicker">Purna practice summary</p>
          <h1>{name}</h1>
        </div>
        <p className="ss-meta">Printed {fmtDate(new Date().toISOString(), { day: "numeric", month: "long", year: "numeric" })}<br />Practice results from SPECS glasses. Not a diagnosis.</p>
      </header>
      <dl className="ss-tiles">
        {tiles.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      {prog && (
        <p className="ss-change">
          Change, first {prog.k} sessions vs last {prog.k}: {sw.toLowerCase()} side found {Math.round(prog.left[0] * 100)}% → {Math.round(prog.left[1] * 100)}%;
          Centre of Cancellation {fix(prog.coc[0])} → {fix(prog.coc[1])}; hints per session {prog.hints[0].toFixed(1)} → {prog.hints[1].toFixed(1)}.
        </p>
      )}
      <div className="ss-figs">
        <figure><figcaption>Share found per side (solid: left)</figcaption><TrendChart points={points} height={150} /></figure>
        <figure><figcaption>Latest search, {fmtDate(latest.startedAt)}</figcaption><Replay session={latest} replayKey={0} /></figure>
      </div>
      <table className="ss-table">
        <thead><tr><th>Date</th><th>Level</th><th>Side</th><th>Left</th><th>Right</th><th>CoC</th><th>Hints</th><th>Slips</th><th>Line halving</th><th>Felt</th></tr></thead>
        <tbody>
          {sessions.slice(0, 10).map((s) => (
            <tr key={s.sessionId}>
              <td>{fmtDate(s.startedAt)}</td><td>{titleCase(s.settings.preset)}</td><td>{sessionSide(s) === "R" ? "R" : "L"}</td>
              <td>{s.near.leftHits}/{s.near.leftTotal}</td><td>{s.near.rightHits}/{s.near.rightTotal}</td><td>{fix(s.near.coc)}</td>
              <td>{s.cues.hint1 + s.cues.hint2}</td><td>{s.near.possibleSlips ?? 0}</td>
              <td>{s.bisection ? (s.bisection.meanDevPct === null ? "–" : (s.bisection.meanDevPct > 0 ? "+" : "") + s.bisection.meanDevPct.toFixed(0) + "%") : ""}</td>
              <td>{s.comfort ? COMFORT_WORDS[s.comfort] : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="ss-foot">
        <p><b>Next session:</b> {plan ? `${titleCase(plan.preset)}, ${plan.cueMode === "sound" ? "bell only" : plan.cueMode === "light" ? "beam only" : "bell and beam"}${plan.cueMode !== "light" && plan.bellVolume && plan.bellVolume !== "normal" ? ` (${plan.bellVolume} bell)` : ""}, hint after ${plan.hintDelayS} s${plan.adaptiveDelay === false ? "" : " adapting to their pace"}, ${plan.side === "R" ? "right" : "left"} side${plan.feedback === "simple" ? ", simple feedback" : ""} (set ${fmtDate(plan.setAt)})` : "chosen by the glasses from recent sessions"}.</p>
        {notes.length > 0 && <p><b>Latest note:</b> {notes[0].text}</p>}
        <p className="ss-small">CoC: Centre of Cancellation, −1 (all finds on the left) to +1 (all on the right). Paper-test cut-offs don't apply to Purna's table; read change over time. Line halving: mean deviation from the true middle, % of half the line, + is right. A possible slip is a chipped item pinched within a second of, and next to, the one lit before it.</p>
      </div>
    </section>,
    document.body,
  );
}
